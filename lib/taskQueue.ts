import { InteractionManager } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { disconnected, localReader } from './offline';
import { supabase } from './supabase';

/**
 * Utilidades para mover trabajo pesado / no urgente fuera del hilo crítico de la UI.
 *
 * Tres piezas independientes:
 *   1. `runInBackground` / `runAfterInteractions` — diferir trabajo para que no
 *      compita con el primer render ni con animaciones de navegación.
 *   2. `dedupe` — compartir una sola promesa entre llamadas idénticas en vuelo
 *      (clave para no invocar dos veces la misma Edge Function de IA, que es lo
 *      más caro y lento de la app).
 *   3. Cola de mutaciones persistente — escrituras a Supabase que sobreviven a
 *      reinicios y se reintentan cuando vuelve la red (modo offline-first real).
 *
 * Todo es aditivo: no cambia el comportamiento de quien no lo use.
 */

// ─────────────────────────────────────────────────────────────
// 1. Diferir trabajo
// ─────────────────────────────────────────────────────────────

/**
 * Ejecuta `fn` después de que terminen las interacciones/animaciones en curso.
 * Fire-and-forget: nunca lanza hacia el llamador.
 */
export function runInBackground(fn: () => void | Promise<void>): void {
  InteractionManager.runAfterInteractions(() => {
    Promise.resolve()
      .then(fn)
      .catch((err) => console.warn('[taskQueue] tarea en segundo plano falló:', err));
  });
}

/** Versión que devuelve una promesa resoluble (para `await` opcional). */
export function runAfterInteractions<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    InteractionManager.runAfterInteractions(() => {
      fn().then(resolve, reject);
    });
  });
}

// ─────────────────────────────────────────────────────────────
// 2. Dedup de llamadas en vuelo
// ─────────────────────────────────────────────────────────────

const inFlight = new Map<string, Promise<any>>();

/**
 * Garantiza que sólo exista UNA ejecución de `fn` para una `key` dada a la vez.
 * Las llamadas concurrentes con la misma clave reciben la misma promesa.
 *
 * Útil para Edge Functions de IA: si dos efectos disparan el mismo análisis,
 * sólo se paga un viaje de red en lugar de N.
 */
export function dedupe<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = inFlight.get(key);
  if (existing) return existing as Promise<T>;
  const p = fn().finally(() => {
    inFlight.delete(key);
  });
  inFlight.set(key, p);
  return p;
}

// ─────────────────────────────────────────────────────────────
// 3. Cola de mutaciones persistente (offline-first)
// ─────────────────────────────────────────────────────────────

const QUEUE_KEY = 'lectorapp-mutation-queue';
const PREFIX = QUEUE_KEY + ':';

export type MutationType = 'insert' | 'update' | 'upsert' | 'delete';

export interface Mutation {
  id: string;
  table: string;
  type: MutationType;
  payload?: Record<string, any>;
  xpDelta?: number;
  // Flashcards inherit their owner through the deck (no user_id column).
  cardOwner?: string;
  // A single queued write preserves the parent before its cards across retries.
  readingBatch?: { deck: Record<string, unknown>; cards: Record<string, unknown>[] };
  /** Filtro de igualdad para update/delete: { columna: valor }. */
  match?: Record<string, any>;
  onConflict?: string;
  attempts: number;
  enqueuedAt: number;
}

let flushing: Promise<void> | null = null;
let revision = 0;
function ownerOf(m: Mutation): string | undefined {
  if(m.table==='flashcards')return m.cardOwner;
  return m.table === 'profiles' ? m.match?.id : (m.match?.user_id ?? m.payload?.user_id);
}

// Independent keys keep a flush from dropping changes written by a second
// tab or an exercise that finished during a request. Preserve old event ids.
async function loadQueue(owner?: string): Promise<Mutation[]> {
  const legacy = await AsyncStorage.getItem(QUEUE_KEY);
  if (legacy) {
    const books =
      JSON.parse((await AsyncStorage.getItem('lectorapp-library')) ?? '{}').state?.items ?? [];
    for (const m of JSON.parse(legacy) as Mutation[]) {
      if (!ownerOf(m) && m.table === 'library_items' && m.match) {
        const uid = books.find((b: { id: string }) => b.id === m.match?.id)?.user_id;
        if (uid) m.match.user_id = uid;
      }
      await AsyncStorage.setItem(PREFIX + m.id, JSON.stringify(m));
    }
    await AsyncStorage.removeItem(QUEUE_KEY);
  }
  const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(PREFIX));
  if (!keys.length) return [];
  const values = await AsyncStorage.multiGet(keys);
  return values
    .flatMap(([, raw]) => (raw ? [JSON.parse(raw) as Mutation] : []))
    .filter((m) => !owner || ownerOf(m) === owner)
    .sort((a, b) => a.enqueuedAt - b.enqueuedAt);
}

export async function mutationOwner() {
  const local = localReader();
  if (local || disconnected()) return local;
  return (await supabase.auth.getSession()).data.session?.user.id;
}

