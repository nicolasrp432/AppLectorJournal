import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useTrail } from './useTrail';

import { isDiscovery } from '../lib/detourCloud';
import type { Detour, Discoveries } from '../lib/harbor';
import { latestWorld } from '../lib/worlds';
import { mergeRoutine } from '../lib/routine';
import { initialSchulte } from '../lib/practice';
import { type Attempt, type Result, mergeAttempts, keyFor } from '../lib/training';

type Settings = {
  marks?: import('../lib/learningCloud').Clocks;
  coachHints?: boolean;
  routine?: import('../lib/routine').Routine;
  coach?: import('../lib/dailyCoach').CoachSettings;
  checks?: import('../lib/adaptive').Check[];
  journal?: import('../lib/serials').Journal;
  discoveries?: Discoveries;
  mapWorld?: import('../lib/worlds').ExtraWorld | 1;
  span?: number;
  legacyFirst?: Record<number, boolean>;
  attempts?: Attempt[];
  trainingSync?: boolean;
  // The reader said no to the reminder on this device.
  reminderSkipped?: boolean;

  name: string;
  bio: string;
  goal: number;
  reduce: boolean;
  spaced: boolean;
  size: number;
  practiceTimes?: number[];
  readingFirst?: Record<number, boolean>;
  pace?: number;
  schulte?: import('../lib/practice').SchulteHistory;
  levels?: Record<string, number>;
};
const defaults: Settings = { name: '', bio: '', goal: 3, reduce: false, spaced: false, size: 20 };
type DeviceSettings = {
  readers: Record<string, Settings>;
  save: (owner: string, patch: Partial<Settings>) => void;
  failed: boolean;
};
export const useReaderSettings = create<DeviceSettings>()(
  persist(
    (set) => ({
      readers: {},
      failed: false,
      save: (owner, patch) =>
        set((state) => {
          const previous = state.readers[owner];
          const marks = { ...previous?.marks };
          // Only local edits advance the field clocks. Downloads carry their own.
          if (!patch.marks)
            for (const key of ['coach', 'coachHints', 'levels', 'goal', 'pace', 'span'] as const) {
              if (patch[key] !== undefined && patch[key] !== previous?.[key])
                marks[key] = Math.max(Date.now(), (marks[key] ?? 0) + 1);
            }
          return {
            readers: {
              ...state.readers,
              [owner]: { ...defaults, ...state.readers[owner], marks, ...patch },
            },
          };
        }),
    }),
    {
      name: 'lectorapp:reading-settings:v1',
      partialize: (state) => ({ readers: state.readers }),
      storage: createJSONStorage(() => ({
        getItem: (key) => AsyncStorage.getItem(key),
        setItem: (key, value): Promise<void> =>
          AsyncStorage.setItem(key, value).catch(() => {
            if (!useReaderSettings.getState().failed) useReaderSettings.setState({ failed: true });
          }),
        removeItem: (key) => AsyncStorage.removeItem(key),
      })),
    },
  ),
);

// Never overwrite an explicit pause, even if storage finishes loading after auth.
export function startReaderSync(owner: string) {
  const start = () => {
    const { readers, save, failed } = useReaderSettings.getState();
    if (owner && owner !== 'guest' && owner !== 'local' && !failed &&
        useTrail.getState().owner === owner && readers[owner]?.trainingSync === undefined)
      save(owner, { trainingSync: true });
  };
  if (useReaderSettings.persist.hasHydrated()) start();
  else {
    const stop = useReaderSettings.persist.onFinishHydration(() => {
      stop();
      start();
    });
  }
}

