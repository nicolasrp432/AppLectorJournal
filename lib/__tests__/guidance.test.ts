import { calendarDay } from '../activity';
import { dailyPractice } from '../dailyPractice';
import {
  compareVisual,
  guidance,
  memoryAdvice,
  priority,
  questionNote,
  signals,
  storyLead,
} from '../guidance';
import { record, type Journal, type ReadingResult } from '../serials';
import type { Attempt } from '../training';
const today = new Date(2026, 11, 19, 14).getTime();
const yesterday = new Date(2026, 11, 18, 21).getTime();
const story: ReadingResult = {
  kind: 'reading',
  session: { mode: 'story', world: 1, number: 1, seed: 1, indices: [0, 1, 2, 3] },
  answers: [0, 1, 2, 3].map((index) => ({ index, right: index !== 0, assisted: false })),
};
const initial = record({}, story, yesterday);
const answer: ReadingResult = {
  kind: 'reading',
  session: { ...story.session, mode: 'review', indices: [0] },
  answers: [{ index: 0, right: true, assisted: false }],
};
const revised = record(initial, answer, today);
it('recommends an exercise and supports the next story only when the skill was actually requested', () => {
  expect(priority(signals(initial, today))?.skill).toBe('detail');
  expect(storyLead(initial, 1, ['detail'], today)?.message).toContain('Una dirección imposible');
  expect(storyLead(initial, 1, ['sequence'], today)).toBeUndefined();
  expect(storyLead(initial, 4, ['detail'], today)).toBeUndefined();
  expect(dailyPractice([], today, initial).tasks[2].id).toBe('loci');
});
it('explains a single answer without inferring a pattern', () => {
  const hint = record(
    {},
    {
      ...story,
      answers: story.answers.map((a) => ({ ...a, right: true, assisted: a.index === 0 })),
    },
    yesterday,
  );
  expect(memoryAdvice(signals(hint, today)).why).toContain('los detalles al releer.');
  expect(memoryAdvice(signals(initial, today)).why).toContain('te costó responder');
});
it('celebrates delayed recall and does not change today’s plan after a review', () => {
  expect(priority(signals(revised, today))).toBeUndefined();
  expect(memoryAdvice(signals(revised, today))).toMatchObject({ guide: 'memo', celebrate: true });
  expect(dailyPractice([], today, initial)).toEqual(dailyPractice([], today, revised));
  expect(signals(revised, today, true).find((s) => s.skill === 'detail')?.last).toBe('miss');
  expect(signals(revised, today + 86400000, true).find((s) => s.skill === 'detail')?.last).toBe(
    'solo',
  );
  expect(
    dailyPractice(
      [{ kind: 'practice', exercise: 'loci', level: 1, at: today - 100 }],
      today,
      revised,
    ).tasks[2].done,
  ).toBe(true);
});
it('does not count visible transfer answers as recall and never guesses when a legacy review occurred', () => {
  const j = record(
    {},
    { ...story, answers: story.answers.map((a) => ({ ...a, right: a.index !== 3 })) },
    yesterday,
  );
  expect(priority(signals(j, today))).toBeUndefined();
  const copy: Journal = JSON.parse(JSON.stringify(revised));
  delete copy[1]!.stories[1].answers[0].at;
  expect(signals(copy, today).some((s) => s.skill === 'detail')).toBe(false);
  expect(signals(initial, new Date(2027, 0, 20).getTime())).toHaveLength(0);
  expect(signals(initial, yesterday - 1)).toHaveLength(0);
});
it('requires a prior result to describe a recovery and keeps only one previous outcome', () => {
  expect(questionNote(undefined, true, false)).toBe('');
  expect(questionNote('hint', true, true)).toBe('');
  expect(questionNote('hint', true, false)).toContain('sin mirar');
  expect(questionNote('miss', true, true)).toContain('releer');
  const second = record(revised, answer, today + 5 * 86400000);
  expect(second[1]!.stories[1].answers[0].previous).toEqual({ at: today, last: 'solo' });
  expect(second[1]!.stories[1].answers[0].due).toEqual(calendarDay(today) + 19);
});
const grid = {
  kind: 'schulte',
  guided: true,
  size: 4,
  direction: 1,
  errors: 0,
  seconds: 20,
  at: today,
} as const;
it('only compares the same grid, order and clean times', () => {
  const previous = { ...grid, at: yesterday, seconds: 23 };
  expect(compareVisual(grid, [previous])).toContain('3,0 s');
  expect(
    compareVisual(grid, [{ ...previous, direction: 0 }, { ...previous, size: 5 }, grid]),
  ).toBeUndefined();
  expect(compareVisual({ ...grid, errors: 2 }, [previous])).toBeUndefined();
  expect(compareVisual({ ...grid, errors: 1 }, [{ ...previous, errors: 2 }])).toContain('solo uno');
  expect(compareVisual(grid, [{ ...previous, errors: 2 }])).toContain('de 2 a 0');
});
it('distinguishes level, task, and denominator for attention', () => {
  const current = {
    kind: 'attention',
    mode: 'center',
    level: 1,
    total: 5,
    hits: 4,
    centers: 4,
    at: today,
  } as const;
  const prior = { ...current, hits: 2, at: yesterday };
  expect(
    compareVisual(current, [
      { ...prior, level: 0 },
      { ...prior, total: 4 },
      { ...prior, mode: 'shapes' },
    ]),
  ).toBeUndefined();
  expect(compareVisual(current, [prior])).toContain('de 2 a 4');
});
it('bases Swift’s observation on distinct texts irrespective of sync order', () => {
  const log: Attempt[] = [0, 0, 1, 2].map((index, i) => ({
    kind: 'rhythm',
    index,
    span: 1,
    pace: 160,
    right: i !== 0,
    at: yesterday + i,
  }));
  expect(guidance(log, undefined, today)[1].celebrate).toBe(true);
  expect(guidance(log.slice(0, 3), undefined, today)[1].celebrate).toBe(false);
  expect(guidance([...log].reverse(), undefined, today)).toEqual(guidance(log, undefined, today));
  expect(guidance(log, undefined, yesterday - 1)[1].why).toContain('Aún no');
});
