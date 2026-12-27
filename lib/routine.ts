import { asLocalDate, calendarDay } from './activity';
import { probes, scenes, type Quiz } from '../constants/routineStory';
import { measuredWpm, wordCount } from './assessment';

// One entry per finished session. Everything else (level, next scene, tests)
// is replayed from the log, so two devices can be merged entry by entry.
export type Entry = {
  at: number;
  kind: 'read' | 'extra' | 'test';
  from: number; // first scene, or the index of the test text
  count: number;
  words: number;
  seconds: number;
  hits: number;
  total: number;
  warm?: number;
};
export type Routine = { anchor?: string; set?: number; log: Entry[] };

export const maxLevel = 4;
export const trialSessions = 14;
const cleanSessions = 3;
const testEvery = 7;
const rushed = 600; // words per minute, the same guard as the diagnostics

export const speed = (e: Entry) => measuredWpm(e.words, e.seconds) ?? 0;
export const isRushed = (e: Entry) => e.words * 60 > e.seconds * rushed;
export function understood(e: Entry): 'good' | 'fair' | 'bad' {
  if (isRushed(e)) return 'fair';
  return e.hits * 3 >= e.total * 2 ? 'good' : e.hits * 2 < e.total ? 'bad' : 'fair';
}

type Climb = { level: number; good: number; bad: number };
// Three understood sessions lengthen the text. Two poor ones in a row shorten it.
function climb({ level, good, bad }: Climb, result: 'good' | 'fair' | 'bad'): Climb {
  if (result === 'good') {
    if (level === maxLevel) return { level, good: 0, bad: 0 };
    return good + 1 === cleanSessions
      ? { level: level + 1, good: 0, bad: 0 }
      : { level, good: good + 1, bad: 0 };
  }
  if (result === 'fair') return { level, good, bad: 0 };
  return bad + 1 === 2
    ? { level: Math.max(1, level - 1), good: 0, bad: 0 }
    : { level, good, bad: 1 };
}
const start: Climb = { level: 1, good: 0, bad: 0 };
export const wordsIn = (from: number, count: number) =>
  scenes.slice(from, from + count).reduce((sum, s) => sum + wordCount(s.text), 0);

function isTest(number: number, tests: number) {
  return number % testEvery === 0 && tests < probes.length;
}

export function routineState(routine: Routine | undefined, now: number) {
  const log = [...(routine?.log ?? [])].sort((a, b) => a.at - b.at);
  const today = calendarDay(now);
  let step = start;
  let next = 0;
  let sessions = 0;
  let total = 0;
  const tests: Entry[] = [];
  const days = new Set<number>();
  for (const e of log) {
    days.add(calendarDay(e.at));
    total += e.words;
    if (e.kind === 'test') tests.push(e);
    else next = Math.max(next, e.from + e.count);
    if (e.kind === 'read') step = climb(step, understood(e));
    if (e.kind !== 'extra') sessions++;
  }
  next = Math.min(next, scenes.length);
  const done = log.some((e) => e.kind !== 'extra' && calendarDay(e.at) === today);
  const number = sessions + 1;
  const left = scenes.length - next;
  const test = isTest(number, tests.length);
  // Offer an extra scene only if the story still lasts the whole trial for
  // someone who moves up as fast as possible.
  let need = 0;
  let pace = step;
  for (let n = number, t = tests.length; n <= trialSessions; n++) {
    if (isTest(n, t)) t++;
    else {
      need += pace.level + 1;
      pace = climb(pace, 'good');
    }
  }
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = today - 6 + i;
    return { day, done: days.has(day), label: 'DLMXJVS'[asLocalDate(day).getDay()] };
  });
  return {
    ...step,
    missing: cleanSessions - step.good,
    next,
    left,
    count: Math.min(step.level + 1, left),
    sessions,
    number,
    total,
    tests,
    week,
    active: week.filter((d) => d.done).length,
    done,
    mode: test ? ('test' as const) : left ? ('read' as const) : ('end' as const),
    extra:
      done && left > need && !log.some((e) => e.kind === 'extra' && calendarDay(e.at) === today),
  };
}
export type RoutineState = ReturnType<typeof routineState>;