// The home screen must not offer a first session before the saved ones are read.
// Broken storage never reports back, so it only waits for a moment.
export function useSettingsLoaded() {
  const [loaded, set] = useState(() => useReaderSettings.persist.hasHydrated());
  useEffect(() => {
    if (loaded) return;
    const done = () => set(true);
    const stop = useReaderSettings.persist.onFinishHydration(done);
    if (useReaderSettings.persist.hasHydrated()) done();
    const timer = setTimeout(done, 2000);
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [loaded]);
  return loaded;
}

export function useReader() {
  const owner = useTrail((s) => s.owner) ?? 'guest';
  return useReaderSettings((s) => s.readers[owner] ?? defaults);
}

export function addAttempts(owner: string, incoming: Attempt[]) {
  if (useTrail.getState().owner !== owner) return;
  const { readers, save } = useReaderSettings.getState();
  const local = readers[owner] ?? defaults;
  const old = local.attempts ?? [];
  const attempts = mergeAttempts(old, incoming);
  if (attempts.length === old.length) return;
  const known = new Set(old.map((a) => a.at));
  const history = local.schulte ?? initialSchulte;
  const best = { ...history.best };
  let rounds = history.rounds;
  const readingFirst = { ...local.readingFirst };
  // Retain results from earlier versions, which didn't store individual attempts.
  const legacy = local.legacyFirst ?? local.readingFirst ?? {};
  for (const a of [...attempts].reverse()) {
    if (a.kind === 'rhythm' && legacy[a.index] === undefined) readingFirst[a.index] = a.right;
    if (a.kind === 'schulte' && !known.has(a.at)) {
      rounds++;
      const key = keyFor(a.size, a.direction);
      if (!a.errors) best[key] = Math.min(best[key] ?? Infinity, a.seconds);
    }
  }
  save(owner, {
    ...(local.mapWorld === undefined && !old.length ? { mapWorld: latestWorld(attempts) } : {}),
    attempts,
    readingFirst,
    legacyFirst: legacy,
    schulte: rounds ? { ...history, best, rounds } : undefined,
    practiceTimes: [
      ...new Set([...(local.practiceTimes ?? []), ...attempts.map((a) => a.at)]),
    ].sort((a, b) => a - b),
  });
}

export function usePracticeLog() {
  const owner = useTrail((s) => s.owner);
  return (result: Result) => {
    if (!owner) return;
    const at = Date.now();
    const dates = useReaderSettings.getState().readers[owner]?.practiceTimes ?? [];
    if (dates.length && Math.abs(at - dates[dates.length - 1]) < 350) return;
    addAttempts(owner, [{ ...result, at }]);
  };
}

// Keep detour levels separate from training_events. A replay counts towards
// local activity even if the personal best does not change.
export function recordDiscovery(owner: string, game: Detour, level: number, now = Date.now()) {
  if (!owner || owner !== useTrail.getState().owner || !isDiscovery(game, level)) return;
  const { readers, save } = useReaderSettings.getState();
  const local = readers[owner] ?? defaults;
  const previous = local.discoveries ?? {};
  save(owner, {
    discoveries: level > (previous[game] ?? 0) ? { ...previous, [game]: level } : previous,
    practiceTimes: [...new Set([...(local.practiceTimes ?? []), now])].sort((a, b) => a - b),
  });
}

// Sessions done before signing in belong to the device. They move to an account
// only when its reader asks for it, and they leave nothing behind for the next one.
export function adoptGuestRoutine(owner: string) {
  if (!owner || owner === 'guest' || owner !== useTrail.getState().owner) return;
  const { readers, save } = useReaderSettings.getState();
  const guest = readers.guest?.routine;
  if (!guest?.log.length) return;
  save(owner, {
    routine: mergeRoutine(readers[owner]?.routine, guest),
    practiceTimes: [
      ...new Set([...(readers[owner]?.practiceTimes ?? []), ...guest.log.map((e) => e.at)]),
    ].sort((a, b) => a - b),
  });
  save('guest', { routine: undefined });
}

// The daily routine keeps its own log. Its sessions also count as active days.
export function recordRoutine(owner: string, entry: import('../lib/routine').Entry) {
  if (!owner || owner !== useTrail.getState().owner) return;
  const { readers, save } = useReaderSettings.getState();
  const local = readers[owner] ?? defaults;
  const routine = local.routine ?? { log: [] };
  save(owner, {
    routine: { ...routine, log: [...routine.log, entry] },
    practiceTimes: [...new Set([...(local.practiceTimes ?? []), entry.at])].sort((a, b) => a - b),
  });
}
