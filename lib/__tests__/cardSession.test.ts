import { answerCard, reviewXP, studyQueue, type StudyCard } from '../cardSession';
import { migrateMemory } from '../cardScheduler';
import { distinctCards, passageAtBookmark } from '../readingCards';

const now = Date.parse('2026-12-20T11:00:00Z');
const card = (id: string, due = now, reps = 0): StudyCard => ({
  id,
  front: 'P',
  back: 'R',
  memory: migrateMemory({ due, interval: reps ? 6 : 0, repetitions: reps }, now),
});

it('prioriza repasos y no rellena una sesión programada con tarjetas futuras', () => {
  const list = [
    card('nueva'),
    card('después', now + 1),
    card('hoy', now, 2),
    card('ayer', now - 86400000, 3),
  ];
  expect(studyQueue(list, false, now).map((c) => c.id)).toEqual(['ayer', 'hoy', 'nueva']);
  expect(studyQueue(list, true, now)).toEqual(list);
  expect(studyQueue([list[1]], false, now)).toEqual([]);
  expect(() => answerCard(list[1], 'd', 3, false, now)).toThrow();
});
it('la pista no se registra como un acierto sin ayuda y se puede reintentar al minuto', () => {
  const first = answerCard(card('c'), 'd', 4, true, now);
  expect(first.grade).toBe(1);
  const item = { ...card('c'), memory: first.after };
  expect(studyQueue([item], false, now + 59999)).toHaveLength(0);
  expect(studyQueue([item], false, now + 60000)).toHaveLength(1);
  expect(reviewXP([first, first])).toBe(5);
  expect(reviewXP([answerCard(item, 'd', 3, false, first.after.due)])).toBe(0);
  expect(
    reviewXP(Array.from({ length: 15 }, (_, i) => answerCard(card('c' + i), 'd', 1, false, now))),
  ).toBe(30);
});
it('deriva la ventana anterior al marcador, sin almacenar una copia del fragmento', () => {
  const words = Array.from({ length: 2000 }, (_, i) => String(i));
  const text = words.join(' ');
  const sample = passageAtBookmark('a', text, 0.7);
  expect(sample?.text).toBe(words.slice(800, 1400).join(' '));
  expect(sample?.origin).toEqual({ bookId: 'a', startWord: 800, endWord: 1400 });
  expect(passageAtBookmark('b', text, 0)).toBeNull();
  expect(passageAtBookmark('b', text, 0.01)).toBeNull();
});
it('descarta tarjetas repetidas, vacías y respuestas que copian la pregunta', () => {
  const draft = { front: 'Idea', back: 'A' };
  expect(
    distinctCards(
      [
        draft,
        { front: ' idea ', back: 'B' },
        { front: 'x', back: '' },
        { front: 'x', back: 'X' },
        { front: 'Antes', back: 'A' },
      ],
      [{ front: 'antes' }],
      3,
    ),
  ).toEqual([draft]);
});
