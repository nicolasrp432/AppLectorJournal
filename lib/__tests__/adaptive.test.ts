import { checkups, focusLevel, readingLoad, intervals } from '../adaptive';
import { diagnostics, diagnosticCycle, baseline, todayPlan, type Attempt } from '../training';
import { dailyPractice } from '../dailyPractice';
import { record, type ReadingResult } from '../serials';
import { followUps } from '../../constants/checkups';
const d = 86400000;
const start = new Date(2026, 11, 1, 16).getTime();
const test = (index: number, delta: number, hits = 3) => ({
  ...baseline(index, 40, hits),
  at: start + delta * d,
});
const first = test(0, 0);
const b = start + 7 * d;
const check = { read: start, at: b, hits: 1, index: 0, skipped: 1 };
it('keeps reference readings fixed across practice, midnight, and sync order', () => {
  const t = [test(0, 0), test(1, 2), test(2, 6)];
  expect(diagnosticCycle(t, b - 1).latest).toEqual(first);
  expect(diagnosticCycle(t, b).ready).toBe(true);
  expect(diagnosticCycle([...t].reverse(), b)).toEqual(diagnosticCycle(t, b));
  expect(todayPlan(t, b).id).toBe('baseline');
  expect(dailyPractice(t, b).tasks[1].id).toBe('baseline');
  expect(dailyPractice([...t, test(3, 7)], b).tasks[1]).toMatchObject({
    id: 'baseline',
    done: true,
  });
  expect(diagnosticCycle([...t, test(3, 7)], b).weeks).toEqual([first, test(3, 7)]);
  expect(diagnosticCycle(t, start - 1).nextIndex).toBe(0);
  expect(readingLoad([first, test(1, 2, 0)], [], b)).toEqual(readingLoad([first], [], b));
});
it('rotates through all ten texts with three immediate and two different delayed items', () => {
  const log: Attempt[] = [];
  expect(diagnostics).toHaveLength(10);
  expect(followUps).toHaveLength(diagnostics.length);
  diagnostics.forEach((passage, i) => {
    expect(diagnosticCycle(log, start + 7 * d * i).nextIndex).toBe(i);
    expect(passage.questions).toHaveLength(3);
    expect(followUps[i]).toHaveLength(2);
    const questions = [...passage.questions, ...followUps[i]];
    expect(new Set(questions.map((q) => q[0])).size).toBe(5);
    for (const [, a, c, e, k] of questions) {
      expect([0, 1, 2]).toContain(k);
      expect(new Set([a, c, e]).size).toBe(3);
    }
    log.push(test(i, 7 * i));
  });
  expect(diagnosticCycle(log, start + 70 * d).nextIndex).toBe(0);
});
it('requires 168 hours even when the new weekly diagnostic is ready, and excludes rereads', () => {
  expect(checkups([first], [], b - 1).ready).toBe(true);
  expect(checkups([first], [], b - 1).probe).toBeUndefined();
  expect(checkups([first], [], b).probe).toEqual(first);
  expect(checkups([first, test(0, 2)], [], b).probe).toBeUndefined();
  expect(checkups([first], [check], b).probe).toBeUndefined();
  expect(checkups([first], [], start + 21 * d).probe).toBeUndefined();
  expect(checkups([first, test(1, 7)], [check], b + 7 * d).probe?.index).toBe(1);
  expect(checkups([], [check], b).results).toEqual([]);
});
const read = {
  kind: 'rhythm',
  index: 0,
  span: 2,
  pace: 180,
  mode: 'guide',
  right: true,
  guidedFinish: true,
  at: start + 100,
} as const;
const second = { ...read, index: 1, at: start + 101 };
it('needs two different full guided texts at the same load before increasing one variable', () => {
  expect(readingLoad([first, second, read], [], b)).toMatchObject({ span: 3, pace: 180 });
  for (const r of [
    { ...second, index: 0 },
    { ...second, pace: 200 },
    { ...second, guidedFinish: false },
    { ...second, mode: 'page' as const },
  ]) {
    expect(readingLoad([read, r], [], b).span).toBe(2);
  }
  expect(
    readingLoad(
      [
        { ...read, span: 4 },
        { ...second, span: 4 },
      ],
      [],
      b,
    ),
  ).toMatchObject({ span: 4, pace: 200 });
  expect(readingLoad([read, { ...second, right: false }], [], b)).toMatchObject({
    span: 1,
    pace: 160,
  });
  expect(readingLoad([{ ...read, right: false, pace: 80, span: 1 }], [], b)).toMatchObject({
    span: 1,
    pace: 80,
  });
  expect(readingLoad([first, read, second], [check], b)).toMatchObject({ span: 2, pace: 180 });
  expect(readingLoad([first, read, second], [{ ...check, hits: 2, skipped: 0 }], b).span).toBe(3);
  expect(readingLoad([test(0, 0, 1)], [], b).span).toBe(1);
});
it('raises attention independently by modality and offers a lower level after misses', () => {
  const a = {
    kind: 'attention',
    mode: 'center',
    level: 1,
    hits: 4,
    centers: 4,
    total: 5,
    at: start,
  } as const;
  expect(focusLevel([a], 'center', b).level).toBe(1);
  expect(focusLevel([a, { ...a, at: b }], 'center', b).level).toBe(2);
  expect(focusLevel([a, { ...a, mode: 'shapes', at: b }], 'center', b).level).toBe(1);
  expect(focusLevel([a, { ...a, at: b, hits: 2 }], 'center', b).level).toBe(0);
  expect(focusLevel([a], 'center', b + 30 * d).level).toBe(0);
});
it('groups actual elapsed intervals, excluding the visible case and multiple attempts per question', () => {
  const story: ReadingResult = {
    kind: 'reading',
    session: { mode: 'story', world: 1, number: 1, indices: [0, 1, 2, 3], seed: 123 },
    answers: [0, 1, 2, 3].map((index) => ({ index, right: false, assisted: false })),
  };
  const initial = record({}, story, start);
  const review: ReadingResult = {
    ...story,
    session: { ...story.session, mode: 'review' },
    answers: story.answers.map((a) => ({ ...a, right: a.index !== 2, assisted: a.index === 1 })),
  };
  const early = record(initial, review, start + d - 1);
  expect(intervals(early, b).every((a) => a.total === 0)).toBe(true);
  for (const [i, n] of [1, 3, 7, 14].entries()) {
    const at = start + n * d;
    const after = record(initial, review, at);
    expect(intervals(after, at)[i]).toMatchObject({ total: 3, miss: 1, hint: 1, solo: 1 });
    expect(intervals(after, at - 1).every((a) => !a.total)).toBe(true);
    const again = record(after, review, at + 15 * d);
    expect(intervals(again, at + 15 * d).reduce((n, t) => n + t.total, 0)).toBe(3);
  }
});
