import { disconnected } from '../lib/offline';
import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { flushMutations, pendingMutationTables } from '../lib/taskQueue';
import { useAccountStatus } from './useAccountSync';
import { useLearningStatus } from './useLearningSync';
import { useProfileStore } from './useProfileStore';
import { useTrail } from './useTrail';
import { useTrainingStatus } from './useTrainingSync';

export async function settleXP(owner: string) {
  const active = () =>
    owner === useTrail.getState().owner &&
    owner === useProfileStore.getState().profile?.id &&
    owner !== 'guest' &&
    owner !== 'local';
  if(disconnected())return false;
  if (!active()) return false;
  await flushMutations();
  if ((await pendingMutationTables(owner)).has('profiles') || !active()) return false;
  const before = useProfileStore.getState().profile!;
  const { data, error } = await supabase.rpc('sync_reader_xp', { p_reader: owner }).single();
  const result = data as Pick<typeof before, 'xp' | 'level' | 'route_xp'> | null;
  const latest = useProfileStore.getState().profile;
  if (
    error ||
    !result ||
    !latest ||
    !active() ||
    latest.xp !== before.xp ||
    latest.route_xp !== before.route_xp ||
    !Number.isInteger(result.xp) ||
    !Number.isInteger(result.route_xp)
  )
    return false;
  if (
    result.xp !== latest.xp ||
    result.route_xp !== latest.route_xp ||
    result.level !== latest.level
  )
    useProfileStore.getState().setProfileLocal({ ...latest, ...result });
  return true;
}

export function useReaderXP() {
  const owner = useTrail((s) => (s.ready ? s.owner : null));
  const valley = useTrail((s) => s.syncedAt);
  const training = useTrainingStatus((s) => s.syncedAt);
  const lessons = useLearningStatus((s) => s.syncedAt);
  const account = useAccountStatus((s) => s.status);
  const id = useProfileStore((s) => s.profile?.id);
  useEffect(() => {
    if (!owner || owner !== id || owner === 'local' || owner === 'guest' || account === 'busy')
      return;
    // Merge the parallel channel completions. Never send a client-supplied XP amount.
    const timer = setTimeout(() => {
      void settleXP(owner).catch(() => false);
    }, 200);
    return () => clearTimeout(timer);
  }, [owner, id, account, valley, training, lessons]);
}
