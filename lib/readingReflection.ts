import { QUESTS } from '../constants/quests';
import type { Origin } from './cardScheduler';
import { distinctCards } from './readingCards';

export type Passage = { origin: Origin; text: string };
export type Proposal = {
  kind: 'Recuerdo' | 'Comprensión' | 'Aplicación' | 'Pregunta con IA' | 'Personal';
  front: string;
  back: string;
  selected: boolean;
};

// Offsets are half-open. Never expand a short reading into the following chapter.
export function readWindow(
  bookId: string,
  words: string[],
  from: number,
  to: number,
): Passage | null {
  if (!Number.isFinite(from) || !Number.isFinite(to)) return null;
  const endWord = Math.min(Math.floor(to), words.length);
  const startWord = Math.max(0, Math.ceil(from), endWord - 600);
  if (endWord <= startWord) return null;
  return {
    origin: { bookId, startWord, endWord },
    text: words.slice(startWord, endWord).join(' '),
  };
}

const recallPrompts: Record<string, string> = {
  panaderia: '¿Qué estaban esperando los clientes que ya tenían el pan en la mano?',
  audio: '¿En qué momento recuperó la cobertura el móvil del padre de Inés?',
  butacas: '¿Qué hicieron cuarenta y dos espectadores durante el descanso?',
  tazas: '¿Cuántas tazas se rompían por cada cien en cada ruta?',
  terraza: '¿Cómo se asignaban las mesas de la azotea entre quienes tenían reserva?',
  zumbido: '¿Qué ocurrió cuando Vera volvió a enchufar el cargador?',
  maleta: '¿Qué dos maletas del registro debían guardarse de pie?',
};
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
const stop = new Set(
  'como para desde pero este esta estos estas tiene porque entre sobre cuando hasta donde antes despues mientras entonces tambien aunque habia puede pueden cada hacia solo otro otra fueron todo todos siempre mucho menos mismo misma algo durante aquel aquella'.split(
    ' ',
  ),
);
// Prefer terms and figures to common Spanish verbs when choosing a gap.
function focusWords(sentence: string) {
  const tokens = [...new Set(keys(sentence))];
  const specific = tokens.filter(
    (w) => !/(?:ar|er|ir|aba|aron|ía|ieron|ó)$/i.test(w) || /^[A-ZÁÉÍÓÚÑ]/.test(w),
  );
  return specific.length ? specific : tokens;
}

function keys(text: string) {
  return (text.match(/[a-záéíóúñü]{4,}|[0-9]+/gi) ?? []).filter((w) => !stop.has(normalize(w)));
}

// Recall ranks source sentences. It is never treated as evidence or sent to the server.
export function reflect(passage: Passage, title: string, recall: string) {
  const { text, origin } = passage;
  const recalled = new Set(keys(recall).map(normalize));
  const sentences = (text.match(/[^.!?…]+[.!?…]*[»”"]?/g) ?? [])
    .map((s) => s.trim())
    .filter((s) => s.length <= 360 && s.split(/\s+/).length >= 4 && keys(s).length);
  const complete = sentences.filter((s) => /[.!?…][»”"]?$/.test(s));
  const ranked = (complete.length ? complete : sentences)
    .map((sentence) => {
      const tokens = [...new Set(keys(sentence).map(normalize))];
      const matches = tokens.filter((t) => recalled.has(t)).length;
      return { sentence, matches, score: matches * 10 + Math.min(tokens.length, 7) };
    })
    .sort((a, b) => b.score - a.score);
  const story = QUESTS.find(
    (q) =>
      q.id === origin.bookId &&
      origin.startWord === 0 &&
      q.story.replace(/\s+/g, ' ').trim() === text,
  );
  const anchor = ranked[0]?.sentence ?? text.slice(0, 360);
  const evidence = ranked[0]?.matches ? anchor : (story?.evidence ?? anchor);
  const drafts: Proposal[] = [];
  const propose = (kind: Proposal['kind'], front: string, back: string) =>
    drafts.push({ kind, front, back, selected: !!back });
  if (story && recallPrompts[story.id]) {
    propose('Recuerdo', recallPrompts[story.id], story.evidence);
    propose('Comprensión', story.review, story.ideas.join(' '));
    const answer = story.options[story.correct];
    propose('Aplicación', story.question, answer.label + ' ' + answer.feedback);
  } else if (ranked.length) {
    const choices = focusWords(anchor).filter(
      (w) => anchor.toLowerCase().split(w.toLowerCase()).length === 2,
    );
    const word =
      choices.find((w) => recalled.has(normalize(w))) ??
      choices.sort((a, b) => b.length - a.length)[0];
    if (word)
      propose(
        'Recuerdo',
        'Completa la frase de «' + title + '»\n' + anchor.replace(word, '____'),
        word,
      );
    const causal = ranked
      .map((r) => r.sentence)
      .find((s) => /\s(porque|ya que|debido a que)\s/i.test(s));
    if (causal) {
      const [effect, cause] = causal.split(/\s(?:porque|ya que|debido a que)\s(.+)/i);
      propose(
        'Comprensión',
        '¿Qué explica este hecho en «' + title + '»?\n' + effect.replace(/,$/, '') + '.',
        cause,
      );
    } else {
      const second = ranked.find((r) => r.sentence !== anchor)?.sentence ?? anchor;
      const terms = focusWords(second);
      const topic = (terms.length > 1 ? terms : keys(second)).slice(0, 3).join(' · ');
      if (keys(second).length > 1)
        propose(
          'Comprensión',
          '¿Qué relación hay entre estas pistas de «' + title + '»?\n' + topic,
          second,
        );
    }
    if (!drafts.length) propose('Personal', '', '');
    propose(
      'Aplicación',
      '¿En qué situación concreta podrías aplicar esta idea de «' + title + '»?\n' + anchor,
      '',
    );
  }
  if (!drafts.length) propose('Personal', '', '');
  return { evidence, drafts };
}

export function additionalQuestions(
  questions: { q: string; opts: string[]; correct: number }[],
  drafts: Proposal[],
): Proposal[] {
  return distinctCards(
    questions
      .filter((q) => q && Array.isArray(q.opts) && Number.isInteger(q.correct))
      .map((q) => ({ front: q.q, back: q.opts[q.correct] })),
    drafts,
    Math.max(0, 5 - drafts.length),
  ).map((c) => ({ ...c, kind: 'Pregunta con IA', selected: false }));
}
