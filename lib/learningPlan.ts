import { readAccount } from './lectorlab';
import type { SerialWorld } from './serials';

export const plansPilot = process.env.EXPO_PUBLIC_LECTORLAB_PLANS === 'pilot';
export type Plan = 'legacy' | 'pending' | 'offline' | 'free' | 'premium';

// Only an owner-bound RPC response can grant access. Navigation, persisted
// profile data and the checkout URL are never proof of payment.
export function accountPlan(value: unknown, owner: string, now: number): Plan {
  const account = readAccount(value, owner);
  if (!account) return 'offline';
  if (account.origin === 'free') return 'free';
  if (account.expires_at && Date.parse(account.expires_at) <= now) return 'offline';
  return 'premium';
}

export function extended(plan: Plan) {
  return plan === 'premium' || plan === 'legacy';
}

// The first serial can be finished. In each other world the first two
// chapters and their mastery challenge form one complete arc.
// Past chapters, reviews and seals stay playable after a downgrade.
export function included(plan: Plan, world: SerialWorld, episode: number, earned = false) {
  return extended(plan) || world === 1 || episode <= 2 || earned;
}
