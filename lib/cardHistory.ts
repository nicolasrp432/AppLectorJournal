import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Grade, Memory } from './cardScheduler';

export type CheckResult = 'applied' | 'missed' | 'explained' | 'uncertain';

export type ReviewEvent = {
  check?: CheckResult;
  id: string;
  cardId: string;
  deckId: string;
  at: number;
  grade: Grade;
  usedHint: boolean;
  before: Memory;
  after: Memory;
};

// One atomic value per reader/card. A positional v1 format reduces storage on
// web and excludes the question, answer, book excerpt and any other UI fields.
type Snapshot = [
  state: Memory['state'],
  stability: number,
  difficulty: number,
  reps: number,
  lapses: number,
  lastReview: number | null,
  scheduledDays: number,
  learningSteps: number,
  due: number,
];
type Entry = [string, string, number, Grade, boolean, Snapshot, Snapshot, CheckResult?];

function identifier(value: string) {
  if (typeof value !== 'string' || !value.trim()) throw Error('Invalid review identifier');
  return value;
}

function key(owner: string, cardId: string) {
  return (
    'lectorapp:fsrs-history:v1:' +
    encodeURIComponent(identifier(owner)) +
    ':' +
    encodeURIComponent(identifier(cardId))
  );
}

function pack(memory: Memory): Snapshot {
  return [
    memory.state,
    memory.stability,
    memory.difficulty,
    memory.reps,
    memory.lapses,
    memory.lastReview ?? null,
    memory.scheduledDays,
    memory.learningSteps,
    memory.due,
  ];
}

function unpack(row: Snapshot): Memory {
  if (
    !Array.isArray(row) ||
    row.length !== 9 ||
    !row.every((value, i) => Number.isFinite(value) || (i === 5 && value === null)) ||
    ![0, 1, 2, 3].includes(row[0])
  )
    throw Error('Invalid review memory');
  const [
    state,
    stability,
    difficulty,
    reps,
    lapses,
    lastReview,
    scheduledDays,
    learningSteps,
    due,
  ] = row;
  return {
    state,
    stability,
    difficulty,
    reps,
    lapses,
    ...(lastReview === null ? {} : { lastReview }),
    scheduledDays,
    learningSteps,
    due,
  };
}

function decode(cardId: string, row: Entry): ReviewEvent {
  if (!Array.isArray(row) || (row.length !== 7 && row.length !== 8))
    throw Error('Invalid review entry');
  const [id, deckId, at, grade, usedHint, before, after, check] = row;
  if (check !== undefined && !['applied', 'missed', 'explained', 'uncertain'].includes(check))
    throw Error('Invalid comprehension check');
  if (!Number.isSafeInteger(at) || ![1, 2, 3, 4].includes(grade) || typeof usedHint !== 'boolean')
    throw Error('Invalid review data');
  return {
    id: identifier(id),
    cardId,
    deckId: identifier(deckId),
    at,
    grade,
    usedHint,
    before: unpack(before),
    after: unpack(after),
    ...(check ? { check } : {}),
  };
}

function entries(raw: string | null): Entry[] {
  if (raw === null) return [];
  const rows = JSON.parse(raw);
  if (!Array.isArray(rows)) throw Error('Invalid review history');
  return rows;
}

// Every read waits for earlier writes. A failed operation rejects its caller
// without poisoning the queue. Web Locks protect read-modify-write across tabs.
let tail: Promise<void> = Promise.resolve();
function serial<T>(work: () => Promise<T>): Promise<T> {
  const operation = tail.then(work);
  tail = operation.then(
    () => undefined,
    () => undefined,
  );
  return operation;
}

function mutate(name: string, work: () => Promise<void>) {
  return serial(async () => {
    if (typeof navigator !== 'undefined' && navigator.locks)
      await navigator.locks.request(name, work);
    else await work();
  });
}

