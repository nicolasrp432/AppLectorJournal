import {
  archived,
  membershipDetails,
  stripeDestination,
  type Membership,
} from '../subscriptionManagement';
import type { Account } from '../lectorlab';
const paid: Account = {
  account_id: 'a',
  origin: 'subscription',
  verified: true,
  trial_available: false,
  book_available: false,
  expires_at: '2027-12-20T12:00:00Z',
};
const annual: Membership = {
  ref: 'ref',
  period: 'yearly',
  status: 'active',
  paid_until: paid.expires_at,
  changed_at: 1797727000,
  ending: false,
  scheduled: false,
  syncing: false,
};

test('a scheduled change keeps cancellation available, and a pending cancellation leaves the paid date visible', () => {
  expect(membershipDetails(paid, annual)).toMatchObject({ canChange: true, canCancel: true });
  expect(membershipDetails(paid, { ...annual, scheduled: true })).toMatchObject({
    canChange: false,
    canCancel: true,
  });
  const ending = membershipDetails(paid, { ...annual, ending: true });
  expect(ending).toMatchObject({ canChange: false, canCancel: false });
  expect(ending.note).toMatch(/2027.*cancelada/);
});
test('access and billing stay separate for a book, trial, and recovered history', () => {
  for (const origin of ['book', 'trial'] as const) {
    const d = membershipDetails({ ...paid, origin });
    expect(d.note).toContain('Sin renovación automática');
    expect(d.canCancel).toBeFalsy();
  }
  expect(archived({ ...annual, status: 'canceled' })).toBe(true);
  expect(archived({ ...annual, status: 'past_due' })).toBe(false);
  expect(
    membershipDetails({ ...paid, origin: 'free' }, { ...annual, status: 'past_due' }).canChange,
  ).toBe(false);
  expect(membershipDetails(paid, { ...annual, syncing: true }).canChange).toBe(false);
});
test('billing links only go to the right Stripe screen', () => {
  expect(
    stripeDestination('https://billing.stripe.com/p/session?secret=test_fixture', 'portal'),
  ).toBeTruthy();
  expect(stripeDestination('https://invoice.stripe.com/i/fixture', 'invoice')).toBeTruthy();
  for (const url of [
    'https://invoice.stripe.com.evil/i/x',
    'https://billing.stripe.com@evil.example/p/session?x',
    'javascript:alert(1)',
    'http://invoice.stripe.com/i/x',
    null,
  ]) {
    expect(stripeDestination(url, 'portal')).toBeNull();
    expect(stripeDestination(url, 'invoice')).toBeNull();
  }
});
