import { supabase } from './supabase';
import { academyLessons } from '../constants/lessons';
import { serialWorlds, season, type Journal, type Recall } from './serials';
import { durations, goals, type CoachSettings } from './dailyCoach';
import { activities } from './dailyPractice';
import type { Check } from './adaptive';
import { mergeRoutine, type Routine } from './routine';
import type { Attempt, BaselineResult } from './training';

export type Prefs = {
  coach?: CoachSettings;
  coachHints?: boolean;
  goal?: number;
  pace?: number;
  span?: number;
  levels?: Record<string, number>;
  // Merged session by session instead of by field clock.
  routine?: Routine;
};
export const keys = ['coach', 'coachHints', 'goal', 'pace', 'span', 'levels'] as const;
export type Clocks = Partial<Record<(typeof keys)[number], number>>;
type PrefSnapshot = { values: Prefs; at: Clocks };
export type Books = Record<string, { favorite: boolean; second: number }>;
export type Marks = Record<string, { favorite: number; second: number }>;
type Diagnostic = BaselineResult & { at: number };
type Local = Prefs & {
  marks?: Clocks;
  attempts?: Attempt[];
  practiceTimes?: number[];
  journal?: Journal;
  checks?: Check[];
};
type State = {
  journal: Journal;
  checks: Check[];
  diagnostics: Diagnostic[];
  preferences: PrefSnapshot;
  academy: { books: Books; at: Marks };
  days: number[];
};

