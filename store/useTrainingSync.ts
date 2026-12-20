import { disconnected } from '../lib/offline';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { create } from 'zustand';
import { syncFailure, type SyncStatus } from '../lib/missionCloud';
import { exchangeTraining } from '../lib/trainingCloud';
import { exchangeDetours } from '../lib/detourCloud';
import { useReaderSettings, addAttempts } from './useReaderSettings';
import { useTrail } from './useTrail';
import type { Attempt } from '../lib/training';
import type { Discoveries } from '../lib/harbor';

type Status = { status: SyncStatus; syncedAt?: number; owner?: string };
export const useTrainingStatus = create<Status & { refresh: number }>(() => ({
  status: 'off',
  refresh: 0,
}));
export const useDetourStatus = create<Status>(() => ({ status: 'off' }));
export function refreshTraining() {
  useTrainingStatus.setState((s) => ({ refresh: s.refresh + 1 }));
}

type Reader = ReturnType<typeof useReaderSettings.getState>['readers'][string];
type Channel<T> = {
  read: (reader: Reader) => T | undefined;
  exchange: (owner: string, local: T | undefined, signal: AbortSignal) => Promise<T>;
  apply: (owner: string, remote: T) => void;
  report: (value: Status) => void;
};

const training: Channel<Attempt[]> = {
  read: (r) => r.attempts,
  exchange: (owner, local, signal) => exchangeTraining(owner, local ?? [], signal),
  apply: addAttempts,
  report: useTrainingStatus.setState,
};
const detours: Channel<Discoveries> = {
  read: (r) => r.discoveries,
  exchange: (owner, local, signal) => exchangeDetours(owner, local ?? {}, signal),
  // Only install the merged best levels. Importing a stamp is not a new practice day.
  apply: (owner, best) => {
    const { save, readers } = useReaderSettings.getState();
    const local = readers[owner]?.discoveries ?? {};
    if (Object.entries(best).some(([key, level]) => level > (local[key as keyof Discoveries] ?? 0)))
      save(owner, { discoveries: best });
  },
  report: useDetourStatus.setState,
};

export function useTrainingSync() {
  const owner = useTrail((s) => (s.ready ? s.owner : null));
  const enabled = useReaderSettings(
    (s) =>
      !!owner &&
      owner !== 'guest' &&
      owner !== 'local' &&
      !!s.readers[owner]?.trainingSync &&
      !s.failed,
  );
  const refresh = useTrainingStatus((s) => s.refresh);
  useEffect(() => {
    if (!enabled) return;
    const subscription = AppState.addEventListener('change', (s) => {
      if (s === 'active') refreshTraining();
    });
    const online = () => {
      refreshTraining();
    };
    if (Platform.OS === 'web') window.addEventListener('online', online);
    return () => {
      subscription.remove();
      if (Platform.OS === 'web') window.removeEventListener('online', online);
    };
  }, [enabled]);
  // One consent, two independent queues. A missing table or a slow request
  // for optional challenges must never prevent an ordinary attempt from syncing.
  useChannel(enabled ? owner : null, refresh, training);
  useChannel(enabled ? owner : null, refresh, detours);
}

function useChannel<T>(owner: string | null, refresh: number, channel: Channel<T>) {
  const read = (readers: Record<string, Reader>) =>
    owner && readers[owner] ? channel.read(readers[owner]) : undefined;
  const local = useReaderSettings((s) => read(s.readers));
  const received = useRef<{ owner: string; local: T | undefined; refresh: number } | undefined>(
    undefined,
  );
  useEffect(() => {
    if (!owner) {
      received.current = undefined;
      channel.report({ status: 'off', owner: undefined, syncedAt: undefined });
      return;
    }
    const last = received.current;
    if (last && last.owner === owner && last.local === local && last.refresh === refresh) return;
    received.current = undefined;
    let cancelled = false;
    let controller: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let delay = 5000;
    const valid = () =>
      !cancelled &&
      useTrail.getState().owner === owner &&
      useTrail.getState().ready &&
      !useReaderSettings.getState().failed &&
      useReaderSettings.getState().readers[owner]?.trainingSync;
    const sync = async () => {
      if (!valid()) return;
      if(disconnected()){channel.report({owner,status:'pending'});return;}
      controller = new AbortController();
      const request = controller;
      const timeout = setTimeout(() => request.abort(), 30000);
      channel.report({ owner, status: 'busy' });
      try {
        const remote = await channel.exchange(owner, local, request.signal);
        if (!valid()) return;
        if (request.signal.aborted) throw new Error('Timeout');
        const reader = useReaderSettings.getState().readers[owner];
        if (channel.read(reader) !== local) return;
        channel.apply(owner, remote);
        received.current = {
          owner,
          local: channel.read(useReaderSettings.getState().readers[owner]),
          refresh,
        };
        channel.report({ owner, status: 'ok', syncedAt: Date.now() });
      } catch (error) {
        if (!valid()) return;
        const status = syncFailure(error);
        channel.report({ owner, status });
        if (status === 'pending') {
          timer = setTimeout(() => {
            if (AppState.currentState !== 'background') void sync();
          }, delay);
          delay = Math.min(60000, delay * 2);
        }
      } finally {
        clearTimeout(timeout);
      }
    };
    channel.report({ owner, status: 'busy', syncedAt: undefined });
    timer = setTimeout(sync, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller?.abort();
    };
  }, [owner, local, refresh, channel]);
}
