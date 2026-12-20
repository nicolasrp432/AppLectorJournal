import { calendarDay } from './activity';
import { checkups, type Check } from './adaptive';
import { activities, dailyPractice } from './dailyPractice';
import { reviewBatch, schedule, season, type Journal, type SerialWorld } from './serials';
import type { Attempt } from './training';

export const durations = [5, 10, 15] as const;
export type Minutes = (typeof durations)[number];
export const goals = ['Equilibrio', 'Ritmo', 'Atención', 'Memoria'] as const;
export type Goal = (typeof goals)[number];
type Exercise = keyof typeof activities;
type Step = { minutes: 2 | 3; hint: string } & (
  | { id: Exercise }
  | { id: 'check'; read: number }
  | { id: 'review'; world: SerialWorld; number: number; indices: number[] }
);
export type DayPlan = { day: number; goal: Goal; steps: Step[] };
export type CoachSettings = { minutes: Minutes; goal: Goal; plan?: DayPlan };
type Data = { attempts?: Attempt[]; checks?: Check[]; journal?: Journal; coach?: CoachSettings };

function task(id: Exercise, minutes: 2 | 3, hint?: string): Step {
  return { id, minutes, hint: hint ?? activities[id][1] };
}
function build(data: Data, now: number, goal: Goal): DayPlan {
  const { attempts = [], checks = [], journal } = data;
  const day = calendarDay(now);
  const { probe, results } = checkups(attempts, checks, now);
  const due = reviewBatch(schedule(journal), day);
  const {
    tasks: [focus, read, remember],
  } = dailyPractice(attempts, now, journal);
  const short: Step[] = [];
  const long: Step[] = [];
  if (probe)
    short.push({
      id: 'check',
      minutes: 2,
      read: probe.at,
      hint: 'Han pasado al menos siete días. Intenta reconocer dos detalles sin releer el texto.',
    });
  if (due)
    long.push({
      id: 'review',
      minutes: 3,
      world: due.world,
      number: due.number,
      indices: due.indices,
      hint:
        due.reason === 'miss'
          ? 'Recupera primero las pistas que se te escaparon en esta historia.'
          : 'Hoy toca volver a esta historia. Intenta responder antes de pedir una pista.',
    });
  const attention = task(focus.id, 2, focus.hint);
  const weak = results[0] && results[0].hits < 2 && now - results[0].at < 7 * 86400000;
  const memory = weak
    ? task(
        'loci',
        2,
        'En la última prueba de recuerdo faltó algún detalle. Asocia cada objeto a un lugar.',
      )
    : task(remember.id, 2, remember.hint);
  const reading = task(read.id, 3, read.hint);
  const extra = task(focus.id === 'center' ? 'shapes' : 'center', 2);
  const words = task(memory.id === 'wordspan' ? 'loci' : 'wordspan', 2);
  const guided = task('rhythm', 3);
  const explain = task(
    'freereading',
    3,
    'Explica la idea central sin mirar y contrástala con el texto.',
  );
  const table = task('schulte', 3);
  const retell = task('loci', 3);
  const hasTrouble = weak || remember.targeted;
  const startMemory =
    goal === 'Memoria' || (goal === 'Equilibrio' && hasTrouble && !focus.targeted);
  // Each pair fits a nominal five-minute block. Never assign the same
  // completion event twice, even if a targeted drill overlaps a fallback.
  const steps: Step[] = [];
  const quick = [
    ...short,
    ...(startMemory
      ? [memory, words, attention]
      : goal === 'Atención'
        ? [attention, extra, memory]
        : [attention, memory]),
    words,
    extra,
    task('shapes', 2),
    task('schulte', 2),
    task('loci', 2),
  ];
  const deep = [
    ...long,
    ...(goal === 'Atención' && read.id !== 'baseline' ? [table, reading] : [reading]),
    ...(goal === 'Atención'
      ? [table, explain, guided]
      : goal === 'Memoria'
        ? [explain, retell, guided]
        : [guided, explain, table]),
    table,
    retell,
    task('wordspan', 3),
    task('center', 3),
  ];
  for (let i = 0; i < 3; i++) {
    for (const pool of [quick, deep]) {
      const step = pool.find((s) => !steps.some((t) => t.id === s.id));
      if (step) steps.push(step);
    }
  }
  if (!probe && (due || goal === 'Ritmo')) [steps[0], steps[1]] = [steps[1], steps[0]];
  return { day, goal, steps };
}
// A rotating pair independent of history. An attempt made in free practice
// counts too. Never overwrite a reader's saved personal plan on downgrade.
export const bonusXP = 10;
function dailyPair(day: number, bonus: boolean): DayPlan {
  const quick = ['schulte', 'wordspan', 'shapes', 'loci', 'center'] as const;
  const reading = ['rhythm', 'freereading'] as const;
  return {
    day,
    goal: 'Equilibrio',
    steps: [
      task(quick[(day + (bonus ? 2 : 0)) % quick.length], 2),
      task(reading[(day + (bonus ? 1 : 0)) % reading.length], 3),
    ],
  };
}

