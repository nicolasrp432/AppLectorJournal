import { serials } from '../../constants/serials';
import { asLocalDate, calendarDay } from '../activity';
import {
  overview,
  delayedRecall,
  progress,
  record,
  reviewBatch,
  schedule,
  season,
  serialWorlds,
  stages,
  type ReadingResult,
  type SerialWorld,
  type Journal,
} from '../serials';

const now = new Date(2026, 11, 19, 23, 59).getTime();
const day = calendarDay(now);
const time = (plus: number) => asLocalDate(day + plus).getTime();
const story = (
  world: SerialWorld,
  number: number,
  indices = [0, 1, 2, 3],
  mode: ReadingResult['session']['mode'] = 'story',
): ReadingResult => ({
  kind: 'reading',
  session: { world, number, indices, mode, seed: 1 },
  answers: indices.map((index) => ({ index, right: true, assisted: false })),
});
it('has six distinct arcs, 48 new settings and 192 unique prompts with plausible choice structure', () => {
  const episodes = serialWorlds.flatMap((w) => serials[w].episodes);
  expect(episodes).toHaveLength(48);
  for (const key of ['title', 'story', 'transfer'] as const)
    expect(new Set(episodes.map((e) => e[key])).size).toBe(48);
  const tasks = episodes.flatMap((e) => e.tasks);
  expect(new Set(tasks.map((q) => q.ask)).size).toBe(192);
  for (const e of episodes) {
    expect(e.tasks.length).toBe(4);
    expect(new Set(e.tasks.slice(0, 3).map((t) => t.skill)).size).toBeGreaterThanOrEqual(2);
    expect(e.story.split(/\s+/).length).toBeGreaterThanOrEqual(45);
    for (const t of e.tasks) {
      expect(new Set(t.options.map((s) => s.trim().toLowerCase())).size).toBe(3);
      expect(t.why.length).toBeGreaterThan(15);
    }
  }
});
it.each(serialWorlds)(
  'world %i cannot skip chapters or unlock the next pair with a failed test',
  (world) => {
    let j: Journal = {};
    expect(serials[world].episodes).toHaveLength(8);
    for (const stage of stages) {
      const lab = { kind: 'lab' as const, world, stage, passed: true };
      expect(record(j, lab, now)).toBe(j);
      expect(record(j, story(world, stage * 2), now)).toBe(j);
      j = record(j, story(world, stage * 2 - 1), now);
      j = record(j, story(world, stage * 2), now);
      expect(progress(season(j, world)).nextLab).toBe(stage);
      j = record(j, { ...lab, passed: false }, now);
      expect(progress(season(j, world)).next).toBeUndefined();
      expect(record(j, story(world, stage * 2 + 1), now)).toBe(j);
      j = record(j, lab, now);
      expect(record(j, lab, now)).toBe(j);
    }
    expect(progress(season(j, world)).sealed).toBe(true);
    expect(overview(j, day)).toMatchObject({ completed: 8, seals: 4 });
  },
);
it('schedules misses, hints and unaided recall separately on local calendar days', () => {
  const s = story(3, 1);
  s.answers[0].assisted = true;
  s.answers[1].right = false;
  const j = record({}, s, now);
  expect(reviewBatch(schedule(j), day)).toBeUndefined();
  expect(reviewBatch(schedule(j), day + 1)).toMatchObject({
    world: 3,
    number: 1,
    indices: [1],
    reason: 'miss',
  });
  expect(reviewBatch(schedule(j), day + 5)?.indices).toEqual([1, 0, 2, 3]);
  expect(record(j, story(3, 1, [1], 'review'), now)).toBe(j);
  expect(record(j, story(3, 1, [1], 'mastery'), time(1))).toBe(j);
  const next = record(j, story(3, 1, [1], 'review'), time(1));
  expect(schedule(next)[0].index).toBe(0);
  expect(overview(next, day + 2)).toMatchObject({ week: 0, completed: 1, reviews: 1, due: 1 });
});
it('keeps overdue questions in their own context and retires successful recalls', () => {
  let j = record({}, story(2, 1), now);
  j = record(j, story(4, 1), now);
  for (const step of [5, 19, 54]) {
    for (const world of [2, 4] as const) {
      const cards = schedule(j, world);
      expect(cards.map((q) => q.day)).toEqual(Array(4).fill(day + step));
      const batch = reviewBatch(cards, day + step)!;
      expect(batch.indices).toEqual([0, 1, 2, 3]);
      j = record(j, story(world, 1, batch.indices, 'review'), time(step));
      expect(reviewBatch(schedule(j, world), day + step)).toBeUndefined();
    }
  }
  expect(schedule(j)).toHaveLength(0);
  expect(overview(j, day + 55)).toMatchObject({ reviews: 6, seals: 0, completed: 2 });
});
it('rejects partial, repeated or mismatched answer sets', () => {
  const j = {};
  for (const ids of [[1], [0, 0, 2, 3], [0, 1, 2, 9]])
    expect(record(j, story(1, 1, ids), now)).toBe(j);
  const test = story(1, 1);
  test.answers.reverse();
  expect(record(j, test, now)).toBe(j);
});

it('measures only delayed story questions, separately per world and without counting repeats twice', () => {
  let j = record({}, story(2, 1), now);
  expect(delayedRecall(j)).toEqual({ checked: 0, solo: 0 });
  const retry = story(2, 1, [0, 1, 2, 3], 'review');
  retry.answers[1].assisted = true;
  retry.answers[2].right = false;
  j = record(j, retry, time(5));
  expect(delayedRecall(j, 2)).toEqual({ checked: 3, solo: 1 });
  expect(delayedRecall(j, 4)).toEqual({ checked: 0, solo: 0 });
  expect(schedule(j, 4)).toEqual([]);
  j = record(j, story(2, 1, [2], 'review'), time(6));
  expect(delayedRecall(j)).toEqual({ checked: 3, solo: 2 });
});
