import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { create } from 'zustand';
import { syncFailure, type SyncStatus } from '../lib/missionCloud';
import { exchangeTraining } from '../lib/trainingCloud';
import { useReaderSettings, addAttempts } from './useReaderSettings';
import { useTrail } from './useTrail';
import type { Attempt } from '../lib/training';

type TrainingStatus = {
  status: SyncStatus;
  refresh: number;
  owner?: string;
  syncedAt?: number;
};
export const useTrainingStatus = create<TrainingStatus>(() => ({ status: 'off', refresh: 0 }));
export function refreshTraining() {
  useTrainingStatus.setState((s) => ({ refresh: s.refresh + 1 }));
}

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
  const attempts = useReaderSettings((s) => (owner ? s.readers[owner]?.attempts : undefined));
  const refresh = useTrainingStatus((s) => s.refresh);
  // A downloaded merge changes the store too. Only a new local change should trigger a push.
  const received = useRef<{ owner: string; attempts: Attempt[]; refresh: number } | undefined>(
    undefined,
  );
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
  useEffect(() => {
    if (!owner || !enabled) {
      received.current = undefined;
      useTrainingStatus.setState({ status: 'off', owner: undefined, syncedAt: undefined });
      return;
    }
    const last = received.current;
    if (last && last.owner === owner && last.attempts === attempts && last.refresh === refresh)
      return;
    received.current = undefined;
    let cancelled = false;
    let controller: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let delay = 5000;
    const valid = () =>
      !cancelled &&
      useTrail.getState().owner === owner &&
      !useReaderSettings.getState().failed &&
      useReaderSettings.getState().readers[owner]?.trainingSync;
    const sync = async () => {
      if (!valid()) return;
      controller = new AbortController();
      const request = controller;
      const timeout = setTimeout(() => request.abort(), 30000);
      useTrainingStatus.setState({ owner, status: 'busy' });
      try {
        const remote = await exchangeTraining(owner, attempts ?? [], request.signal);
        if (!valid()) return;
        if (request.signal.aborted) throw new Error('Timeout');
        if (useReaderSettings.getState().readers[owner]?.attempts !== attempts) return;
        addAttempts(owner, remote);
        const merged = useReaderSettings.getState().readers[owner]?.attempts;
        if (merged) received.current = { owner, attempts: merged, refresh };
        useTrainingStatus.setState({ owner, status: 'ok', syncedAt: Date.now() });
      } catch (error) {
        if (!valid()) return;
        const status = syncFailure(error);
        useTrainingStatus.setState({ owner, status });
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
    useTrainingStatus.setState({ owner, status: 'busy', syncedAt: undefined });
    timer = setTimeout(sync, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller?.abort();
    };
  }, [owner, enabled, attempts, refresh]);
}
