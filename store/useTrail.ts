import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { advance, freshTrail, type Trail, type Action } from '../lib/trail';
import { QUESTS } from '../constants/quests';

interface State {
  owner: string | null;
  ready: boolean;
  error: boolean;
  trail: Trail;
  open: (owner: string) => Promise<void>;
  send: (action: Action) => void;
}

let writes: Promise<void> = Promise.resolve();
let version = 0;
const storageKey = (owner:string) => 'lectorapp:missions:v1:' + owner;

// Borradores y respuestas privadas quedan en este dispositivo. Las escrituras
// se serializan para que una pulsación anterior no deshaga el cierre de sesión.
export const useTrail = create<State>((set,get) => ({
  owner:null, ready:false, error:false, trail:freshTrail(),
  open: async owner => {
    if (get().owner === owner) return;
    const generation = ++version;
    set({owner, ready:false, trail:freshTrail(), error:false});
    try {
      await writes;
      const raw = await AsyncStorage.getItem(storageKey(owner));
      if (generation !== version) return;
      const trail: Trail = raw ? JSON.parse(raw) : freshTrail();
      if (!trail.records || typeof trail.records !== 'object') throw new Error('Invalid trail');
      if (trail.draft && !QUESTS.some(q=>q.id === trail.draft?.id)) delete trail.draft;
      set({trail, ready:true});
    } catch {
      if (generation === version) set({ready:true, error:true});
    }
  },
  send: action => {
    const {owner,ready,trail,error} = get();
    if (!ready || !owner) return;
    const next = advance(trail, action);
    if (next === trail) return;
    set({trail:next});
    if (error) return;
    const generation = version;
    writes = writes.then(() => AsyncStorage.setItem(storageKey(owner), JSON.stringify(next)))
      .catch(() => { if (generation === version) set({error:true}); });
  },
}));
