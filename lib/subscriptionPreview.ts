import { nextBenefit, type Account } from './lectorlab';

// Display-only estimates. Never pass these amounts, or any plan from the URL,
// to a payment provider. Checkout will resolve a server-owned recurring Price.
export type Period = 'monthly' | 'yearly';
const prices = { monthly: 499, yearly: 2999 } as const;

export function euro(cents: number) {
  return (cents / 100).toFixed(2).replace('.', ',') + ' €';
}

export function preview(period: Period) {
  const annual = period === 'yearly';
  const amount = prices[period];
  return {
    title: annual ? 'Anual' : 'Mensual',
    period: annual ? 'año' : 'mes',
    price: euro(amount),
    equivalent: euro(Math.round(amount / (annual ? 12 : 1))),
    twelveMonths: euro(annual ? amount : amount * 12),
    saving: euro(prices.monthly * 12 - prices.yearly),
  };
}

export function accountAction(account: Account | null, guest: boolean) {
  if (guest) return 'Inicia sesión para ver tus beneficios';
  if (!account) return 'Comprobar mi plan';
  if (account.origin !== 'free') return 'Volver a mi acceso Premium';
  if (!account.verified) return 'Comprobar mi correo';
  const benefit = nextBenefit(account);
  if (benefit === 'book') return 'Ver mis 30 días con el libro';
  if (benefit === 'trial') return 'Ver mi prueba de 7 días';
  return 'Volver a mi cuenta';
}

// A sandbox checkout must never redirect to an arbitrary or live payment URL.
export function testCheckoutUrl(value: unknown) {
  if (
    typeof value !== 'string' ||
    !/^https:\/\/checkout\.stripe\.com\/(?:c|g)\/pay\/cs_test_[a-zA-Z0-9]+(?:#.*)?$/.test(value)
  )
    return null;
  return value;
}
