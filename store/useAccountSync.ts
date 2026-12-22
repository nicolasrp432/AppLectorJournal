import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import {
  dedupe,
  flushMutations,
  pendingMutationCount,
  pendingMutationTables,
} from '../lib/taskQueue';
import { useLibraryStore } from './useLibraryStore';
import { usePrefsStore } from './usePrefsStore';
import { useProfileStore } from './useProfileStore';
import { useRewardsStore } from './useRewardsStore';

// Account data refreshes independently of the per-device learning settings.
type Account = {
  owner: string | null;
  status: 'off' | 'busy' | 'ok' | 'pending';
  syncedAt?: number;
};

export const useAccountStatus = create<Account>(() => ({ owner: null, status: 'off' }));
let generation = 0;

export function bindAccount(id: string) {
  const owner = id === 'guest' || id === 'local' ? null : id;
  if (owner !== useAccountStatus.getState().owner) {
    generation++;
    useAccountStatus.setState({ owner, status: 'off', syncedAt: undefined });
  }
  useRewardsStore.getState().setOwner(owner);
  // Persisted classic stores predate the per-reader keys. Clear foreign data
  // synchronously before exposing the new owner, even when switching offline.
  const key = owner ?? 'local';
  const profile = useProfileStore.getState();
  const prefs = usePrefsStore.getState();
  const library = useLibraryStore.getState();
  if (profile.profile?.id !== key && profile.profile?.id !== 'local') profile.reset();
  if (prefs.prefs.user_id !== key && prefs.prefs.user_id !== 'local') prefs.reset();
  if (library.items.some((i) => i.user_id !== key && i.user_id !== 'local')) library.reset();
}

export async function refreshAccount(owner: string) {
  const version = generation;
  const active = () => version === generation && useAccountStatus.getState().owner === owner;
  if (!active()) return;
  return dedupe('account:' + version, async () => {
    useAccountStatus.setState({ status: 'busy' });
    let ok = false;
    try {
      if (Platform.OS === 'web' && window.navigator.onLine === false) return;
      if ((await supabase.auth.getSession()).data.session?.user.id !== owner || !active()) return;
      await flushMutations();
      // Keep optimistic edits when the server could not accept them yet.
      const pending = await pendingMutationTables(owner);
      if (!active()) return;
      const results = await Promise.allSettled([
        !pending.has('profiles') && useProfileStore.getState().fetchProfile(active),
        !pending.has('user_prefs') && usePrefsStore.getState().fetchPrefs(owner, active),
        !pending.has('library_items') && useLibraryStore.getState().fetchAll(owner, active),
        useRewardsStore.getState().fetchOwned(owner),
      ]);
      // Profile rows contain provider payments only. Resolve book and trial
      // rights after refreshing that row so sync cannot erase an active bonus.
      if (active() && useProfileStore.getState().profile?.id === owner)
        await useProfileStore.getState().refreshEntitlement();
      ok = pending.size === 0 && results.every((r) => r.status === 'fulfilled' && r.value);
    } catch {
      // Keep the last known data until the next focus, reconnect or manual retry.
    } finally {
      if (active())
        useAccountStatus.setState(
          ok ? { status: 'ok', syncedAt: Date.now() } : { status: 'pending' },
        );
    }
  });
}

// An open shop can become stale while another device spends XP. Refresh only
// shop data: don't download books or replace a plan resolved from a book/trial.
export async function refreshShop(owner: string) {
  const version = generation;
  const active = () =>
    generation === version &&
    useAccountStatus.getState().owner === owner &&
    useRewardsStore.getState().owner === owner;
  if (!active() || (Platform.OS === 'web' && !navigator.onLine)) return;
  return dedupe('shop:' + version, async () => {
    if (useAccountStatus.getState().status === 'busy') return refreshAccount(owner);
    if ((await supabase.auth.getSession()).data.session?.user.id !== owner || !active()) return;
    const profile = useProfileStore.getState().profile;
    const pending = await pendingMutationTables(owner);
    if (!active() || profile?.id !== owner) return;
    const wallet = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id,xp,route_xp,level,avatar,avatar_url')
        .eq('id', owner)
        .single();
      if (
        error ||
        data?.id !== owner ||
        !active() ||
        useProfileStore.getState().profile !== profile
      )
        return;
      useProfileStore.getState().setProfileLocal({ ...profile, ...data });
    };
    await Promise.allSettled([
      !pending.has('profiles') && wallet(),
      !pending.has('user_prefs') && usePrefsStore.getState().fetchPrefs(owner, active),
      useRewardsStore.getState().fetchOwned(owner),
    ]);
  });
}

export function useAccountSync() {
  useEffect(() => {
    function refresh() {
      const { owner } = useAccountStatus.getState();
      if (owner) void refreshAccount(owner);
    }
    const retry = setInterval(async () => {
      const { owner, status } = useAccountStatus.getState();
      if (
        !owner ||
        status === 'busy' ||
        AppState.currentState === 'background' ||
        (Platform.OS === 'web' && !navigator.onLine)
      )
        return;
      if (status === 'pending' || (await pendingMutationCount(owner))) refresh();
    }, 30000);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    if (Platform.OS === 'web') {
      window.addEventListener('focus', refresh);
      window.addEventListener('online', refresh);
    }
    return () => {
      clearInterval(retry);
      listener.remove();
      if (Platform.OS === 'web') {
        window.removeEventListener('focus', refresh);
        window.removeEventListener('online', refresh);
      }
    };
  }, []);
}
