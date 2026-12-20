import { dailyCoach, durations, goals, practiceWeek, extraPractice } from '../dailyCoach';
import { baseline, type Attempt } from '../training';
import { record, type ReadingResult } from '../serials';

const now = new Date(2026, 11, 19, 14).getTime();
const day = 86400000;
const test = { ...baseline(0, 40, 3), at: now - 7 * day };
const story: ReadingResult = {
  kind: 'reading',
  session: { mode: 'story', world: 1, number: 1, indices: [0, 1, 2, 3], seed: 80 },
  answers: [0, 1, 2, 3].map((index) => ({ index, right: index > 1, assisted: false })),
};
const journal = record({}, story, now - 2 * day);
const checks = [{ index: 0, read: test.at, at: now, hits: 1, skipped: 1 }];
it('always builds nested 5-minute blocks of distinct, launchable steps', () => {
  for (const goal of goals)
    for (const age of [1, 3, 7, 9, 22])
      for (const offset of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
        const at = now - offset * day;
        const attempts = [{ ...test, at: at - age * day }];
        const sample = record({}, story, at - 2 * day);
        for (const history of [undefined, sample]) {
          const plans = durations.map((minutes) =>
            dailyCoach({ coach: { goal, minutes }, attempts, journal: history }, at),
          );
          for (const plan of plans) {
            expect(plan.remaining).toBe(plan.minutes);
            expect(plan.steps).toEqual(plans[2].steps.slice(0, (plan.minutes / 5) * 2));
            expect(new Set(plan.steps.map((s) => s.id)).size).toBe((plan.minutes / 5) * 2);
          }
        }
      }
});
it('pins the exact due check and chapter across reload and an extension, without crediting unrelated attempts', () => {
  const attempts = [test];
  const first = dailyCoach({ attempts, journal }, now);
  expect(first.steps.map((s) => s.id)).toEqual(['check', 'review']);
  const coach = JSON.parse(JSON.stringify({ minutes: 10, goal: first.goal, plan: first.plan }));
  const partial = dailyCoach({ coach, journal, checks, attempts }, now);
  expect(partial.count).toBe(1);
  expect(partial.next).toMatchObject({ id: 'review', world: 1, number: 1, indices: [0, 1] });
  const session = { ...story.session, mode: 'review' as const, indices: [0, 1] };
  const updated = record(journal, { ...story, session, answers: story.answers.slice(0, 2) }, now);
  const data = { attempts, journal: updated, checks, coach };
  expect(dailyCoach(data, now)).toMatchObject({ count: 2, remaining: 5, started: true });
  expect(dailyCoach({ ...data, coach: { ...coach, minutes: 5 } }, now).next).toBeUndefined();
  expect(dailyCoach(data, now + day)).toMatchObject({ started: false, count: 0, minutes: 10 });
  expect(dailyCoach({ journal }, now).next?.id).toBe('review');
});
it('keeps preferences, credits genuine activity once per day, and reacts to a weak delayed check', () => {
  const coach = { minutes: 5, goal: 'Ritmo' } as const;
  expect(dailyCoach({ coach }, now).next?.id).toBe('baseline');
  const recent = { ...test, at: now - day };
  const guided: Attempt = { kind: 'rhythm', index: 0, span: 1, pace: 160, right: true, at: now };
  const data = { coach, attempts: [recent, guided, { ...guided, at: now - 1 }] };
  expect(dailyCoach(data, now).count).toBe(1);
  expect(dailyCoach(data, now - 2).count).toBe(0);
  expect(dailyCoach({ attempts: [test], checks }, now).next?.id).toBe('loci');
  expect(dailyCoach({ ...data, coach: { ...coach, goal: 'Memoria' } }, now).next?.id).toMatch(
    /loci|wordspan|freereading/,
  );
});
it('skips a check invalidated by a later reread without giving credit', () => {
  const { plan } = dailyCoach({ attempts: [test] }, now);
  const result = dailyCoach(
    { attempts: [test, { ...test, at: now }], coach: { minutes: 10, goal: plan.goal, plan } },
    now,
  );
  expect(result.steps[0]).toMatchObject({ unavailable: true, done: false });
  expect(result.next?.id).not.toBe('check');
});

it('rotates ten free pairs, counts free practice, preserves personal settings', () => {
  const coach = { minutes: 15, goal: 'Memoria' } as const;
  const data = {
    journal,
    attempts: [test],
    coach: { ...coach, plan: dailyCoach({ coach, journal }, now).plan },
  };
  const pairs = new Set<string>();
  for (let i = 0; i < 10; i++) {
    const at = now + i * day;
    const free = dailyCoach(data, at, false);
    expect(free.steps).toEqual(dailyCoach({}, at, false).steps);
    expect(free).toMatchObject({ total: 2, remaining: 5, minutes: 5, started: false });
    const ids = free.steps.map((s) => s.id);
    pairs.add(ids.join(','));
    const attempts: Attempt[] = ids.map((exercise) => ({
      kind: 'practice',
      exercise,
      level: 0,
      at,
    }));
    expect(dailyCoach({ attempts: [...attempts, ...attempts] }, at, false)).toMatchObject({
      count: 2,
      next: undefined,
      started: true,
      remaining: 0,
    });
  }
  expect(pairs.size).toBe(10);
  expect(dailyCoach(data, now, true)).toMatchObject({ ...coach, plan: data.coach.plan });
});

it('counts only distinct practice dates in the last seven local days', () => {
  const attempts = [0, 0, 2, 6, 7, -1].map((n) => ({ ...test, at: now - n * day }));
  const week = practiceWeek(attempts, now);
  expect(week.count).toBe(3);
  expect(week.days.map((d) => d.done)).toEqual([true, false, false, false, true, false, true]);
});
it('requires XP and the daily pair and prevents a third round after reloading or syncing', () => {
  for (let offset = 0; offset < 10; offset++) {
    const at = now + offset * day;
    const empty = dailyCoach({}, at, false);
    expect(extraPractice({}, at, 500, empty)).toBeUndefined();
    const attempts: Attempt[] = empty.steps.map((s) => ({
      kind: 'practice',
      exercise: s.id,
      level: 0,
      at,
    }));
    const base = dailyCoach({ attempts }, at, false);
    expect(extraPractice({ attempts }, at, 9, base)).toBeUndefined();
    const extra = extraPractice({ attempts }, at, 10, base)!;
    expect(extra.count).toBe(0);
    expect(extra.remaining).toBe(5);
    expect(new Set([...base.steps, ...extra.steps].map((s) => s.id)).size).toBe(4);
    for (const step of extra.steps)
      attempts.push({ kind: 'practice', exercise: step.id, level: 0, at });
    expect(extraPractice({ attempts: attempts.slice().reverse() }, at, 500, base)).toMatchObject({
      count: 2,
      next: undefined,
    });
    expect(extraPractice({ attempts }, at + day, 500, base)).toBeUndefined();
  }
});
