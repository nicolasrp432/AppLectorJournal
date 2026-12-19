// The storefront never receives an access token. The app owns the only
// authentication screen. Navigation intent is a short-lived flag, never a URL.
const intent = 'lectorlab:account-entry';
let until = 0;
export function accountLogin(enable = true) {
  until = enable ? Date.now() + 15 * 60 * 1000 : 0;
  try {
    if (enable) sessionStorage.setItem(intent, String(until));
    else sessionStorage.removeItem(intent);
  } catch {
    /* Native and private browsers can use the in-memory intent. */
  }
}
export function afterLogin() {
  let target = until;
  try {
    target = Number(sessionStorage.getItem(intent) ?? until);
  } catch {
    /* native */
  }
  return target > Date.now() ? ('/cuenta' as const) : ('/(tabs)/ruta' as const);
}

export type Benefit = 'book' | 'trial';
export type Account = {
  account_id: string;
  verified: boolean;
  origin: Benefit | 'free' | 'subscription';
  expires_at: string | null;
  book_available: boolean;
  trial_available: boolean;
};
export function readAccount(value: unknown, owner: string): Account | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Account;
  if (
    row.account_id !== owner ||
    !['free', 'subscription', 'trial', 'book'].includes(row.origin) ||
    [row.verified, row.book_available, row.trial_available].some((x) => typeof x !== 'boolean')
  )
    return null;
  if (
    row.expires_at !== null &&
    (typeof row.expires_at !== 'string' || !Number.isFinite(Date.parse(row.expires_at)))
  )
    return null;
  if ((row.origin === 'trial' || row.origin === 'book') && !row.expires_at) return null;
  return row;
}
export function nextBenefit(a: Account): Benefit | null {
  if (!a.verified || a.origin !== 'free') return null;
  return a.book_available ? 'book' : a.trial_available ? 'trial' : null;
}
