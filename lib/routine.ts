import { asLocalDate, calendarDay } from './activity';
import { probes, scenes, storyAt, type Quiz } from '../constants/routineStory';
import { measuredWpm, wordCount } from './assessment';
import { paceStep } from './practice';
import { warmupOn, warmups, type Warm } from './routineWarmups';

// One entry per finished session. Everything else (level, next scene, tests)
// is replayed from the log, so two devices can be merged entry by entry.
export type Entry = {
  at: number;
  // 'book' is a sitting with the reader's own book, once the stories are over.
  kind: 'read' | 'extra' | 'test' | 'book';
  from: number; // first scene, or the index of the test text
  count: number;
  words: number;
  seconds: number;
  hits: number;
  total: number;
  warm?: number; // seconds spent on the warm-up
  warmup?: Warm;
  pace?: number; // the speed of the guide, when it was followed to the end
};
export type Routine = { anchor?: string; set?: number; log: Entry[] };

export const maxLevel = 4;
// The first fortnight must never run out of story.
const trialSessions = 14;
const cleanSessions = 3;
const testEvery = 7;
const awayDays = 4;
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

const firstPace = 180;
// The guide starts at the reader's own speed. It only goes up after a text that
// was understood, and never on the day the text itself gets longer.
function nextPace(pace: number | undefined, e: Entry, longer: boolean) {
  const result = understood(e);
  if (e.pace === undefined) {
    if (pace !== undefined || isRushed(e)) return pace;
    return paceStep(Math.round(speed(e) / 10) * 10, 0);
  }
  if (result === 'bad') return paceStep(e.pace, -20);
  return paceStep(e.pace, result === 'good' && !longer ? 10 : 0);
}

// Every seventh session, counted from the last test.
const isTest = (since: number, tests: number) => since >= testEvery - 1 && tests < probes.length;

export function routineState(routine: Routine | undefined, now: number) {
  const log = [...(routine?.log ?? [])].sort((a, b) => a.at - b.at);
  const today = calendarDay(now);
  let step = start;
  let next = 0;
  let sessions = 0;
  let since = 0;
  let books = 0;
  let total = 0;
  let guidePace: number | undefined;
  let guided: boolean | undefined;
  const tests: Entry[] = [];
  const days = new Set<number>();
  for (const e of log) {
    days.add(calendarDay(e.at));
    total += e.words;
    if (e.kind === 'test') tests.push(e);
    else if (e.kind === 'book') books++;
    else next = Math.max(next, e.from + e.count);
    if (e.kind === 'read') {
      const { level } = step;
      step = climb(step, understood(e));
      guidePace = nextPace(guidePace, e, step.level > level);
      // Once the reader has tried the guide, their last choice is kept.
      if (e.pace !== undefined || guided !== undefined) guided = e.pace !== undefined;
    }
    if (e.kind !== 'extra') {
      sessions++;
      since = e.kind === 'test' ? 0 : since + 1;
    }
  }
  next = Math.min(next, scenes.length);
  const done = log.some((e) => e.kind !== 'extra' && calendarDay(e.at) === today);
  const number = sessions + 1;
  const left = scenes.length - next;
  const story = storyAt(next);
  const last = log[log.length - 1];
  const away = last ? today - calendarDay(last.at) : 0;
  // Coming back is hard enough: no test that day, and a shorter text.
  const back = away >= awayDays;
  const test = isTest(since, tests.length) && !back;
  // Offer an extra scene only if the story still lasts the whole trial for
  // someone who moves up as fast as possible.
  let need = 0;
  let pace = step;
  for (let n = number, t = tests.length, s = since; n <= trialSessions; n++) {
    if (isTest(s, t)) {
      t++;
      s = 0;
    } else {
      s++;
      need += pace.level + 1;
      pace = climb(pace, 'good');
    }
  }
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = today - 6 + i;
    return { day, done: days.has(day), label: 'DLMXJVS'[asLocalDate(day).getDay()] };
  });
  const agenda = Array.from({ length: 7 }, (_, i) => {
    const day = today + i;
    return { day, id: warmupOn(day), label: 'DLMXJVS'[asLocalDate(day).getDay()] };
  });
  return {
    ...step,
    missing: cleanSessions - step.good,
    next,
    left,
    story,
    count: Math.min(back ? Math.max(2, step.level) : step.level + 1, Math.max(0, story.end - next)),
    back,
    // What happened last, for whoever has been away long enough to forget.
    recap: away >= 2 && next > story.from ? scenes.slice(Math.max(story.from, next - 2), next) : [],
    minutes: Math.min(15, 5 + Math.floor(books / 3)),
    sessions,
    number,
    total,
    tests,
    week,
    agenda,
    pace: guidePace ?? firstPace,
    // The very first text is read freely: it tells us where the guide should start.
    guided: guided ?? log.some((e) => e.kind === 'read'),
    active: week.filter((d) => d.done).length,
    done,
    mode: test ? ('test' as const) : left ? ('read' as const) : ('book' as const),
    extra:
      done &&
      left > need &&
      next < story.end &&
      !log.some((e) => e.kind === 'extra' && calendarDay(e.at) === today),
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
        ['read', 'extra', 'test', 'book'].includes(e.kind) &&
        int(e.at, 1, 8640000000000000) &&
        int(e.from, 0, 999) &&
        int(e.count, 1, 9) &&
        int(e.words, e.kind === 'book' ? 0 : 1, 9999) &&
        int(e.total, 1, 9) &&
        int(e.hits, 0, e.total) &&
        (e.pace === undefined || int(e.pace, 80, 400)) &&
        (e.warmup === undefined ||
          (Object.keys(warmups).includes(e.warmup.id) &&
            int(e.warmup.rung, 0, 99) &&
            Number.isFinite(e.warmup.mark) &&
            e.warmup.mark > 0 &&
            e.warmup.mark <= 86400)) &&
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
export const anchorHour = (id?: string) => anchors.find((a) => a.id === id)?.hour ?? 21;
const pad = (n: number) => String(n).padStart(2, '0');
const local = (d: Date) =>
  `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const reminder = 'Tu lectura de hoy · 3 minutos';
const reminderDays = 60;
function slot(hour: number, now: number) {
  const from = new Date(now);
  from.setHours(hour, 0, 0, 0);
  from.setDate(from.getDate() + 1); // today's session is about to happen
  return [from, new Date(from.getTime() + 5 * 60000)].map(local);
}
const rule = `RRULE:FREQ=DAILY;COUNT=${reminderDays}`;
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
