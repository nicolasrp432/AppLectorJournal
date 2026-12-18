import type { Trail } from './trail';
import { QUESTS } from '../constants/quests';

type SessionRow = { id: string; user_id: string; finished_at: string };
export type DayCounts = { mission: number; review: number; practice: number; classic: number; total: number };

const DAY_MS = 86_400_000;

// Convert calendar labels to consecutive integers. An actual local day may
// last 23 or 25 hours, so elapsed time is not a reliable distance in days.
export function calendarDay(at: number) {
  const d = new Date(at);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS;
}

export function asLocalDate(day: number) {
  const d = new Date(day * DAY_MS);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12);
}

export function activityReport(
  trail: Trail,
  owner: string | null,
  sessions: readonly SessionRow[],
  now: number,
  localPractice: readonly number[] = [],
) {
  const days = new Map<number, DayCounts>();
  const today = calendarDay(now);
  function add(at: number, kind: Exclude<keyof DayCounts, 'total'>) {
    if (!Number.isFinite(at) || at <= 0 || at > now) return;
    const day = calendarDay(at);
    const counts = days.get(day) ?? { mission: 0, review: 0, practice: 0, classic: 0, total: 0 };
    counts[kind]++;
    counts.total++;
    days.set(day, counts);
  }
  for (const { id } of QUESTS) {
    const entry = trail.records[id];
    if (!entry) continue;
    add(entry.at, 'mission');
    for (const review of entry.reviews) add(review.at, 'review');
  }
  for (const at of trail.practices ?? []) add(at, 'practice');

  for (const at of localPractice) add(at, 'practice');

  // The legacy cache may contain optimistic 'local' rows or rows belonging
  // to the previous account. Only use confirmed, attributable sessions.
  if (owner && owner !== 'guest' && owner !== 'local') {
    const seen = new Set<string>();
    for (const row of sessions) {
      if (row.user_id !== owner || !row.id || !row.finished_at || seen.has(row.id)) continue;
      seen.add(row.id);
      add(Date.parse(row.finished_at), 'classic');
    }
  }

  const sorted = Array.from(days.keys()).sort((a,b) => a - b);
  let length = 0;
  let best = 0;
  sorted.forEach((day, i) => {
    length = day === sorted[i - 1] + 1 ? length + 1 : 1;
    best = Math.max(best, length);
  });
  const last = sorted[sorted.length - 1];
  const streak = last >= today - 1 ? length : 0;
  return { days, today, best, streak, earliest: sorted[0] ?? today };
}

// Columns represent weeks starting on Monday. Preserve alignment when
// paging so the same row always means the same weekday.
export function calendarWindow(today: number, columns: number, page: number) {
  const offset = (asLocalDate(today).getDay() + 6) % 7;
  const lastSunday = today - offset + 6 - page * columns * 7;
  const first = lastSunday - columns * 7 + 1;
  const weeks = Array.from({ length: columns }, (_, i) =>
    Array.from({ length: 7 }, (_, j) => first + i * 7 + j));
  return { first, last: Math.min(lastSunday, today), weeks };
}
