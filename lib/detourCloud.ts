import { supabase } from './supabase';
import { isLevel } from './levels';
import type { Detour, Discoveries } from './harbor';

const games: readonly Detour[] = ['tray', 'radar', 'intruder', 'switch'];
export function isDiscovery(game: Detour, level: unknown): level is number {
  return games.includes(game) && isLevel(level);
}

// The table first accepted three levels. Until it knows about six, keep the reader's best on
// this device and upload the highest mark the table can hold.
const formerMax = 3;

// A stamp records only the best level, never the reader's answers. There is at most one row
// per game and level. Taking the maximum is stable under retries and offline replays.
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
  const pending: { user_id: string; game: Detour; level: number }[] = [];
  const held = { ...best };
  for (const game of games) {
    const level = local[game];
    if (isDiscovery(game, level) && level > (best[game] ?? 0)) {
      pending.push({ user_id: owner, game, level });
      best[game] = level;
    }
  }
  if (pending.length) {
    const upload = (rows: typeof pending) =>
      supabase
        .from('detour_levels')
        .upsert(rows, { ignoreDuplicates: true, onConflict: 'user_id,game,level' })
        .abortSignal(signal);
    let { error: failure } = await upload(pending);
    if (failure?.code === '23514' && pending.some((p) => p.level > formerMax)) {
      const capped = pending
        .map((p) => ({ ...p, level: Math.min(formerMax, p.level) }))
        .filter((p) => p.level > (held[p.game] ?? 0));
      failure = capped.length && !signal.aborted ? (await upload(capped)).error : null;
    }
    if (failure) throw failure;
    if (signal.aborted) throw new Error('Write interrupted');
  }
  return best;
}
