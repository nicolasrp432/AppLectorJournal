import { QUESTS } from '../constants/quests';
import { dueAt, solved, type Entry, type Recall, type Trail } from './trail';

// Slot 0 = primer intento, 1 y 2 = repasos, 3 = práctica libre.
// La lista de campos permitidos evita enviar textos y futuros campos del borrador.
export type MissionEvent = {
  user_id: string;
  quest: string;
  slot: number;
  finished_ms: number;
  idea_mask: number;
  skipped: boolean;
  applied: boolean | null;
};

export type SyncedTrail = Trail & {
  localCopies?: { id: string; at: number; answer: string }[];
};

const mask = (r: Recall) => r.skipped ? 0 : r.checks.reduce((value,i) => value | (1 << i),0);
const key = (event:MissionEvent) => [event.quest,event.slot,event.finished_ms].join('/');

export function exportEvents(trail: Trail, owner: string) {
  const events: MissionEvent[] = [];
  if (!owner || owner === 'guest' || owner === 'local') return events;
  for (const q of QUESTS) {
    const entry = trail.records[q.id];
    if (!entry) continue;
    [entry,...entry.reviews].forEach((r,slot) => {
      events.push({
        user_id:owner, quest:q.id, slot, finished_ms:r.at, idea_mask:mask(r),
        skipped:r.skipped, applied:slot === 0 ? solved(q,entry) : null,
      });
    });
  }
  for (const at of new Set(trail.practices)) {
    events.push({user_id:owner,quest:'free',slot:3,finished_ms:at,idea_mask:0,skipped:false,applied:null});
  }
  return events;
}

export function pendingEvents(trail: Trail, owner: string, remote: MissionEvent[]) {
  const saved = new Set<string>();
  const completed = new Set<number>();
  for (const e of remote) {
    if (e.user_id !== owner) throw new Error('Unexpected account');
    saved.add(key(e));
    completed.add(e.finished_ms);
  }
  // Un intento duplicado cuenta como práctica local en cada cliente. La fila
  // original ya lo representa en la nube y nunca se vuelve a publicar como libre.
  return exportEvents(trail,owner).filter(e =>
    e.slot === 3 ? !completed.has(e.finished_ms) : !saved.has(key(e)));
}

// Fusionar solo tras leer de nuevo las filas confirmadas. Nunca reemplazar una
// sesión por un registro incompleto ni valorar un segundo intento como primero.
export function mergeEvents(trail: SyncedTrail, owner: string, remote: MissionEvent[]): SyncedTrail {
  if (pendingEvents(trail,owner,remote).length) throw new Error('Incomplete sync');
  const records = {...trail.records};
  const practices = new Set(trail.practices);
  const copies = [...(trail.localCopies ?? [])];
  const events = [...remote].sort((a,b) => a.finished_ms-b.finished_ms);
  for (const e of events) if (e.slot === 3) practices.add(e.finished_ms);

  for (const q of QUESTS) {
    const group = events.filter(e => e.quest === q.id);
    const first = group.find(e => e.slot === 0);
    if (!first) continue;
    const local = trail.records[q.id];
    const decode = (e: MissionEvent, previous?: Recall): Recall => ({
      at:e.finished_ms,
      answer: previous?.at === e.finished_ms ? previous.answer : '',
      checks:q.ideas.map((_,i)=>i).filter(i=>Boolean(e.idea_mask & (1 << i))),
      skipped:e.skipped,
    });
    const same = local?.at === first.finished_ms;
    const entry: Entry = {
      ...(same ? local : {started:first.finished_ms}),
      ...decode(first,local),
      applied:first.applied === true,
      reviews:[],
    };
    // Dos dispositivos sin conexión pueden haber completado el mismo repaso.
    // Mantener su ordinal y el primer intento válido para cada ventana.
    for (const slot of [1,2]) {
      const due = dueAt(entry);
      const event = group.find(e => e.slot === slot && e.finished_ms >= due);
      if (!event) break;
      entry.reviews.push(decode(event,local?.reviews[slot-1]));
    }
    const canonical = new Set([entry.at,...entry.reviews.map(r=>r.at)]);
    for (const event of group) {
      if (!canonical.has(event.finished_ms)) practices.add(event.finished_ms);
    }
    for (const at of canonical) practices.delete(at);
    if (local) {
      for (const r of [local,...local.reviews]) {
        if (r.answer && !canonical.has(r.at) && !copies.some(c=>c.id === q.id && c.at === r.at)) {
          copies.push({id:q.id,at:r.at,answer:r.answer});
        }
      }
    }
    records[q.id] = entry;
  }
  return {...trail,records,practices:[...practices].sort((a,b)=>a-b),localCopies:copies};
}
