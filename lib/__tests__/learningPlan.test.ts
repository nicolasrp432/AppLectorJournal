import { accountPlan, included, extended } from '../learningPlan';
import { serialWorlds, stages } from '../serials';
import { tutorError } from '../tutor';

const now = Date.now();
const account = {
  account_id: 'one',
  verified: true,
  origin: 'free',
  trial_available: false,
  book_available: false,
  expires_at: null,
};
it.each(['book', 'trial', 'subscription'])(
  'accepts only current %s access for the active reader',
  (origin) => {
    const valid = { ...account, origin, expires_at: new Date(now + 100).toISOString() };
    expect(accountPlan(valid, 'one', now)).toBe('premium');
    expect(accountPlan(valid, 'one', now + 100)).toBe('offline');
    expect(accountPlan(valid, 'two', now)).toBe('offline');
    expect(accountPlan({ ...valid, expires_at: 'no' }, 'one', now)).toBe('offline');
  },
);
it('does not turn a failed check into marketing consent or premium', () => {
  expect(accountPlan(null, 'one', now)).toBe('offline');
  expect(accountPlan(account, 'one', now)).toBe('free');
  expect(extended('offline')).toBe(false);
  expect(extended('pending')).toBe(false);
  expect(extended('legacy')).toBe(true);
});
it('includes nine complete free arcs and always preserves completed chapters', () => {
  const arcs = serialWorlds.flatMap((world) => stages.map((stage) => ({ world, stage })));
  expect(arcs.filter(({ world, stage }) => included('free', world, stage * 2))).toHaveLength(9);
  for (const { world, stage } of arcs) {
    expect(included('free', world, stage * 2 - 1)).toBe(included('free', world, stage * 2));
    expect(included('free', world, stage * 2, true)).toBe(true);
    expect(included('premium', world, stage * 2)).toBe(true);
  }
  expect(included('free', 1, 8)).toBe(true);
  expect(included('free', 6, 3)).toBe(false);
});
it('distinguishes account limits and keeps local hints available', () => {
  expect(tutorError(new Error('estado 402'))).toMatch(/Premium/);
  expect(tutorError(new Error('estado 429: Límite diario'))).toMatch(/00:00 UTC/);
});
