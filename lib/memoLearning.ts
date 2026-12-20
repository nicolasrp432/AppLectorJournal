import { QUESTS } from '../constants/quests';
import { memoCases, type MemoCase } from '../constants/memoCases';
import type { ReviewEvent } from './cardHistory';
import type { Origin } from './cardScheduler';
import { simpleHash } from './text';

export type ReadingIdea = {
  id: string;
  front: string;
  origin?: Origin;
  memory?: { due: number; lastReview?: number };
};
export type History = Map<string, ReviewEvent[]>;
const day = 86400000;
export const checkDelay = 3 * day;

export function contextText(origin: Origin, text: string) {
  const { startWord: start, endWord: end } = origin;
  if (
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(end) ||
    start < 0 ||
    end <= start ||
    end - start > 600
  )
    return null;
  const words = text.match(/\S+/g) ?? [];
  if (end > words.length) return null;
  const passage = words.slice(start, end).join(' ');
  if (origin.textHash && simpleHash(passage) !== origin.textHash) return null;
  return passage;
}

function sourceKey(c: ReadingIdea) {
  const o = c.origin;
  return o ? JSON.stringify([o.bookId, o.startWord, o.endWord]) : undefined;
}

export type DelayedCheck = { days: number; exercise?: MemoCase };
export function delayedCheck(
  card: ReadingIdea,
  related: ReadingIdea[],
  history: History,
  now: number,
  guest: boolean,
): DelayedCheck | undefined {
  const o = card.origin;
  const last = history.get(card.id)?.at(-1);
  if (
    !o ||
    !card.memory ||
    card.memory.due > now ||
    !last ||
    last.at !== card.memory.lastReview ||
    last.after.due !== card.memory.due
  )
    return;
  const key = sourceKey(card);
  let latest = last.at;
  let tested = false;
  for (const other of related) {
    if (sourceKey(other) !== key) continue;
    const rows = history.get(other.id) ?? [];
    latest = Math.max(latest, other.memory?.lastReview ?? 0, rows.at(-1)?.at ?? 0);
    if (rows.some((r) => r.check === 'applied' || r.check === 'missed')) tested = true;
  }
  if (now - latest < checkDelay) return;
  const story = guest && !tested && QUESTS.find((q) => q.id === o.bookId);
  const exercise =
    story &&
    o.startWord === 0 &&
    o.endWord === story.story.split(/\s+/).length &&
    contextText(o, story.story)
      ? memoCases[story.id]
      : undefined;
  return { days: Math.floor((now - latest) / day), exercise };
}

export type Signal =
  | 'hint'
  | 'forgot'
  | 'again'
  | 'effort'
  | 'transfer'
  | 'explain'
  | 'learning'
  | 'recovered'
  | 'applied'
  | 'explained';
export function signal(rows: ReviewEvent[]): Signal | undefined {
  const last = rows.at(-1);
  if (!last) return;
  if (last.usedHint) return 'hint';
  if (last.grade === 1)
    return last.before.lastReview != null &&
      rows.some((r) => r.at < last.at && r.grade !== 1 && !r.usedHint)
      ? 'forgot'
      : 'again';
  if (last.check === 'missed') return 'transfer';
  if (last.check === 'uncertain') return 'explain';
  if (last.check === 'applied' || last.check === 'explained') return last.check;
  if (last.grade === 2) return 'effort';
  const previous = rows.at(-2);
  const recent = rows.slice(-6, -1);
  const missed = recent.map((r) => r.grade).lastIndexOf(1);
  if (missed < 0 || !previous) return;
  if (last.at - previous.at >= checkDelay) return 'recovered';
  if (
    !recent
      .slice(missed + 1)
      .some((r) => r.before.lastReview != null && r.at - r.before.lastReview >= checkDelay)
  )
    return 'learning';
}

export const advice: Record<Signal, string> = {
  hint: 'Usaste una pista. En el siguiente repaso intenta reconstruir la idea sin ayuda.',
  forgot:
    'Antes la recordaste y esta vez se te escapó. Busca en el texto el detalle que conecta las dos ideas.',
  again: 'Marcaste «Otra vez». Prueba a resumir la respuesta en una sola frase.',
  effort: 'La recordaste con esfuerzo. Cuenta como acierto. Intenta explicarla con otro ejemplo.',
  transfer:
    'Recordaste la respuesta, pero el caso nuevo fue difícil. Compara qué cambia entre las dos situaciones.',
  explain: 'Recordaste la respuesta. Busca un detalle concreto que te ayude a explicar por qué.',
  learning:
    'Ya la recordaste en un repaso cercano. Veremos si también puedes hacerlo pasados unos días.',
  recovered: 'Volviste a recordarla sin pistas después de varios días.',
  applied: 'Resolviste un caso nuevo después de varios días.',
  explained: 'Tras varios días, indicaste que pudiste explicar la idea con un ejemplo.',
};

export function focusIdea(cards: ReadingIdea[], history: History) {
  return cards
    .flatMap((card) => {
      if (!card.origin) return [];
      const rows = history.get(card.id) ?? [];
      const status = signal(rows);
      const last = rows.at(-1);
      if (
        !last ||
        !status ||
        card.memory?.due !== last.after.due ||
        card.memory.lastReview !== last.at
      )
        return [];
      const misses = rows.slice(-6).filter((r) => r.grade === 1 && !r.usedHint).length;
      const priority = [
        'forgot',
        'again',
        'hint',
        'transfer',
        'explain',
        'effort',
        'learning',
        'recovered',
        'applied',
        'explained',
      ].indexOf(status);
      return [{ card, status, misses, priority, at: last.at }];
    })
    .sort((a, b) => a.priority - b.priority || b.misses - a.misses || b.at - a.at)[0];
}

// Count attempts, never infer comprehension from the FSRS interval or from a hint.
export function longTerm(history: History, now: number) {
  const result = { attempts: 0, recalled: 0, cases: 0, applied: 0, self: 0, explained: 0 };
  for (const rows of history.values()) {
    for (const event of rows) {
      const previous = event.before.lastReview;
      if (
        event.at > now ||
        now - event.at > 30 * day ||
        previous == null ||
        event.at - previous < checkDelay
      )
        continue;
      result.attempts++;
      if (event.usedHint) continue;
      if (event.grade !== 1) result.recalled++;
      if (event.check === 'applied' || event.check === 'missed') {
        result.cases++;
        if (event.check === 'applied') result.applied++;
      }
      if (event.check === 'explained' || event.check === 'uncertain') {
        result.self++;
        if (event.check === 'explained') result.explained++;
      }
    }
  }
  return result;
}
