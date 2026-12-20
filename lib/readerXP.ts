import type { Profile } from '../types/db';

// New steps count immediately offline. Only the part not yet accounted for
// by Supabase is provisional. Spending XP cannot undo earned milestones.
export function readerXP(route: number, profile?: Profile | null, spent = 0) {
  const credited = profile?.route_xp ?? 0;
  const pending = Math.max(0, route - credited);
  const points = (profile?.xp ?? 0) + pending;
  return { points, earned: Math.max(points + spent, route, credited), pending };
}
