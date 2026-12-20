import { QUESTS } from '../../constants/quests';
import { memoCases } from '../../constants/memoCases';
import {
  contextText,
  delayedCheck,
  signal,
  focusIdea,
  longTerm,
  checkDelay,
} from '../memoLearning';
import { simpleHash } from '../text';
import { migrateMemory, type Grade } from '../cardScheduler';
import { answerCard } from '../cardSession';
import type { ReviewEvent } from '../cardHistory';

const day = 86400000;
const time = Date.parse('2026-12-01T10:00:00Z');
const card = {
  id: 'a',
  front: '¿Qué ocurrió?',
  back: 'Una caja.',
  memory: migrateMemory({ due: time, interval: 0, repetitions: 0 }, time),
};
const first = answerCard(card, 'guest', 3, false, time);
const now = time + checkDelay;
const origin = { bookId: 'personal', startWord: 1, endWord: 3 };
const idea = { ...card, origin, memory: first.after };
const history = new Map([['a', [first]]]);
const second = (grade: Grade, usedHint = false) => answerCard(idea, 'guest', grade, usedHint, now);
it('el reto requiere 72 horas completas, una fecha vencida y un historial verificable', () => {
  expect(delayedCheck(idea, [idea], history, now - 1, true)).toBeUndefined();
  expect(delayedCheck(idea, [idea], history, now, true)).toEqual({ days: 3, exercise: undefined });
  expect(delayedCheck(idea, [idea], new Map(), now, true)).toBeUndefined();
  expect(
    delayedCheck({ ...idea, memory: { ...first.after, due: now + 1 } }, [idea], history, now, true),
  ).toBeUndefined();
  const sibling = { ...idea, id: 'b', memory: second(3).after };
  expect(delayedCheck(idea, [idea, sibling], history, now, true)).toBeUndefined();
});
it.each(QUESTS)('el caso de $title se reserva para un relato completo sin resolver antes', (q) => {
  const words = q.story.split(/\s+/);
  const fromStory = { ...idea, origin: { bookId: q.id, startWord: 0, endWord: words.length } };
  const exercise = delayedCheck(fromStory, [fromStory], history, now, true)?.exercise;
  expect(exercise).toBe(memoCases[q.id]);
  expect(exercise!.choices[exercise!.correct]).toBeTruthy();
  expect(exercise!.prompt).not.toBe(q.question);
  expect(delayedCheck(fromStory, [fromStory], history, now, false)?.exercise).toBeUndefined();
  const partial = { ...fromStory, origin: { ...fromStory.origin, endWord: 20 } };
  expect(delayedCheck(partial, [partial], history, now, true)?.exercise).toBeUndefined();
  const previous: ReviewEvent = { ...first, check: 'missed' };
  expect(
    delayedCheck(fromStory, [fromStory], new Map([['a', [previous]]]), now, true)?.exercise,
  ).toBeUndefined();
});
it('no confunde dificultad ni pedir ayuda con olvidar una respuesta', () => {
  expect(signal([first, second(2)])).toBe('effort');
  expect(signal([first, second(3, true)])).toBe('hint');
  expect(signal([first, second(1)])).toBe('forgot');
  expect(signal([answerCard(card, 'guest', 1, false, time)])).toBe('again');
  expect(signal([first, { ...second(3), check: 'missed' }])).toBe('transfer');
  expect(signal([first, { ...second(3), check: 'uncertain' }])).toBe('explain');
});
it('un acierto inmediato tras el olvido aún no prueba recuperación a largo plazo', () => {
  const lapse = second(1);
  const success = answerCard({ ...idea, memory: lapse.after }, 'guest', 3, false, lapse.after.due);
  expect(signal([first, lapse, success])).toBe('learning');
  expect(signal([first, lapse, { ...success, at: now + checkDelay }])).toBe('recovered');
  const stored = new Map([['a', [first, lapse]]]);
  expect(focusIdea([idea], stored)).toBeUndefined();
  expect(focusIdea([{ ...idea, memory: lapse.after }], stored)?.status).toBe('forgot');
});
it('separa autoevaluación, recuerdo y aplicación. Excluye el mismo día y los datos antiguos', () => {
  const event = (grade: Grade, check?: ReviewEvent['check']) => ({ ...second(grade), check });
  const rows = [
    first,
    event(2, 'missed'),
    event(3, 'applied'),
    event(1, 'uncertain'),
    event(3, 'explained'),
    second(1, true),
    { ...event(3), at: time + day },
  ];
  const stats = longTerm(new Map([['a', rows]]), now);
  expect(stats).toEqual({ attempts: 5, recalled: 3, cases: 2, applied: 1, self: 2, explained: 1 });
  expect(longTerm(new Map([['a', rows]]), now + 31 * day).attempts).toBe(0);
});
it('recupera solo el rango leído, sin atribuir otro contenido si cambió el libro', () => {
  const o = { ...origin, textHash: simpleHash('dos tres') };
  expect(contextText(o, 'uno dos   tres cuatro')).toBe('dos tres');
  expect(contextText(o, 'uno NUEVO tres cuatro')).toBeNull();
  expect(contextText(o, 'uno dos')).toBeNull();
  expect(contextText({ ...o, startWord: -1 }, 'uno dos tres')).toBeNull();
});
