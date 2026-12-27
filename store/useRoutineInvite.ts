import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useReader } from './useReaderSettings';

// The routine is a trial. Only devices that opened /hoy, and accounts that
// already started it, get it as their home screen. Everyone else sees the map.
type Invite = { invited: boolean; ready: boolean; join: () => void };
export const useRoutineInvite = create<Invite>()(
  persist((set) => ({ invited: false, ready: false, join: () => set({ invited: true }) }), {
    name: 'lectorapp:routine-invite:v1',
    storage: createJSONStorage(() => AsyncStorage),
    partialize: (s) => ({ invited: s.invited }),
    // An unreadable flag must not block the home screen.
    onRehydrateStorage: () => () => {
      setTimeout(() => useRoutineInvite.setState({ ready: true }), 0);
    },
  }),
);

export function useRoutineMember() {
  const invited = useRoutineInvite((s) => s.invited);
  const started = !!useReader().routine;
  return invited || started;
}
