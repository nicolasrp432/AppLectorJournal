import { priority, signals, strategies } from './guidance';
import type { Journal } from './serials';
import { calendarDay } from './activity';
import { diagnosticCycle, type Attempt } from './training';

// Each key is a real Practice entry point with a matching completion event.
export const activities = {
  schulte: ['Tabla de Schulte', 'Completa una tabla sin saltarte números.'],
  shapes: ['Buscar figuras', 'Compara el contorno antes de elegir.'],
  center: ['Punto central', 'Recuerda la figura central y la posición del objetivo.'],
  baseline: ['Punto de partida', 'Lee a tu ritmo y responde las tres preguntas.'],
  rhythm: ['Ritmo de lectura', 'Elige un ritmo que te permita explicar lo que lees.'],
  wordspan: ['Cadena de palabras', 'Une las palabras en una escena y reconstruye su orden.'],
  loci: ['Palacio de la memoria', 'Imagina un objeto en cada parada y reconstruye el recorrido.'],
  freereading: ['Lectura libre', 'Cuenta lo que recuerdas y compáralo con el texto.'],
} as const;

type Key = keyof typeof activities;
type Focus = Extract<Attempt, { kind: 'attention' | 'schulte' }>;
type Reading = Extract<Attempt, { kind: 'baseline' | 'rhythm' }>;
const attention = ['schulte', 'shapes', 'center'] as const;
const memory = ['wordspan', 'loci', 'freereading'] as const;

function activityKey(event: Attempt) {
  switch (event.kind) {
    case 'attention':
      return event.mode;
    case 'practice':
      return event.exercise;
    default:
      return event.kind;
  }
}

// The plan only looks backwards. Doing an exercise today changes its checkmark,
// never the goal. The same synced history yields the same plan in any order.
export function dailyPractice(log: readonly Attempt[], now: number, journal?: Journal) {
  const day = calendarDay(now);
  const completed = new Set<string>();
  let focus: Focus | undefined;
  let reading: Reading | undefined;

  let lastMemory: Attempt | undefined;
  for (const event of log) {
    if (!Number.isSafeInteger(event.at) || event.at <= 0 || event.at > now) continue;
    const when = calendarDay(event.at);
    const key = activityKey(event);
    if (when === day) {
      completed.add(key);
      continue;
    }

    if (when < day - 7) continue;
    if ((event.kind === 'attention' || event.kind === 'schulte') && (!focus || event.at > focus.at))
      focus = event;
    if (
      (event.kind === 'baseline' || event.kind === 'rhythm') &&
      (!reading || event.at > reading.at)
    )
      reading = event;
    if (
      event.kind === 'practice' &&
      memory.some((k) => k === key) &&
      (!lastMemory || event.at > lastMemory.at)
    )
      lastMemory = event;
  }

  const task = (skill: string, id: Key, hint?: string) => ({
    skill,
    id,
    title: activities[id][0],
    hint: hint ?? activities[id][1],
    targeted: !!hint,
    done: completed.has(id),
  });
  const missed =
    reading?.kind === 'rhythm' ? !reading.right : reading?.kind === 'baseline' && reading.hits < 2;
  const cycle = diagnosticCycle(log, now);
  const repeatTest = cycle.ready || (!!cycle.latest && calendarDay(cycle.latest.at) === day);
  const measured = cycle.weeks.some((item) => calendarDay(item.at) < day);
  const nextFocus = focus
    ? attention[(attention.findIndex((k) => k === activityKey(focus)) + 1) % attention.length]
    : attention[day % attention.length];
  const nextMemory = lastMemory
    ? memory[(memory.findIndex((k) => k === activityKey(lastMemory)) + 1) % memory.length]
    : memory[day % memory.length];

  // The target stays fixed during the day, even after a successful review.
  const need = priority(signals(journal, now, true));
  const suggested = need && strategies[need.skill];
  const recentDrill =
    lastMemory?.kind === 'practice' &&
    lastMemory.exercise === suggested?.activity &&
    need &&
    lastMemory.at >= need.latest.at;
  const tasks = [
    focus?.kind === 'schulte' && focus.errors >= 2
      ? task(
          'Atención',
          'shapes',
          'En la última tabla hubo varios fallos. Busca una sola figura sin prisa.',
        )
      : focus?.kind === 'attention' && focus.hits * 5 < focus.total * 4
        ? task(
            'Atención',
            focus.mode,
            'Acertaste ' +
              focus.hits +
              ' de ' +
              focus.total +
              '. Repite con calma antes de subir de nivel.',
          )
        : task('Atención', nextFocus),
    repeatTest
      ? task(
          'Lectura',
          'baseline',
          !measured ? undefined : 'Vuelve a medir tu ritmo junto con la comprensión.',
        )
      : task(
          'Lectura',
          'rhythm',
          missed ? 'Baja un poco el ritmo y haz una pausa al final de cada frase.' : undefined,
        ),
    suggested && !recentDrill
      ? task('Memoria', suggested.activity, suggested.goal)
      : missed
        ? task(
            'Memoria',
            'freereading',
            'En la última lectura faltaron detalles. Explica la idea central sin mirar y compruébala.',
          )
        : task('Memoria', nextMemory),
  ];
  return { tasks, count: tasks.filter((t) => t.done).length, next: tasks.find((t) => !t.done) };
}
