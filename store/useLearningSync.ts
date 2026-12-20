import { disconnected } from '../lib/offline';
import { useEffect, useMemo, useRef } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { canonical, exchangeLearning, snapshot } from '../lib/learningCloud';
import { syncFailure, type SyncStatus } from '../lib/missionCloud';
import { useAcademy, useAcademyStorage } from './useAcademy';
import { addAttempts, useReaderSettings, useReader } from './useReaderSettings';
import { useTrail } from './useTrail';
import { useTrainingStatus } from './useTrainingSync';

export const useLearningStatus = create<{ owner?: string; status: SyncStatus; syncedAt?: number }>(
  () => ({ status: 'off' }),
);
function current(id: string) {
  const a = useAcademy.getState();
  return snapshot(useReaderSettings.getState().readers[id], a.readers[id], a.marks[id]);
}
function install(id: string, data: ReturnType<typeof snapshot>) {
  const { values, at } = data.preferences;
  addAttempts(id, data.diagnostics);
  const { save, readers } = useReaderSettings.getState();
  const times = readers[id]?.practiceTimes ?? [];
  save(id, {
    ...values,
    marks: at,
    checks: data.checks,
    journal: data.journal,
    practiceTimes: [...new Set([...times, ...data.days])].sort((a, b) => a - b),
  });
  const a = useAcademy.getState();
  if (canonical(data.academy) !== canonical({ books: a.readers[id] ?? {}, at: a.marks[id] ?? {} }))
    useAcademy.setState({
      readers: { ...a.readers, [id]: data.academy.books },
      marks: { ...a.marks, [id]: data.academy.at },
    });
}
export function useLearningSync() {
  const owner = useTrail((s) => (s.ready ? s.owner : null));
  const reader = useReader();
  const failed = useReaderSettings((s) => s.failed);
  const { ready, unavailable } = useAcademyStorage();
  const books = useAcademy((s) => (owner ? s.readers[owner] : undefined));
  const marks = useAcademy((s) => (owner ? s.marks[owner] : undefined));
  const refresh = useTrainingStatus((s) => s.refresh);
  const id = owner && owner !== 'guest' && owner !== 'local' && reader.trainingSync ? owner : null;
  const local = useMemo(
    () => (id ? canonical(snapshot(reader, books, marks)) : ''),
    [id, reader, books, marks],
  );
  const installed = useRef<string>('');
  useEffect(() => {
    const report = useLearningStatus.setState;
    if (!id || failed || unavailable || !ready) {
      installed.current = '';
      report({
        owner: id ?? undefined,
        status: !id ? 'off' : failed || unavailable ? 'storage' : 'busy',
        syncedAt: undefined,
      });
      return;
    }
    const tag = (value: string) => id + ':' + refresh + ':' + value;
    if (installed.current === tag(local)) {
      installed.current = '';
      return;
    }
    installed.current = '';
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let controller: AbortController | undefined;
    let delay = 5000;
    const valid = () =>
      !stopped &&
      useTrail.getState().ready &&
      useTrail.getState().owner === id &&
      useReaderSettings.getState().readers[id]?.trainingSync &&
      !useReaderSettings.getState().failed &&
      !useAcademyStorage.getState().unavailable &&
      canonical(current(id)) === local;
    async function sync(user: string) {
      if (!valid()) return;
      if(disconnected()){report({owner:user,status:'pending'});return;}
      report({ owner: user, status: 'busy' });
      const request = (controller = new AbortController());
      const timeout = setTimeout(() => request.abort(), 30000);
      try {
        const combined = await exchangeLearning(user, current(user), request.signal);
        if (!valid()) return;
        if (request.signal.aborted) throw Error('Timeout');
        if (canonical(combined) !== local) {
          install(user, combined);
          installed.current = tag(canonical(current(user)));
        }
        report({ owner: user, status: 'ok', syncedAt: Date.now() });
      } catch (e) {
        if (!valid()) return;
        const status = syncFailure(e);
        report({ owner: user, status });
        if (status === 'pending') {
          timer = setTimeout(() => {
            if (AppState.currentState !== 'background') void sync(user);
          }, delay);
          delay = Math.min(60000, delay * 2);
        }
      } finally {
        clearTimeout(timeout);
      }
    }
    report({ owner: id, status: 'busy', syncedAt: undefined });
    timer = setTimeout(() => void sync(id), 650);
    return () => {
      stopped = true;
      clearTimeout(timer);
      controller?.abort();
    };
  }, [id, local, refresh, failed, ready, unavailable]);
}
