import { supabase } from './supabase';
import { mergeEvents, pendingEvents, type MissionEvent, type SyncedTrail } from './missionSync';

export type SyncStatus = 'off'|'busy'|'paused'|'ok'|'pending'|'unavailable'|'storage';

export function syncFailure(error: unknown): SyncStatus {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : null;
  return code === '42P01' || code === 'PGRST205' || code === '42501' ? 'unavailable' : 'pending';
}

export async function exchange(trail: SyncedTrail, owner: string, signal: AbortSignal) {
  const {data,error} = await supabase.auth.getSession();
  if (signal.aborted || error || !owner || owner === 'guest' || owner === 'local' ||
      data.session?.user.id !== owner) throw new Error('Session changed');

  const read = async () => {
    const events: MissionEvent[] = [];
    let last = 0;
    while (!signal.aborted) {
      const result = await supabase.from('mission_events').select(
        'id,user_id,quest,slot,finished_ms,idea_mask,skipped,applied'
      ).eq('user_id',owner).gt('id',last).order('id').limit(300).abortSignal(signal);
      if (result.error) throw result.error;
      if (!result.data) throw new Error('No data');
      if (!result.data.length) return events;
      const rows = result.data as (MissionEvent & {id:number})[];
      const next = rows[rows.length-1].id;
      if (!Number.isSafeInteger(next) || next <= last) throw new Error('Invalid page');
      last = next;
      events.push(...rows);
    }
    throw new Error('Cancelled');
  };
  let remote = await read();
  const pending = pendingEvents(trail,owner,remote);
  for (let i=0; i<pending.length; i+=200) {
    if (signal.aborted) throw new Error('Cancelled');
    const result = await supabase.from('mission_events').upsert(pending.slice(i,i+200),{
      onConflict:'user_id,quest,slot,finished_ms',ignoreDuplicates:true,
    }).abortSignal(signal);
    if (result.error) throw result.error;
  }
  if (pending.length) remote = await read();
  return mergeEvents(trail,owner,remote);
}