export async function recordReview(owner: string, event: ReviewEvent): Promise<void> {
  const { id, cardId, deckId, at, grade, usedHint, before, after } = event;
  const name = key(owner, cardId);
  const entry: Entry = [id, deckId, at, grade, usedHint, pack(before), pack(after)];
  if (event.check) entry.push(event.check);
  decode(cardId, entry);
  await mutate(name, async () => {
    const rows = entries(await AsyncStorage.getItem(name));
    for (const row of rows) {
      if (decode(cardId, row).id === id) return;
    }
    const index = rows.findIndex((row) => row[2] > at);
    rows.splice(index < 0 ? rows.length : index, 0, entry);
    await AsyncStorage.setItem(name, JSON.stringify(rows));
  });
}

export async function readReviews(owner: string, cardId: string): Promise<ReviewEvent[]> {
  const name = key(owner, cardId);
  return serial(async () =>
    entries(await AsyncStorage.getItem(name)).map((row) => decode(cardId, row)),
  );
}

// Batch the local evidence for a deck, keeping one corrupt history isolated.
export async function reviewEvidence(owner: string, ids: string[]) {
  const names = new Map(ids.map((id) => [key(owner, id), id]));
  return serial(async () => {
    const result = new Map<string, ReviewEvent[]>();
    if (!names.size) return result;
    for (const [name, raw] of await AsyncStorage.multiGet([...names.keys()])) {
      const id = names.get(name);
      if (!id || !raw) continue;
      try {
        result.set(
          id,
          entries(raw).map((row) => decode(id, row)),
        );
      } catch {
        /* Never infer a lapse or delayed success from damaged data. */
      }
    }
    return result;
  });
}

export async function latestReviews(
  owner: string,
  cardIds: string[],
): Promise<Record<string, ReviewEvent>> {
  const names = new Map(cardIds.map((id) => [key(owner, id), id]));
  return serial(async () => {
    const latest: Record<string, ReviewEvent> = Object.create(null);
    if (!names.size) return latest;
    for (const [name, raw] of await AsyncStorage.multiGet([...names.keys()])) {
      const id = names.get(name);
      const rows = entries(raw);
      if (id && rows.length) latest[id] = decode(id, rows[rows.length - 1]);
    }
    return latest;
  });
}

export async function removeReviews(owner: string, cardId: string): Promise<void> {
  const name = key(owner, cardId);
  await mutate(name, () => AsyncStorage.removeItem(name));
}

// Upload only the compact scheduling data and the optional check result. The
// previous due date is the optimistic lock on the entire row, including this log.
const windowSize = 128;
export async function reviewWindow(owner: string, event: ReviewEvent) {
  const rows = await serial(async () =>
    entries(await AsyncStorage.getItem(key(owner, event.cardId))),
  );
  const end = rows.findIndex((row) => row[0] === event.id);
  if (end < 0 || rows[end][2] !== event.at) throw Error('Review changed');
  return rows.slice(Math.max(0, end - windowSize + 1), end + 1);
}

// A stale browser must not combine two answers to the same scheduled review.
// The server's accepted branch wins after the offline queue has drained.
export async function restoreWindow(
  owner: string,
  cardId: string,
  deckId: string,
  due: number,
  value: unknown,
  active: () => boolean,
) {
  if (!Array.isArray(value) || !value.length || value.length > windowSize) return;
  const remote: Entry[] = value;
  try {
    const ids = new Set<string>();
    for (const row of remote) {
      const event = decode(cardId, row);
      if (
        event.deckId !== deckId ||
        event.after.lastReview !== event.at ||
        event.id !== [cardId, event.before.due, event.before.reps].join(':') ||
        ids.has(event.id) ||
        event.after.due < event.at ||
        event.after.difficulty < 0 ||
        event.after.difficulty > 10 ||
        event.after.stability < 0 ||
        event.after.reps < 0
      )
        return;
      ids.add(event.id);
    }
    if (remote[remote.length - 1][6][8] !== due) return;
  } catch {
    return;
  }
  const name = key(owner, cardId);
  await mutate(name, async () => {
    if (!active()) return;
    const local = entries(await AsyncStorage.getItem(name));
    const start = local.findIndex((row) => row[0] === remote[0][0]);
    // Keep older local history when it precedes the authoritative window.
    const prefix = start > 0 && remote.length === windowSize ? local.slice(0, start) : [];
    const combined = [...prefix, ...remote];
    if (active() && JSON.stringify(local) !== JSON.stringify(combined))
      await AsyncStorage.setItem(name, JSON.stringify(combined));
  });
}