export function dailyCoach(data: Data, now: number, personal = true, bonus = false) {
  const { attempts = [], checks = [], journal, coach } = data;
  const day = calendarDay(now);
  const minutes = personal ? (coach?.minutes ?? 5) : 5;
  const goal = personal ? (coach?.goal ?? 'Equilibrio') : 'Equilibrio';
  const saved = coach?.plan;
  const savedToday = personal && saved?.day === day && saved.goal === goal;
  const plan = !personal ? dailyPair(day, bonus) : savedToday ? saved : build(data, now, goal);
  const today = new Map<string, Attempt>();
  for (const a of attempts) {
    if (a.at > now || calendarDay(a.at) !== day) continue;
    const id = a.kind === 'practice' ? a.exercise : a.kind === 'attention' ? a.mode : a.kind;
    if ((today.get(id)?.at ?? 0) < a.at) today.set(id, a);
  }
  const { probe, results } = checkups(attempts, checks, now);
  const steps = plan.steps.slice(0, (minutes / 5) * 2).map((step) => {
    if (step.id === 'check') {
      const check = results.find((c) => c.read === step.read);
      const done = !!check;
      return {
        ...step,
        done,
        summary: check && check.hits + '/2 detalles reconocidos',
        unavailable: !done && probe?.at !== step.read,
      };
    }
    if (step.id === 'review') {
      const story = season(journal, step.world).stories[step.number];
      const done = step.indices.every((i) => {
        const answer = story?.answers[i];
        return (
          answer?.reviewed && !!answer.at && answer.at <= now && calendarDay(answer.at) === day
        );
      });
      const solo = step.indices.filter((i) => story?.answers[i]?.last === 'solo').length;
      return {
        ...step,
        done,
        summary: solo + '/' + step.indices.length + ' sin mirar',
        unavailable: !done && !story,
      };
    }
    const attempt = today.get(step.id);
    return { ...step, done: !!attempt, summary: attempt && describe(attempt), unavailable: false };
  });
  const next = steps.find((s) => !s.done && !s.unavailable);
  const count = steps.filter((s) => s.done).length;
  return {
    minutes,
    goal,
    day,
    plan,
    started: personal ? savedToday : count > 0,
    steps,
    count,
    total: steps.filter((s) => !s.unavailable).length,
    next,
    probe,
    remaining: steps.reduce((n, s) => n + (s.done || s.unavailable ? 0 : s.minutes), 0),
  };
}
export type CoachStep = ReturnType<typeof dailyCoach>['steps'][number];
export function stepTitle(step: CoachStep) {
  if (step.id === 'check') return 'Recuerdo semanal';
  if (step.id === 'review') return 'Repaso de historia';
  if (step.id === 'baseline') return 'Diagnóstico de lectura';
  return activities[step.id][0];
}

function describe(a: Attempt) {
  switch (a.kind) {
    case 'attention':
      return a.hits + '/' + a.total + ' aciertos · Nivel ' + (a.level + 1);
    case 'baseline':
      return a.hits + '/3 aciertos · ' + a.ppm + ' ppm';
    case 'rhythm':
      return a.right ? 'Idea principal acertada' : 'Idea principal por reforzar';
    case 'schulte':
      return a.size + ' × ' + a.size + ' · ' + a.errors + (a.errors === 1 ? ' error' : ' errores');
    case 'practice':
      return 'Nivel ' + (a.level + 1) + ' completado';
  }
}

// A rolling goal, independent of consecutive-day streaks and paid access.
export function practiceWeek(attempts: readonly Attempt[], now: number) {
  const day = calendarDay(now);
  const practiced = new Set<number>();
  for (const attempt of attempts) {
    if (attempt.at <= now && attempt.at > 0) practiced.add(calendarDay(attempt.at));
  }
  const days = Array.from({ length: 7 }, (_, i) => ({
    day: day - 6 + i,
    done: practiced.has(day - 6 + i),
  }));
  return { days, count: days.filter((d) => d.done).length };
}

// This is a second fixed pair, never a spendable balance. Reopening on the
// same day derives the same two steps from existing activity records.
export function extraPractice(
  data: Data,
  now: number,
  points: number,
  base: ReturnType<typeof dailyCoach>,
) {
  if (
    !Number.isFinite(points) ||
    points < bonusXP ||
    base.count !== 2 ||
    base.day !== calendarDay(now)
  )
    return;
  return dailyCoach(data, now, false, true);
}
