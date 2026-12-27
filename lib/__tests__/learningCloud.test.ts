import { canonical, exchangeLearning, mergeLearning, snapshot } from '../learningCloud';
import { supabase } from '../supabase';
import { record, type ReadingResult } from '../serials';
import { baseline } from '../training';
import { dailyCoach } from '../dailyCoach';
import { attention } from '../../constants/lessons';
jest.mock('../supabase', () => ({
  supabase: { from: jest.fn(), auth: { getSession: jest.fn() } },
}));
const from = supabase.from as jest.Mock;
const session = supabase.auth.getSession as jest.Mock;
const now = new Date(2026, 11, 19, 15).getTime(),
  day = 86400000;
const test = { ...baseline(8, 50, 3), at: now - 7 * day };
const story: ReadingResult = {
  kind: 'reading',
  session: { world: 2, number: 1, mode: 'story', seed: 123, indices: [0, 1, 2, 3] },
  answers: [0, 1, 2, 3].map((index) => ({ index, right: false, assisted: false })),
};
const journal = record({}, story, now - 3 * day);
const checks = [{ index: 8, at: now, read: test.at, hits: 1, skipped: 1 }];
const plan = dailyCoach({ attempts: [test], journal }, now).plan;
const a = snapshot(
  {
    attempts: [test],
    journal,
    coach: { minutes: 10, goal: plan.goal, plan },
    marks: { coach: now },
  },
  { [attention.src]: { favorite: true, second: 0 } },
  { [attention.src]: { favorite: now, second: 0 } },
);
const b = snapshot(
  { checks, practiceTimes: [now], goal: 5, marks: { goal: now } },
  { [attention.src]: { favorite: false, second: 14 } },
  { [attention.src]: { favorite: 0, second: now } },
);
beforeEach(() => {
  jest.resetAllMocks();
  session.mockResolvedValue({ data: { session: { user: { id: 'reader' } } } });
});
it('recovers across two clients with a concurrent insert, a stale revision and missing network', async () => {
  let row: { revision: number; payload: typeof a } | undefined;
  let offline = false,
    collisions = 0;
  from.mockImplementation(() => {
    let pending: typeof row;
    let expected = 0;
    const q = {
      select: () => q,
      eq: (key: string, n: number) => {
        if (key === 'revision') expected = n;
        return q;
      },
      abortSignal: () => q,
      insert: (write: typeof row) => {
        pending = write;
        return q;
      },
      update: (write: typeof row) => {
        pending = write;
        return q;
      },
      maybeSingle: async () => {
        if (offline) throw Error('offline');
        if (!pending) return { data: row };
        if ((row?.revision ?? 0) !== expected) {
          collisions++;
          return { data: null, error: expected ? null : { code: '23505' } };
        }
        row = JSON.parse(JSON.stringify(pending));
        return { data: { revision: pending.revision } };
      },
    };
    return q;
  });
  const sync = (client: typeof a) =>
    exchangeLearning('reader', client, new AbortController().signal);
  await Promise.all([sync(a), sync(b)]);
  expect(collisions).toBe(1);
  const first = await sync(a);
  expect(first).toEqual(await sync(b));
  expect(first.diagnostics).toEqual([test]);
  expect(first.preferences.values.coach?.plan).toEqual(plan);
  expect(first.academy.books[attention.src]).toEqual({ favorite: true, second: 14 });
  expect(first.checks).toEqual(checks);
  expect(row?.revision).toBe(2);
  offline = true;
  await expect(sync(first)).rejects.toThrow('offline');
  offline = false;
  const left = record(
    journal,
    {
      ...story,
      session: { ...story.session, mode: 'review', indices: [0] },
      answers: [story.answers[0]],
    },
    now + 1,
  );
  const right = record(
    journal,
    {
      ...story,
      session: { ...story.session, mode: 'review', indices: [1] },
      answers: [story.answers[1]],
    },
    now + 2,
  );
  await Promise.all([sync({ ...first, journal: left }), sync({ ...first, journal: right })]);
  expect(collisions).toBe(2);
  const end = await sync(first);
  const answers = end.journal[2]?.stories[1].answers;
  expect(answers?.[0].reviewed && answers?.[1].reviewed).toBe(true);
  expect(row?.revision).toBe(4);
  expect(canonical(end)).toEqual(canonical(await sync(first)));
});
it('does not send personal text, replace the first check, or undo a later unfavorite', () => {
  const local = {
    checks: [{ ...checks[0], at: now + 1, hits: 0 }],
    name: 'PRIVATE',
    bio: 'PRIVATE',
    trainingSync: true,
  };
  const state = snapshot(
    local,
    { [attention.src]: { favorite: false, second: 1 } },
    { [attention.src]: { favorite: now + 1, second: 0 } },
  );
  const merged = mergeLearning(mergeLearning(a, b), state);
  expect(merged.checks).toEqual(checks);
  expect(merged.academy.books[attention.src].favorite).toBe(false);
  expect(canonical(merged)).not.toContain('PRIVATE');
  expect(() =>
    mergeLearning(a, {
      ...b,
      preferences: {
        values: { coach: { minutes: 10, goal: 'Ritmo', plan } },
        at: { coach: now + 1 },
      },
    }),
  ).toThrow();
});
it('does not contact tables for guests, cancelled sessions or another account', async () => {
  for (const id of ['local', 'guest', 'another', 'reader']) {
    const request = new AbortController();
    if (id === 'reader') request.abort();
    await expect(exchangeLearning(id, a, request.signal)).rejects.toThrow();
  }
  expect(from).not.toHaveBeenCalled();
});
it('keeps the record of a reader who finished a lesson that is now shorter', () => {
  const books = { [attention.src]: { favorite: true, second: attention.seconds + 9 } };
  const old = snapshot({}, books, { [attention.src]: { favorite: now, second: now } });
  const merged = mergeLearning(a, old);
  expect(merged.academy.books[attention.src]).toEqual({
    favorite: true,
    second: attention.seconds,
  });
});

it('keeps daily routine sessions from both devices', () => {
  const entry = {
    at: now,
    kind: 'read' as const,
    from: 0,
    count: 2,
    words: 189,
    seconds: 60,
    hits: 2,
    total: 2,
  };
  const one = snapshot({ routine: { anchor: 'A', set: 1, log: [entry] } });
  const two = snapshot({ routine: { log: [{ ...entry, at: now + day, from: 2 }] } });
  const merged = mergeLearning(one, two);
  expect(merged.preferences.values.routine?.log.map((e) => e.from)).toEqual([0, 2]);
  expect(merged.preferences.values.routine?.anchor).toBe('A');
  expect(canonical(mergeLearning(two, one))).toBe(canonical(merged));
  expect(mergeLearning(a, b).preferences.values).not.toHaveProperty('routine');
});