const int = (n: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= min && n <= max;
function valid(ok: unknown): asserts ok {
  if (!ok) throw Error('Invalid learning state');
}
const stamp = (n: unknown) => int(n, 1, 8640000000000000);
const outcomes = ['solo', 'hint', 'miss'];
function checkAnswer(a: Recall) {
  valid(
    outcomes.includes(a.last) &&
      int(a.streak, 0, 4) &&
      (a.due === null || int(a.due, 0, 100000000)) &&
      (a.at === undefined || stamp(a.at)) &&
      (!a.previous ||
        (outcomes.includes(a.previous.last) &&
          (a.previous.at === undefined || stamp(a.previous.at)))),
  );
}
function checkCoach(c: CoachSettings) {
  valid(goals.includes(c.goal) && durations.includes(c.minutes));
  const p = c.plan;
  if (!p) return;
  valid(
    int(p.day) &&
      p.goal === c.goal &&
      Array.isArray(p.steps) &&
      p.steps.length === 6 &&
      new Set(p.steps.map((s) => s.id)).size === 6,
  );
  for (const s of p.steps) {
    valid(
      typeof s.hint === 'string' && s.hint.length <= 512 && (s.minutes === 2 || s.minutes === 3),
    );
    if (s.id === 'check') valid(stamp(s.read));
    else if (s.id === 'review')
      valid(
        serialWorlds.includes(s.world) &&
          int(s.number, 1, 8) &&
          Array.isArray(s.indices) &&
          int(s.indices.length, 1, 4) &&
          s.indices.every((i) => int(i, 0, 3)),
      );
    else valid(typeof s.id === 'string' && Object.prototype.hasOwnProperty.call(activities, s.id));
  }
}
// Never send account metadata, audio, input text, guest data or the local sync switch.
export function snapshot(reader: Local = {}, books: Books = {}, at: Marks = {}): State {
  const values: Prefs = {};
  const clocks: Clocks = {};
  for (const k of keys) {
    if (reader[k] === undefined || (k === 'goal' && reader.goal === 3 && !reader.marks?.goal))
      continue;
    Object.assign(values, { [k]: reader[k] });
    clocks[k] = reader.marks?.[k] ?? 0;
  }
  if (reader.routine) values.routine = reader.routine;
  const times = new Set((reader.attempts ?? []).map((t) => t.at));
  return {
    journal: reader.journal ?? {},
    checks: reader.checks ?? [],
    diagnostics: (reader.attempts ?? []).filter(
      (a): a is Diagnostic => a.kind === 'baseline' && a.index >= 2,
    ),
    preferences: { values, at: clocks },
    academy: { books, at },
    days: (reader.practiceTimes ?? []).filter((t) => !times.has(t)),
  };
}
// Canonical key order also makes identical snapshots from jsonb a no-op.
export function canonical(value: unknown) {
  return JSON.stringify(value, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, v[k]]),
        )
      : v,
  );
}
function newer<T>(a: T, b: T, ta: number, tb: number) {
  return ta > tb || (ta === tb && canonical(a) > canonical(b)) ? a : b;
}
function mergeJournal(left: Journal, right: Journal) {
  const journal: Journal = {};
  for (const w of serialWorlds) {
    if (!left[w] && !right[w]) continue;
    const l = season(left, w),
      r = season(right, w);
    const seals = Math.max(l.seals, r.seals);
    const retries = Math.max(l.seals === seals ? l.retries : 0, r.seals === seals ? r.retries : 0);
    valid(int(seals, 0, 4) && int(retries));
    const stories: typeof l.stories = {};
    for (let i = 1; i <= 8; i++) {
      const a = l.stories[i],
        b = r.stories[i];
      if (!a && !b) continue;
      const read = Math.min(a?.read ?? Infinity, b?.read ?? Infinity);
      const reviews = Math.max(a?.reviews ?? 0, b?.reviews ?? 0);
      valid(stamp(read) && int(reviews));
      const answers: Record<number, Recall> = {};
      for (let j = 0; j < 4; j++) {
        const x = a?.answers[j],
          y = b?.answers[j];
        if (x) checkAnswer(x);
        if (y) checkAnswer(y);
        if (!x && !y) continue;
        // A stale first read cannot undo a scheduled review on the other client.
        answers[j] = !x
          ? y
          : !y
            ? x
            : x.reviewed && !y.reviewed
              ? x
              : y.reviewed && !x.reviewed
                ? y
                : newer(x, y, x.at ?? a.read, y.at ?? b.read);
      }
      stories[i] = { read, reviews, answers };
    }
    journal[w] = { seals, retries, stories };
  }
  return journal;
}
export function mergeLearning(a: State, b: State): State {
  const result = snapshot();
  result.journal = mergeJournal(a.journal, b.journal);
  const checks = new Map<number, Check>();
  const tests = new Map<number, Diagnostic>();
  for (const data of [a, b]) {
    for (const c of data.checks) {
      valid(
        stamp(c.read) &&
          stamp(c.at) &&
          c.at - c.read >= 7 * 86400000 &&
          c.at - c.read < 21 * 86400000 &&
          int(c.index, 0, 9) &&
          int(c.hits, 0, 2) &&
          int(c.skipped, 0, 2 - c.hits),
      );
      const old = checks.get(c.read);
      // The earliest submitted answer remains the measurement on both devices.
      if (!old || c.at < old.at) checks.set(c.read, c);
    }
    for (const t of data.diagnostics) {
      valid(
        t.kind === 'baseline' &&
          int(t.index, 2, 9) &&
          stamp(t.at) &&
          int(t.hits, 0, 3) &&
          int(t.ppm, 1, 9999) &&
          Number.isFinite(t.seconds) &&
          t.seconds > 0 &&
          t.seconds <= 86400,
      );
      if (!tests.has(t.at)) tests.set(t.at, t);
    }
    for (const key of keys) {
      const item = data.preferences.values[key];
      if (item === undefined) continue;
      const when = data.preferences.at[key] ?? 0;
      valid(int(when));
      if (
        result.preferences.values[key] === undefined ||
        when > (result.preferences.at[key] ?? 0)
      ) {
        Object.assign(result.preferences.values, { [key]: item });
        result.preferences.at[key] = when;
      }
    }
  }
  const prefs = result.preferences.values;
  const routine = mergeRoutine(a.preferences.values.routine, b.preferences.values.routine);
  if (routine) prefs.routine = routine;
  if (prefs.coach !== undefined) checkCoach(prefs.coach);
  if (prefs.goal !== undefined) valid(int(prefs.goal, 1, 7));
  if (prefs.span !== undefined) valid(int(prefs.span, 1, 4));
  if (prefs.pace !== undefined) valid(int(prefs.pace, 80, 400));
  if (prefs.coachHints !== undefined) valid(typeof prefs.coachHints === 'boolean');
  if (prefs.levels !== undefined)
    valid(Object.entries(prefs.levels).every(([k, n]) => /^[a-z_0-9]+$/i.test(k) && int(n, 0, 10)));
  for (const { lesson } of academyLessons) {
    const k = lesson.src;
    const x = a.academy.books[k],
      y = b.academy.books[k];
    if (!x && !y) continue;
    const left = a.academy.at[k],
      right = b.academy.at[k];
    const entry = { favorite: false, second: 0 },
      at = { favorite: 0, second: 0 };
    for (const field of ['favorite', 'second'] as const) {
      const l = left?.[field] ?? 0,
        r = right?.[field] ?? 0;
      valid(int(l) && int(r));
      const fromRight = !x || (y && (r > l || (!r && !l && y[field] > x[field])));
      Object.assign(entry, { [field]: (fromRight ? y : x)[field] });
      at[field] = Math.max(l, r);
    }
    valid(typeof entry.favorite === 'boolean' && int(entry.second, 0, 3600));
    // A lesson can be filmed again and end sooner than when it was watched.
    entry.second = Math.min(entry.second, lesson.seconds);
    result.academy.books[k] = entry;
    result.academy.at[k] = at;
  }
  result.checks = [...checks.values()].sort((x, y) => x.at - y.at);
  result.diagnostics = [...tests.values()].sort((x, y) => x.at - y.at);
  result.days = [...new Set([...a.days, ...b.days, ...result.checks.map((c) => c.at)])].sort(
    (x, y) => x - y,
  );
  valid(result.days.every(stamp));
  return result;
}

export async function exchangeLearning(owner: string, local: State, signal: AbortSignal) {
  if (!owner || owner === 'guest' || owner === 'local' || signal.aborted) throw Error('No account');
  const { data, error } = await supabase.auth.getSession();
  if (error || data.session?.user.id !== owner || signal.aborted) throw Error('Session changed');
  for (let i = 0; i < 4; i++) {
    const row = await supabase
      .from('learning_state')
      .select('revision,payload')
      .eq('user_id', owner)
      .abortSignal(signal)
      .maybeSingle();
    if (row.error) throw row.error;
    if (signal.aborted) throw Error('Cancelled');
    const prev: State = row.data ? row.data.payload : snapshot();
    const merged = mergeLearning(prev, local);
    if (canonical(merged) === canonical(prev)) return merged;
    const revision = (row.data?.revision ?? 0) + 1;
    const table = supabase.from('learning_state');
    const query = row.data
      ? table
          .update({ payload: merged, revision })
          .eq('user_id', owner)
          .eq('revision', revision - 1)
      : table.insert({ user_id: owner, payload: merged, revision });
    const write = await query.select('revision').abortSignal(signal).maybeSingle();
    if (write.error && write.error.code !== '23505') throw write.error;
    if (write.data?.revision === revision) return merged;
    // Lost the insert or revision race. Re-read before combining again.
  }
  throw Error('Concurrent learning updates');
}
