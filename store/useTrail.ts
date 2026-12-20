import { disconnected } from '../lib/offline';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { advance, freshTrail, type Action } from '../lib/trail';
import { QUESTS } from '../constants/quests';
import { exchange, syncFailure, type SyncStatus } from '../lib/missionCloud';
import type { SyncedTrail } from '../lib/missionSync';

interface State {
  owner: string | null;
  ready: boolean;
  error: boolean;
  trail: SyncedTrail;
  open: (owner: string) => Promise<void>;
  send: (action: Action) => void;
  syncEnabled: boolean;
  syncStatus: SyncStatus;
  syncedAt?: number;
  setSync: (enabled: boolean) => Promise<void>;
  sync: () => Promise<void>;
}

let writes: Promise<void> = Promise.resolve();
let version = 0;
let preference = 0;
const storageKey = (owner:string) => 'lectorapp:missions:v1:' + owner;
const consentKey = (owner:string) => 'lectorapp:missions:sync:v1:' + owner;
const account = (owner:string) => owner !== 'guest' && owner !== 'local';
let request: AbortController | undefined;
let retry: ReturnType<typeof setTimeout> | undefined;
const reconnected = () => { void useTrail.getState().sync(); };
let listener: ReturnType<typeof AppState.addEventListener> | undefined;

function cancel() {
  clearTimeout(retry);
  request?.abort();
  request = undefined;
  listener?.remove();
  listener = undefined;
  if(typeof window!=='undefined') window.removeEventListener?.('online',reconnected);
}

// Mantener la partida como cola local. Si se interrumpe una subida, el próximo
// intercambio detectará exactamente qué sesiones quedan por enviar.
export const useTrail = create<State>((set,get) => {
  function persist(owner:string, trail:SyncedTrail) {
    const generation = version;
    writes = writes.then(() => AsyncStorage.setItem(storageKey(owner), JSON.stringify(trail)))
      .catch(() => {
        if (generation === version) {
          cancel();
          set({error:true,syncStatus:'storage'});
        }
      });
  }
  function listen() {
    listener?.remove();
    if(typeof window!=='undefined') window.addEventListener?.('online',reconnected);
    listener = AppState.addEventListener('change',state=>{
      if (state === 'active') void get().sync();
    });
    void get().sync();
  }
  return {
    owner:null, ready:false, error:false, trail:freshTrail(),
    syncEnabled:false, syncStatus:'off',
    open: async owner => {
      if (get().owner === owner) return;
      const generation = ++version;
      cancel();
      set({owner, ready:false, trail:freshTrail(), error:false,
        syncEnabled:false,syncStatus:'off',syncedAt:undefined});
      try {
        await writes;
        const raw = await AsyncStorage.getItem(storageKey(owner));
        const enabled = account(owner) && (await AsyncStorage.getItem(consentKey(owner))) !== 'off';
        if (generation !== version) return;
        const trail: SyncedTrail = raw ? JSON.parse(raw) : freshTrail();
        if (!trail.records || typeof trail.records !== 'object') throw new Error('Invalid trail');
        if (trail.draft && !QUESTS.some(q=>q.id === trail.draft?.id)) delete trail.draft;
        set({trail, ready:true, syncEnabled:enabled});
        if (enabled) listen();
      } catch {
        if (generation === version) set({ready:true, error:true,syncStatus:'storage'});
      }
    },
    send: action => {
      const {owner,ready,trail,error,syncEnabled} = get();
      if (!ready || !owner) return;
      const next = advance(trail, action);
      if (next === trail) return;
      set({trail:next});
      if (error) return;
      persist(owner,next);
      if (syncEnabled && (action.type === 'finish' || action.type === 'discard')) void get().sync();
    },
    setSync: async enabled => {
      const {owner,ready,error} = get();
      if (!owner || !account(owner) || !ready || (error && enabled)) return;
      cancel();
      const revision = ++preference;
      const generation = version;
      set({syncEnabled:false,syncStatus:'busy',syncedAt:undefined});
      const operation = writes.then(()=>AsyncStorage.setItem(consentKey(owner),enabled?'on':'off'));
      writes = operation.catch(()=>{});
      try {
        await operation;
        if (generation !== version || revision !== preference) return;
        set({syncEnabled:enabled,syncStatus:'off'});
        if (enabled) listen();
      } catch {
        if (generation === version && revision === preference) set({syncStatus:'storage'});
      }
    },
    sync: async () => {
      const {owner,ready,trail,error,syncEnabled} = get();
      if (request || !syncEnabled || !owner || !ready || error || !account(owner)) return;
      clearTimeout(retry);
      if (trail.draft) {
        set({syncStatus:'paused'});
        return;
      }
      if(disconnected()){set({syncStatus:'pending'});return;}
      const current = request = new AbortController();
      const timeout = setTimeout(()=>current.abort(),30000);
      set({syncStatus:'busy'});
      try {
        const merged = await exchange(trail,owner,current.signal);
        if (request !== current) return;
        if (current.signal.aborted) throw new Error('Timeout');
        if (get().trail !== trail) {
          // Una misión empezó durante la descarga. No modificarla a mitad.
          request = undefined;
          void get().sync();
          return;
        }
        persist(owner,merged);
        set({trail:merged});
        await writes;
        if (request === current) {
          set({syncStatus:'ok',syncedAt:Date.now()});
          if (get().trail !== merged) {
            request = undefined;
            void get().sync();
          }
        }
      } catch (reason) {
        if (request !== current) return;
        const syncStatus = syncFailure(reason);
        set({syncStatus});
        if (syncStatus === 'pending') retry = setTimeout(()=>{
          if (AppState.currentState === 'active') void get().sync();
        },60000);
      } finally {
        clearTimeout(timeout);
        if (request === current) request = undefined;
      }
    },
  };
});
