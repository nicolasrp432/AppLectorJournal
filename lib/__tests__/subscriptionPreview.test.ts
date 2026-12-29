import { accountAction, preview, testCheckoutUrl } from '../subscriptionPreview';
import type { Account } from '../lectorlab';

const free: Account = {
  account_id: 'reader',
  origin: 'free',
  verified: true,
  book_available: false,
  trial_available: true,
  expires_at: null,
};
test('compares a year of monthly payments against one annual price in euro cents', () => {
  expect(preview('monthly')).toMatchObject({
    price: '4,99 €',
    twelveMonths: '59,88 €',
    saving: '29,89 €',
  });
  const annual = preview('yearly');
  expect(annual.price).toBe('29,99 €');
  expect(annual.twelveMonths).toBe(annual.price);
  expect(annual.equivalent).toBe('2,50 €');
  expect(annual.saving).toBe(preview('monthly').saving);
});
test('shows only verified benefits with book priority', () => {
  const book = { ...free, book_available: true };
  expect(accountAction(free, false)).toContain('7 días');
  expect(accountAction(book, false)).toContain('mi compra');
  expect(accountAction({ ...book, verified: false }, false)).toContain('correo');
  expect(accountAction({ ...free, trial_available: false }, false)).toBe('Volver a mi cuenta');
});
test('a guest or a failed check never sees a benefit claim', () => {
  expect(accountAction(null, false)).toBe('Comprobar mi plan');
  expect(accountAction(null, true)).toContain('Inicia sesión');
});
test.each(['trial', 'book', 'subscription'] as const)(
  'does not upsell to an active %s reader',
  (origin) => {
    expect(accountAction({ ...free, origin, book_available: true }, false)).toBe(
      'Volver a mi acceso Premium',
    );
  },
);

test('checkout links accept only test sessions on the exact Stripe host', () => {
  const url = 'https://checkout.stripe.com/g/pay/cs_test_1234#example';
  expect(testCheckoutUrl(url)).toBe(url);
  for (const wrong of [
    null,
    {},
    url.replace('test', 'live'),
    url.replace('.com/', '.com.example/'),
    url.replace('https', 'http'),
  ])
    expect(testCheckoutUrl(wrong)).toBeNull();
});
