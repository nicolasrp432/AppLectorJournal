import { probes, scenes, stories, storyAt } from '../../constants/routineStory';
import { wordCount } from '../assessment';
import {
  choices,
  googleReminder,
  icsReminder,
  mergeRoutine,
  questionsFor,
  routineState,
  understood,
  wordsIn,
  type Entry,
  type Routine,
} from '../routine';

const day = 86400000;
const start = new Date(2027, 0, 4, 21).getTime();
const read = (at: number, from: number, count: number, hits = 2, total = 2): Entry => ({
  at,
  kind: 'read',
  from,
  count,
  words: wordsIn(from, count),
  seconds: 90,
  hits,
  total,
});
// Plays one session a day, like the screen does.
function play(days: number, hits = (total: number) => total, extras = false) {
  const routine: Routine = { log: [] };
  const seen: string[] = [];
  for (let d = 0; d < days; d++) {
    const at = start + d * day;
    const s = routineState(routine, at);
    seen.push(s.mode === 'read' ? 'r' + s.count : s.mode);
    const total = s.mode === 'test' ? 5 : Math.min(3, s.count);
    routine.log.push(
      s.mode === 'book'
        ? { ...read(at, 0, 1, 1, 1), kind: 'book', words: 0, seconds: 300 }
        : s.mode === 'test'
          ? { ...read(at, s.tests.length, 1, 4, 5), kind: 'test', words: 300 }
          : read(at, s.next, s.count, hits(total), total),
    );
    if (extras && routineState(routine, at + 1).extra) {
      const { next } = routineState(routine, at + 1);
      routine.log.push({ ...read(at + 1, next, 1, 1, 1), kind: 'extra' });
    }
  }
  return { routine, seen };
}

it('starts with two scenes and grows after three understood sessions', () => {
  expect(play(8).seen).toEqual(['r2', 'r2', 'r2', 'r3', 'r3', 'r3', 'test', 'r4']);
});
it('lasts the whole trial even for a perfect reader who takes every extra scene', () => {
  for (const extras of [false, true]) {
    const { seen, routine } = play(14, undefined, extras);
    expect(seen).not.toContain('book');
    expect(seen[6]).toBe('test');
    expect(seen[13]).toBe('test');
    expect(routine.log.some((e) => e.kind === 'extra')).toBe(extras);
  }
});
it('never skips or repeats a scene', () => {
  const visited = play(60, undefined, true)
    .routine.log.filter((e) => e.kind === 'read' || e.kind === 'extra')
    .flatMap((e) => Array.from({ length: e.count }, (_, i) => e.from + i));
  expect(visited).toEqual(scenes.map((_, i) => i));
});
it('steps down after two poor sessions in a row, never below the first level', () => {
  const log = [0, 1, 2].map((i) => read(start + i * day, i * 2, 2));
  const state = (...hits: number[]) =>
    routineState(
      { log: [...log, ...hits.map((h, i) => read(start + (3 + i) * day, 6 + i * 3, 3, h, 3))] },
      start + 9 * day,
    ).level;
  expect(state()).toBe(2);
  expect(state(1)).toBe(2);
  expect(state(1, 3, 1)).toBe(2);
  expect(state(1, 1)).toBe(1);
  expect(play(6, () => 0).seen).toEqual(['r2', 'r2', 'r2', 'r2', 'r2', 'r2']);
});
it('does not reward a text that was skipped', () => {
  const fast = { ...read(start, 0, 2), seconds: 4 };
  expect(understood(fast)).toBe('fair');
  expect(understood({ ...fast, hits: 1, seconds: 90 })).toBe('fair');
});
it('allows one session a day and keeps the place after a gap', () => {
  const routine = { log: [read(start, 0, 2)] };
  expect(routineState(routine, start + 60000).done).toBe(true);
  const later = routineState(routine, start + 20 * day);
  expect(later).toMatchObject({ done: false, next: 2, number: 2, active: 0 });
});
it('merges two devices without losing or duplicating sessions', () => {
  const a: Routine = { anchor: 'A', set: 1, log: [read(start, 0, 2)] };
  const b: Routine = { anchor: 'B', set: 2, log: [read(start, 0, 2), read(start + day, 2, 2)] };
  expect(mergeRoutine(a, b)).toEqual(b);
  expect(mergeRoutine(b, a)).toEqual(b);
  expect(mergeRoutine(a, undefined)).toBe(a);
  expect(() => mergeRoutine({ log: [{ ...a.log[0], hits: 9 }] }, b)).toThrow();
});
it('keeps every scene and question readable on its own', () => {
  for (const s of scenes) {
    expect(wordCount(s.text)).toBeGreaterThanOrEqual(75);
    expect(wordCount(s.text)).toBeLessThanOrEqual(115);
    expect(s.ask.startsWith('¿') && s.ask.endsWith('?')).toBe(true);
  }
  for (const p of probes) expect(Math.abs(wordCount(p.text) - 300)).toBeLessThan(10);
  const all = [...scenes.map((s) => s.quiz), ...probes.flatMap((p) => p.quiz)];
  const places = [0, 0, 0];
  for (const quiz of all) {
    const options = choices(quiz);
    expect(new Set(options.map((o) => o.text)).size).toBe(3);
    expect(options.find((o) => o.right)?.text).toBe(quiz[1]);
    places[options.findIndex((o) => o.right)]++;
  }
  // No position may be a winning strategy.
  expect(Math.max(...places)).toBeLessThan(all.length / 2);
  expect(questionsFor(0, 5)).toEqual([scenes[0].quiz, scenes[2].quiz, scenes[4].quiz]);
});
it('writes a daily reminder that starts tomorrow and stops after two months', () => {
  const ics = icsReminder(21, start, 'https://example.test/hoy');
  expect(ics).toContain('DTSTART:20270105T210000');
  expect(ics).toContain('RRULE:FREQ=DAILY;COUNT=60');
  expect(decodeURIComponent(googleReminder(21, start, 'https://example.test/hoy'))).toContain(
    'dates=20270105T210000/20270105T210500',
  );
});
describe('guide speed', () => {
  const after = (...entries: Partial<Entry>[]) =>
    routineState(
      { log: entries.map((e, i) => ({ ...read(start + i * day, i * 2, 2), ...e })) },
      start + 20 * day,
    );
  it('starts free, then at the speed the reader showed', () => {
    expect(routineState(undefined, start)).toMatchObject({ guided: false, pace: 180 });
    const words = wordsIn(0, 2);
    expect(after({ seconds: (words / 204) * 60 })).toMatchObject({ guided: true, pace: 200 });
    expect(after({ seconds: 4 }).pace).toBe(180);
  });
  it('goes up only when the text was understood, and not together with the length', () => {
    expect(after({ pace: 200 }).pace).toBe(210);
    expect(after({ pace: 200, hits: 1 }).pace).toBe(200);
    expect(after({ pace: 200, hits: 0 }).pace).toBe(180);
    const longer = after({ pace: 200 }, { pace: 210 }, { pace: 220 });
    expect(longer).toMatchObject({ level: 2, pace: 220 });
    expect(after({ pace: 400 }).pace).toBe(400);
  });
  it('keeps the last choice of the reader', () => {
    expect(after({ pace: 200 }, {})).toMatchObject({ guided: false, pace: 210 });
    expect(after({}, {}).guided).toBe(true);
  });
});
it('refuses damaged warm-ups and speeds from another device', () => {
  const good = {
    ...read(start, 0, 2),
    pace: 200,
    warmup: { id: 'hunt' as const, rung: 0, mark: 9 },
  };
  expect(mergeRoutine({ log: [good] }, undefined)?.log).toEqual([good]);
  for (const bad of [
    { pace: 900 },
    { warmup: { ...good.warmup, id: 'toString' as 'hunt' } },
    { warmup: { ...good.warmup, mark: NaN } },
    { warmup: null as never },
  ])
    expect(() => mergeRoutine({ log: [{ ...good, ...bad }] }, undefined)).toThrow();
});

