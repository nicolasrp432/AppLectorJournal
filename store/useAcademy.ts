import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Lesson } from '../constants/lessons';

type Entry = { favorite: boolean; second: number };
type State = {
  marks: Record<string, import('../lib/learningCloud').Marks>;
  readers: Record<string, Record<string, Entry>>;
  toggle: (owner: string, lesson: Lesson) => void;
  checkpoint: (owner: string, lesson: Lesson, second: number) => void;
};

const empty: Entry = { favorite: false, second: 0 };

export const useAcademyStorage = create(() => ({ ready: false, unavailable: false }));

export const useAcademy = create<State>()(
  persist(
    (set, get) => {
      function update(owner: string, lesson: Lesson, edit: (entry: Entry) => Entry) {
        const { readers, marks } = get();
        const shelf = readers[owner];
        const entry = shelf?.[lesson.src] ?? empty;
        const next = edit(entry);
        if (next.favorite === entry.favorite && next.second === entry.second) return;
        const before = marks[owner]?.[lesson.src] ?? { favorite: 0, second: 0 };
        const field = next.favorite !== entry.favorite ? 'favorite' : 'second';
        const clock = { ...before, [field]: Math.max(Date.now(), before[field] + 1) };
        set({
          marks: { ...marks, [owner]: { ...marks[owner], [lesson.src]: clock } },
          readers: { ...readers, [owner]: { ...shelf, [lesson.src]: next } },
        });
      }
      return {
        readers: {},
        marks: {},
        toggle: (owner, lesson) => update(owner, lesson, (e) => ({ ...e, favorite: !e.favorite })),
        checkpoint: (owner, lesson, second) => {
          if (!Number.isFinite(second) || second < 0) return;
          update(owner, lesson, (e) => ({
            ...e,
            second: Math.min(lesson.seconds, Math.floor(second)),
          }));
        },
      };
    },
    {
      name: 'lectorapp:academia:v1',
      storage: createJSONStorage(() => ({
        getItem: (key) => AsyncStorage.getItem(key),
        removeItem: (key) => AsyncStorage.removeItem(key),
        async setItem(key, value) {
          if (!useAcademyStorage.getState().ready) return;
          try {
            await AsyncStorage.setItem(key, value);
            useAcademyStorage.setState({ unavailable: false });
          } catch {
            useAcademyStorage.setState({ unavailable: true });
          }
        },
      })),
      onRehydrateStorage: () => (_state, error) =>
        useAcademyStorage.setState({ ready: true, unavailable: !!error }),
    },
  ),
);
