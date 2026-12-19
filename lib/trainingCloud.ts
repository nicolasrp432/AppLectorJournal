import { supabase } from './supabase';
import { type Attempt, type Result } from './training';

// training_events validates the fields for each variant and rejects extra keys.
export async function exchangeTraining(owner: string, local: Attempt[], signal: AbortSignal) {
  if (!owner || owner === 'guest' || owner === 'local' || signal.aborted)
    throw new Error('No account');
  const { data, error } = await supabase.auth.getSession();
  if (error || data.session?.user.id !== owner || signal.aborted)
    throw new Error('Session changed');
  const remote: Attempt[] = [];
  let last = 0;
  while (!signal.aborted) {
    const res = await supabase
      .from('training_events')
      .select('finished_ms,payload')
      .eq('user_id', owner)
      .gt('finished_ms', last)
      .order('finished_ms')
      .limit(300)
      .abortSignal(signal);
    if (res.error) throw res.error;
    if (!res.data) throw new Error('No data');
    if (!res.data.length) break;
    for (const row of res.data) {
      if (!Number.isSafeInteger(row.finished_ms) || row.finished_ms <= last)
        throw new Error('Invalid timestamp');
      last = row.finished_ms;
      remote.push({ ...(row.payload as Result), at: last });
    }
  }
  const known = new Set(remote.map((a) => a.at));
  const pending = local
    // The deployed schema accepts only the original two diagnostic indices.
    // Extended diagnostics travel via learning_state, invisible to older clients.
    .filter((a) => !known.has(a.at) && (a.kind !== 'baseline' || a.index === 0 || a.index === 1))
    .map(({ at, ...payload }) => ({ user_id: owner, finished_ms: at, payload }));
  for (let i = 0; i < pending.length; i += 100) {
    if (signal.aborted) throw new Error('Cancelled');
    const res = await supabase
      .from('training_events')
      .upsert(pending.slice(i, i + 100), {
        ignoreDuplicates: true,
        onConflict: 'user_id,finished_ms',
      })
      .abortSignal(signal);
    if (res.error) throw res.error;
  }
  if (signal.aborted) throw new Error('Cancelled');
  return remote;
}
