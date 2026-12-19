import { supabase } from './supabase';
import type { Detour, Discoveries } from './harbor';

const games: readonly Detour[] = ['tray', 'radar', 'intruder', 'switch'];
export function isDiscovery(game: Detour, level: unknown): level is number {
  return games.includes(game) && (level === 1 || level === 2 || level === 3);
}

// A stamp records only the best level, never the reader's answers. There are at most
// twelve valid rows. Taking the maximum is stable under retries and offline replays.
export async function exchangeDetours(owner: string, local: Discoveries, signal: AbortSignal) {
  if (!owner || owner === 'guest' || owner === 'local' || signal.aborted)
    throw new Error('No account');
  const { data, error } = await supabase.auth.getSession();
  if (error || data.session?.user.id !== owner || signal.aborted)
    throw new Error('Session changed');
  const read = await supabase
    .from('detour_levels')
    .select('game,level')
    .eq('user_id', owner)
    .abortSignal(signal);
  if (read.error) throw read.error;
  if (!read.data || signal.aborted) throw new Error('Read interrupted');
  const best: Discoveries = {};
  for (const row of read.data) {
    const game: Detour = row.game;
    if (isDiscovery(game, row.level)) best[game] = Math.max(best[game] ?? 0, row.level);
  }
  const pending = [];
  for (const game of games) {
    const level = local[game];
    if (isDiscovery(game, level) && level > (best[game] ?? 0)) {
      pending.push({ user_id: owner, game, level });
      best[game] = level;
    }
  }
  if (pending.length) {
    const write = await supabase
      .from('detour_levels')
      .upsert(pending, { ignoreDuplicates: true, onConflict: 'user_id,game,level' })
      .abortSignal(signal);
    if (write.error) throw write.error;
    if (signal.aborted) throw new Error('Write interrupted');
  }
  return best;
}
