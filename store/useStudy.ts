import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// What a reader does around a lesson. It stays on this device: the synced record only
// carries favourites and the playback position.
type Entry = { done?: number; passed?: boolean; note?: string };
type State = {
  voice: boolean;
  captions: boolean;
  speed: number;
  readers: Record<string, Record<string, Entry>>;
  set: (value: Partial<Pick<State, 'voice' | 'captions' | 'speed'>>) => void;
  mark: (owner: string, slug: string, entry: Entry) => void;
};
export const NOTE_LIMIT = 2000;

export const useStudy = create<State>()(
  persist(
    (set) => ({
      voice: false,
      captions: true,
      speed: 1,
      readers: {},
      set: (value) => set(value),
      mark: (owner, slug, entry) =>
        set(({ readers }) => {
          const shelf = readers[owner];
          const next = { ...shelf?.[slug], ...entry };
          if (next.note !== undefined) next.note = next.note.slice(0, NOTE_LIMIT);
          return { readers: { ...readers, [owner]: { ...shelf, [slug]: next } } };
        }),
    }),
    { name: 'lectorapp:estudio:v1', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