export async function enqueueMutation(
  m: Omit<Mutation, 'id' | 'attempts' | 'enqueuedAt'>,
): Promise<void> {
  const id = 'm_' + Date.now() + '_' + Math.random().toString(36).slice(2);
  await AsyncStorage.setItem(
    PREFIX + id,
    JSON.stringify({ ...m, id, attempts: 0, enqueuedAt: Date.now() }),
  );
  revision++;
  if (!disconnected()) runInBackground(flushMutations);
}

async function applyMutation(m: Mutation): Promise<{ ok: boolean; retry: boolean }> {
  try {
    if (m.table === 'flashcards' && m.readingBatch) {
      const { deck, cards } = m.readingBatch;
      if (!m.cardOwner || deck.user_id !== m.cardOwner || cards.some(c => c.deck_id !== deck.id))
        return { ok: false, retry: false };
      const options = { onConflict: 'id', ignoreDuplicates: true };
      const parent = await supabase.from('decks').upsert(deck, options);
      if (parent.error) return { ok: false, retry: true };
      if ((await supabase.auth.getSession()).data.session?.user.id !== m.cardOwner)
        return { ok: false, retry: true };
      const { error } = await supabase.from('flashcards').upsert(cards, options);
      return { ok: !error, retry: !!error };
    }
    if (m.table === 'profiles' && m.type === 'update' && m.xpDelta !== undefined) {
      const { error } = await supabase.rpc('credit_reader_activity', {
        p_reader: m.match?.id,
        p_event: m.id,
        p_delta: m.xpDelta,
      });
      return { ok: !error, retry: !!error };
    }
    const table = supabase.from(m.table);
    let query: any;
    switch (m.type) {
      case 'insert':
        query = table.insert(m.payload ?? {});
        break;
      case 'upsert':
        query = table.upsert(
          m.payload ?? {},
          m.onConflict ? { onConflict: m.onConflict } : undefined,
        );
        break;
      case 'update':
        query = table.update(m.payload ?? {});
        break;
      case 'delete':
        query = table.delete();
        break;
    }
    if (m.match) {
      for (const [col, val] of Object.entries(m.match)) {
        query = query.eq(col, val);
      }
    }
    const at = m.payload?.last_read_at;
    if (
      m.table === 'library_items' &&
      m.type === 'update' &&
      typeof at === 'string' &&
      Number.isFinite(Date.parse(at)) &&
      Object.keys(m.payload ?? {}).every((k) => k === 'progress' || k === 'last_read_at')
    ) {
      query = query.or('last_read_at.is.null,last_read_at.lte.' + new Date(at).toISOString());
    }
    const { error } = await query;
    if (error) {
      // Resiliencia: si falla porque una columna aún no existe en el remoto
      // (p.ej. `cover_url` sin la migración 008), reintenta la MISMA mutación
      // sin ese campo en vez de descartarla. Así los inserts/updates de la
      // biblioteca se sincronizan con o sin migración (la portada queda en
      // local hasta aplicarla). Evita el "mutación descartada" y perder libros.
      const msg = (error as any).message || '';
      if (/cover_url/i.test(msg) && m.payload && 'cover_url' in m.payload) {
        const { cover_url, ...rest } = m.payload;
        return applyMutation({ ...m, payload: rest });
      }
      // Errores de validación/permiso (4xx lógicos) no se resuelven reintentando.
      const status = (error as any).code;
      if (status === '23505' && m.table === 'sessions' && m.type === 'insert')
        return { ok: true, retry: false };
      const permanent = typeof status === 'string' && /^(22|23|42)/.test(status);
      return { ok: false, retry: !permanent };
    }
    return { ok: true, retry: false };
  } catch {
    // Probablemente red caída → reintentar luego.
    return { ok: false, retry: true };
  }
}

// Never expire pending progress on transient failures. The authenticated user,
// not the cached offline identity, is the only one allowed to send writes.
export function flushMutations(): Promise<void> {
  if (flushing) return flushing;
  if (disconnected()) return Promise.resolve();
  const started = revision;
  flushing = (async () => {
    const owner = (await supabase.auth.getSession()).data.session?.user.id;
    if (!owner) return;
    for (const m of await loadQueue(owner)) {
      if (disconnected() || (await supabase.auth.getSession()).data.session?.user.id !== owner)
        break;
      const { ok, retry } = await applyMutation(m);
      if (!ok && retry) break;
      if (!ok) console.warn('[taskQueue] Cambio rechazado por el servidor:', m.table, m.type);
      await AsyncStorage.removeItem(PREFIX + m.id);
    }
  })().finally(() => {
    flushing = null;
    if (started !== revision && !disconnected()) runInBackground(flushMutations);
  });
  return flushing;
}

export async function pendingMutationCount(owner?: string) {
  return (await loadQueue(owner)).length;
}
export async function pendingMutationTables(owner?: string) {
  return new Set((await loadQueue(owner)).map((m) => m.table));
}
