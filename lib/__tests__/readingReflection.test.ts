import { QUESTS } from '../../constants/quests';
import { additionalQuestions, readWindow, reflect } from '../readingReflection';

it('acota el fragmento al inicio de la sesión y nunca adelanta el marcador', () => {
  const words = Array.from({ length: 1020 }, (_, i) => 'p' + i);
  expect(readWindow('a', words, 4, 6)?.text).toBe('p4 p5');
  expect(readWindow('a', words, 6, 6)).toBeNull();
  expect(readWindow('a', words, 3, NaN)).toBeNull();
  const passage = readWindow('a', words, 0, 990)!;
  expect(passage.origin).toEqual({ bookId: 'a', startWord: 390, endWord: 990 });
  expect(passage.text.split(' ')).toEqual(words.slice(390, 990));
});
it.each(QUESTS)(
  'usa las tres preguntas del relato completo $title sin revelar el final a medias',
  (q) => {
    const words = q.story.split(/\s+/);
    const all = reflect(readWindow(q.id, words, 0, words.length)!, q.title, '');
    expect(all.drafts.map((d) => d.kind)).toEqual(['Recuerdo', 'Comprensión', 'Aplicación']);
    expect(all.drafts[1].back).toBe(q.ideas.join(' '));
    expect(all.drafts[2].back).toContain(q.options[q.correct].label);
    const partial = reflect(readWindow(q.id, words, 0, 30)!, q.title, '');
    expect(JSON.stringify(partial)).not.toContain(q.question);
    expect(JSON.stringify(partial)).not.toContain(q.review);
  },
);
it('elige una pista local por coincidencia sin copiar una respuesta errónea', () => {
  const text =
    'El huerto de la escuela tiene muchas variedades de verduras. El invernadero conserva el calor porque atrapa la energía del sol.';
  const passage = readWindow('b', text.split(' '), 0, 100)!;
  const result = reflect(passage, 'Huerto', 'Un invernadero usa electricidad nuclear');
  expect(result.evidence).toContain('invernadero');
  expect(JSON.stringify(result)).not.toContain('nuclear');
  expect(result.drafts[0].front.replace('____', result.drafts[0].back)).toContain(result.evidence);
  expect(result.drafts[1].back).toBe('atrapa la energía del sol.');
  expect(result.drafts[2]).toMatchObject({ selected: false, back: '' });
});
it('permite crear una tarjeta personal cuando el fragmento es mínimo', () => {
  expect(reflect(readWindow('a', ['Hola'], 0, 1)!, 'Texto', '').drafts).toEqual([
    { kind: 'Personal', front: '', back: '', selected: false },
  ]);
});
it('la IA nunca guarda directamente, evita duplicados y respeta el máximo de cinco', () => {
  const q = QUESTS[0];
  const { drafts } = reflect(readWindow(q.id, q.story.split(/\s+/), 0, 999)!, q.title, '');
  const questions = [drafts[0].front, 'Uno', 'Dos', 'Tres'].map((q) => ({
    q,
    opts: ['sí'],
    correct: 0,
  }));
  const other = additionalQuestions(
    [{ q: 'sin solución', opts: [], correct: 2 }, ...questions],
    drafts,
  );
  expect(other.map((d) => d.front)).toEqual(['Uno', 'Dos']);
  expect(other.every((d) => !d.selected)).toBe(true);
});