// At most three questions, spread over the scenes that were read.
export function questionsFor(from: number, count: number): Quiz[] {
  const n = Math.min(3, count);
  return Array.from(
    { length: n },
    (_, i) => scenes[from + (n === 1 ? 0 : Math.round((i * (count - 1)) / (n - 1)))].quiz,
  );
}
// The right answer is written first. Rotate it so its place is stable but varied.
export function choices(quiz: Quiz) {
  const [prompt, ...options] = quiz;
  const shift = [...prompt].reduce((n, c) => n + c.charCodeAt(0), 0) % 3;
  return options.map((_, i) => ({ text: options[(i + shift) % 3], right: (i + shift) % 3 === 0 }));
}

const int = (n: unknown, min: number, max: number) =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= min && n <= max;
function check(r: Routine) {
  const ok =
    Array.isArray(r.log) &&
    (r.anchor === undefined || (typeof r.anchor === 'string' && r.anchor.length <= 80)) &&
    (r.set === undefined || int(r.set, 1, 8640000000000000)) &&
    r.log.every(
      (e) =>
        ['read', 'extra', 'test'].includes(e.kind) &&
        int(e.at, 1, 8640000000000000) &&
        int(e.from, 0, 999) &&
        int(e.count, 1, 9) &&
        int(e.words, 1, 9999) &&
        int(e.total, 1, 9) &&
        int(e.hits, 0, e.total) &&
        [e.seconds, e.warm ?? 1].every((s) => Number.isFinite(s) && s > 0 && s <= 86400),
    );
  if (!ok) throw Error('Invalid routine');
}
export function mergeRoutine(a?: Routine, b?: Routine): Routine | undefined {
  for (const r of [a, b]) if (r) check(r);
  if (!a || !b) return a ?? b;
  const log = new Map(a.log.map((e) => [e.at, e]));
  for (const e of b.log) if (!log.has(e.at)) log.set(e.at, e);
  const { anchor, set } = (b.set ?? 0) > (a.set ?? 0) ? b : a;
  return {
    ...(anchor === undefined ? {} : { anchor }),
    ...(set === undefined ? {} : { set }),
    log: [...log.values()].sort((x, y) => x.at - y.at),
  };
}

// Web readers get no push notifications, so the reminder lives in their calendar.
export const anchors = [
  { id: 'Con el primer café', hour: 8 },
  { id: 'En el transporte', hour: 18 },
  { id: 'Antes de poner una serie', hour: 21 },
  { id: 'Al meterme en la cama', hour: 23 },
] as const;
const pad = (n: number) => String(n).padStart(2, '0');
const local = (d: Date) =>
  `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const reminder = 'La llave del 4B · 3 minutos';
function slot(hour: number, now: number) {
  const from = new Date(now);
  from.setHours(hour, 0, 0, 0);
  from.setDate(from.getDate() + 1); // today's session is about to happen
  return [from, new Date(from.getTime() + 5 * 60000)].map(local);
}
const rule = `RRULE:FREQ=DAILY;COUNT=${trialSessions - 1}`;
export function googleReminder(hour: number, now: number, link: string) {
  const query = {
    action: 'TEMPLATE',
    text: reminder,
    details: link,
    dates: slot(hour, now).join('/'),
    recur: rule,
  };
  return (
    'https://calendar.google.com/calendar/render?' +
    Object.entries(query)
      .map(([k, v]) => k + '=' + encodeURIComponent(v))
      .join('&')
  );
}
export function icsReminder(hour: number, now: number, link: string) {
  const [from, to] = slot(hour, now);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LectorApp//Rutina//ES',
    'BEGIN:VEVENT',
    `UID:rutina-${now}@lectorapp.space`,
    `DTSTAMP:${new Date(now).toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${from}`,
    `DTEND:${to}`,
    rule,
    `SUMMARY:${reminder}`,
    `URL:${link}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${reminder}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