describe('more than one story', () => {
  it('never mixes two stories in one session', () => {
    for (const e of play(60, undefined, true).routine.log)
      if (e.kind === 'read' || e.kind === 'extra')
        expect(storyAt(e.from + e.count - 1)).toBe(storyAt(e.from));
    expect(stories.map((s) => s.from)).toEqual([0, stories[0].end]);
    expect(stories.at(-1)!.end).toBe(scenes.length);
  });
  it('goes on with the own book of the reader, a little longer every three sittings', () => {
    const { seen, routine } = play(60);
    expect(seen.at(-1)).toBe('book');
    expect(seen.filter((m) => m === 'test')).toHaveLength(probes.length);
    const books = routine.log.filter((e) => e.kind === 'book').length;
    const state = routineState(routine, start + 60 * day);
    expect(state).toMatchObject({ left: 0, count: 0, extra: false });
    expect(state.minutes).toBe(Math.min(15, 5 + Math.floor(books / 3)));
    expect(mergeRoutine(routine, routine)?.log).toEqual(routine.log);
  });
});
describe('coming back', () => {
  const log = Array.from({ length: 6 }, (_, i) => read(start + i * day, i * 2, 2, 1, 2));
  const after = (days: number) => routineState({ log }, start + (5 + days) * day);
  it('reminds the last scenes from the second day on', () => {
    expect(after(1).recap).toEqual([]);
    expect(after(2).recap).toEqual(scenes.slice(10, 12));
  });
  it('puts the test off once after four days away', () => {
    expect(after(1).mode).toBe('test');
    expect(after(4)).toMatchObject({ mode: 'read', back: true });
    const resumed = [...log, read(start + 9 * day, 12, 2)];
    expect(routineState({ log: resumed }, start + 10 * day).mode).toBe('test');
  });
  it('shortens the first text by one scene, never below two', () => {
    const three = [0, 1, 2].map((i) => read(start + i * day, i * 2, 2));
    expect(routineState({ log: three }, start + 3 * day).count).toBe(3);
    expect(routineState({ log: three }, start + 6 * day)).toMatchObject({ level: 2, count: 2 });
    expect(routineState({ log: [three[0]] }, start + 9 * day).count).toBe(2);
  });
});
