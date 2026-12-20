import { default_w, fsrs, State, type Card } from 'ts-fsrs';

/** FSRS grades. Again = forgotten. Hard still means a successful recall. */
export type Grade = 1 | 2 | 3 | 4;
export type Origin = {
  bookId: string;
  startWord: number;
  endWord: number;
  excerpt?: string;
  title?: string;
  textHash?: string;
};

/** UTC timestamps in milliseconds. No content or Date instances in the review log. */
export type Memory = {
  due: number;
  state: 0 | 1 | 2 | 3;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  scheduledDays: number;
  learningSteps: number;
  lastReview?: number;
};

type Legacy = {
  interval: number;
  repetitions: number;
  ease_factor?: number;
  ease?: number;
  next_due?: string;
  due?: number;
};

const minute = 60_000;
const day = 1440 * minute;
const retention = 0.9;
const scheduler = fsrs({
  request_retention: retention,
  enable_fuzz: false,
  enable_short_term: true,
  learning_steps: ['1m', '10m'],
  relearning_steps: ['10m'],
});

// At 90% retrievability the scheduled interval estimates stability. Invert
// FSRS-6's Good stability growth to estimate difficulty from the SM-2 ease.
// These estimates seed the first real review, never synthetic review events.
function growth(stability: number) {
  return (
    Math.exp(default_w[8]) *
    Math.pow(stability, -default_w[9]) *
    Math.expm1((1 - retention) * default_w[10])
  );
}

function count(n: number) {
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

export function migrateMemory(legacy: Legacy, now: number): Memory {
  const timestamp = legacy.due ?? Date.parse(legacy.next_due ?? '');
  const due = Number.isFinite(new Date(timestamp).getTime()) ? timestamp : now;
  const reps = count(legacy.repetitions);
  const scheduledDays = Math.min(36500, count(legacy.interval));
  const ease = legacy.ease_factor ?? legacy.ease ?? 2.5;
  const fresh = !reps && !scheduledDays;
  const stability = fresh ? 0 : Math.max(1, scheduledDays);
  const difficulty = fresh
    ? 0
    : Math.min(
        10,
        Math.max(1, 11 - ((Number.isFinite(ease) ? ease : 2.5) - 1) / growth(stability)),
      );
  // A failed SM-2 answer resets repetitions to zero but still has a due date
  // and a one-day interval. Do not mix it with never-seen cards.
  const state = fresh
    ? State.New
    : !reps
      ? State.Relearning
      : !scheduledDays
        ? State.Learning
        : State.Review;
  return { due, state, reps, stability, difficulty, scheduledDays, learningSteps: 0, lapses: 0 };
}

function asCard(m: Memory, now: number): Card {
  // Legacy rows have no exact timestamp. Derive elapsed time only for the
  // algorithm, leaving lastReview absent until the first observed rating.
  const previous = m.lastReview ?? m.due - m.scheduledDays * day;
  return {
    state: m.state,
    due: new Date(m.due),
    stability: m.stability,
    difficulty: m.difficulty,
    reps: m.reps,
    lapses: m.lapses,
    scheduled_days: m.scheduledDays,
    learning_steps: m.learningSteps,
    elapsed_days: 0,
    last_review: m.state === State.New ? undefined : new Date(Math.min(previous, now)),
  };
}

export function schedule(memory: Memory, grade: Grade, now: number): Memory {
  const { card } = scheduler.next(asCard(memory, now), new Date(now), grade);
  return {
    due: card.due.getTime(),
    lastReview: now,
    state: card.state,
    stability: card.stability,
    difficulty: card.difficulty,
    reps: card.reps,
    lapses: card.lapses,
    scheduledDays: card.scheduled_days,
    learningSteps: card.learning_steps,
  };
}

export function preview(memory: Memory, now: number): Record<Grade, number> {
  const choices = scheduler.repeat(asCard(memory, now), new Date(now));
  return {
    1: choices[1].card.due.getTime(),
    2: choices[2].card.due.getTime(),
    3: choices[3].card.due.getTime(),
    4: choices[4].card.due.getTime(),
  };
}

export function dueLabel(due: number, now: number): string {
  const delta = due - now;
  if (delta <= 0) return 'Ahora';
  if (delta < 60 * minute) return Math.ceil(delta / minute) + ' min';
  if (delta < day) return Math.ceil(delta / (60 * minute)) + ' h';
  const days = Math.round(delta / day);
  return days === 1 ? '1 día' : days + ' días';
}

// Compatibility projection for old clients and the existing Supabase schema.
// Persist full Memory separately, because SM-2 cannot represent learning steps.
export function toLegacy(memory: Memory) {
  const factor =
    memory.stability > 0
      ? Math.max(1.3, 1 + (11 - memory.difficulty) * growth(memory.stability))
      : 2.5;
  return {
    interval: memory.scheduledDays,
    repetitions: memory.reps,
    ease_factor: Number(factor.toFixed(5)),
    next_due: new Date(memory.due).toISOString(),
  };
}
