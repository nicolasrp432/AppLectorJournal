import { extraTexts } from '../constants/checkups';
import { wordCount, measuredWpm } from './assessment';
import { calendarDay } from './activity';
import type { ReadingMode } from './readingModes';
export const directions = ['Ascendente', 'Descendente', 'Alterno'] as const;
export type Direction = 0 | 1 | 2;
export type GridResult = {
  kind: 'schulte';
  size: number;
  direction: Direction;
  seconds: number;
  errors: number;
  guided: boolean;
};
export type AttentionResult = {
  kind: 'attention';
  mode: 'shapes' | 'center';
  level: number;
  hits: number;
  total: number;
  centers: number;
};
export type BaselineResult = {
  kind: 'baseline';
  index: number;
  seconds: number;
  hits: number;
  ppm: number;
};
export type RhythmResult = {
  kind: 'rhythm';
  mode?: ReadingMode;
  guidedFinish?: boolean;
  index: number;
  right: boolean;
  span: number;
  pace: number;
};
export type PracticeResult = { kind: 'practice'; exercise: string; level: number };
export type Result = GridResult | AttentionResult | BaselineResult | RhythmResult | PracticeResult;
export type Attempt = Result & { at: number };
export const keyFor = (size: number, d: Direction) => size + ['asc', 'desc', 'alt'][d];
export function sequence(size: number, direction: Direction) {
  const n = size * size;
  return Array.from({ length: n }, (_, i) =>
    direction === 0 ? i + 1 : direction === 1 ? n - i : i % 2 ? n - Math.floor(i / 2) : 1 + i / 2,
  );
}
export function sizesFor(width: number) {
  // 44 logical pixels per tap plus a 4px gap and the exercise margins.
  return [3, 4, 5, 6, 7].filter((n) => n <= 5 || n * 44 + (n - 1) * 4 <= width - 48);
}
export const stageAt = (stage: number) => ({
  size: 3 + Math.floor(stage / 3),
  direction: (stage % 3) as Direction,
});
const targetTime = (seconds: number) => Math.floor((Math.round(seconds * 100) * 11) / 10) / 100;
export function ladder(log: Attempt[]) {
  let stage = 0,
    reference = 0;
  for (const r of log) {
    if (r.kind !== 'schulte' || !r.guided || stage >= 15) continue;
    const { size, direction } = stageAt(stage);
    if (r.size !== size || r.direction !== direction) continue;
    if (r.errors) {
      reference = 0;
      continue;
    }
    if (reference && r.seconds <= targetTime(reference)) {
      stage++;
      reference = 0;
    } else reference = r.seconds;
  }
  return { stage, reference, goal: reference ? targetTime(reference) : 0 };
}
// Two independent features: position of the gap and position of the dot.
// Ring codes occupy 3..66. Foils differ in just one feature on the hardest board.
export function ringParts(code: number) {
  return { gap: (code - 3) % 8, dot: Math.floor((code - 3) / 8) };
}

export function attentionRound(level: number, center: boolean, random = Math.random) {
  if (!center && level > 0) {
    const count = level === 1 ? 16 : 25;
    const index = Math.floor(random() * count);
    const gap = Math.floor(random() * 8);
    const dot = Math.floor(random() * 8);
    const symbol = 3 + gap + dot * 8;
    const shapes = Array.from({ length: count }, (_, i) => {
      if (i === index) return symbol;
      const offset = (level === 2 ? [1, 7, 2, 6] : [2, 6, 4])[
        Math.floor(random() * (level === 2 ? 4 : 3))
      ];
      // On level two ignore the dot. On level three either attribute can be misleading.
      const varyDot = level === 2 && (i + (i > index ? 1 : 0)) % 2 === 0;
      return varyDot ? 3 + gap + ((dot + offset) % 8) * 8 : 3 + ((gap + offset) % 8) + dot * 8;
    });
    return { index, symbol, middle: 0, shapes, duration: 0 };
  }
  const count = center ? 8 : 6;
  const index = Math.floor(random() * count);
  const symbol = Math.floor(random() * 3);
  const middle = Math.floor(random() * 2);
  const shapes = Array.from({ length: count }, (_, i) =>
    i === index ? symbol : (symbol + 1 + (level > 0 ? Math.floor(random() * 2) : 0)) % 3,
  );
  return { index, symbol, middle, shapes, duration: [1900, 1350, 950][level] };
}
export const diagnostics = [
  {
    title: 'El andén del norte',
    text: 'Cada mañana, dos trenes salían de la estación del puerto con cuatro minutos de diferencia. El primero paraba en todos los pueblos. El segundo iba directo a la capital. Quienes llegaban con prisa solían subir al primero y descubrían demasiado tarde que el otro los adelantaba a mitad de camino.\n\nLa jefa de estación pidió que junto a cada hora de salida figurase también la hora de llegada. Durante la primera semana, algunas personas dejaron pasar el tren que ya esperaba en el andén. El horario seguía intacto. Aun así, los viajeros que iban a la capital empezaron a tardar menos en llegar. Para los vecinos de los pueblos, en cambio, el primer tren seguía siendo la única opción.',
    questions: [
      [
        '¿Qué añadió la jefa al panel?',
        'Las horas de llegada',
        'Una nueva salida',
        'El precio del viaje',
        0,
      ],
      [
        '¿Por qué convenía esperar para ir a la capital?',
        'El primer tren iba lleno.',
        'El segundo no hacía paradas intermedias.',
        'El segundo salía antes.',
        1,
      ],
      [
        '¿Quién seguía necesitando el primer tren?',
        'La jefa de estación',
        'Quien iba a la capital',
        'Quien bajaba en un pueblo',
        2,
      ],
    ],
  },
  {
    title: 'Las semillas de la plaza',
    text: 'En marzo, dos grupos del barrio sembraron la misma variedad de albahaca en jardineras iguales. Las de la plaza recibían sol desde primera hora. Las del patio quedaban a la sombra hasta el mediodía. En abril, las plantas del patio eran más altas. Algunos vecinos propusieron trasladar allí todas las jardineras.\n\nAntes de moverlas, Irene revisó las hojas que cada grupo usaba para apuntar los cuidados. En el patio, alguien había regado cada dos días. En la plaza solo se regaba los domingos. Para la segunda siembra mantuvieron las jardineras en su sitio y prepararon un único calendario de riego para los dos grupos. Esta vez también acordaron medir las plantas el mismo día.',
    questions: [
      [
        '¿Dónde crecieron más las plantas al principio?',
        'En la plaza',
        'En el patio',
        'Crecieron igual',
        1,
      ],
      [
        '¿Por qué era pronto para atribuirlo a la sombra?',
        'Eran variedades distintas.',
        'No sabían dónde habían sembrado.',
        'También cambiaba la frecuencia de riego.',
        2,
      ],
      [
        '¿Qué conservaron en la segunda siembra?',
        'La ubicación',
        'Dos calendarios distintos',
        'Las medidas de abril como resultado final',
        0,
      ],
    ],
  },
  ...extraTexts,
] as const;
export function baseline(index: number, seconds: number, hits: number): BaselineResult {
  const words = wordCount(diagnostics[index].text);
  return { kind: 'baseline', index, seconds, hits, ppm: measuredWpm(words, seconds) ?? 0 };
}
// Product guard for rushed taps or an abandoned session, not a population norm.
export function validTiming(index: number, seconds: number) {
  const result = baseline(index, seconds, 0);
  return seconds >= 6 && seconds <= 1800 && result.ppm > 0 && result.ppm <= 600;
}
// Anchor the next date to the first reading of the period. Extra practice
// should neither postpone the next diagnostic nor replace the first score.
export function diagnosticCycle(log: readonly Attempt[], now: number) {
  const tests = log
    .filter(
      (a): a is Extract<Attempt, { kind: 'baseline' }> =>
        a.kind === 'baseline' &&
        Number.isSafeInteger(a.at) &&
        a.at > 0 &&
        a.at <= now &&
        !!diagnostics[a.index],
    )
    .sort((a, b) => a.at - b.at);
  const weeks: typeof tests = [];
  const seen = new Map<number, number>();
  for (const t of tests) {
    const last = weeks.at(-1);
    if (!last || calendarDay(t.at) - calendarDay(last.at) >= 7) weeks.push(t);
    seen.set(t.index, t.at);
  }
  const nextIndex = diagnostics
    .map((_, i) => i)
    .sort((a, b) => (seen.get(a) ?? 0) - (seen.get(b) ?? 0))[0];
  const latest = weeks.at(-1);
  const due = latest ? calendarDay(latest.at) + 7 : calendarDay(now);
  return { weeks, latest, due, ready: calendarDay(now) >= due, nextIndex, seen };
}
export function todayPlan(log: Attempt[], now: number) {
  const last = log.filter((a) => a.at <= now).sort((a, b) => b.at - a.at);
  const test = last.find((r): r is BaselineResult & { at: number } => r.kind === 'baseline');
  const recent = last.find((r) => r.kind !== 'practice');
  if (!test)
    return {
      id: 'baseline',
      action: 'Medir mi punto de partida',
      message:
        'Lee un texto a tu ritmo y responde tres preguntas. Te propondré el primer ejercicio.',
    };
  if (diagnosticCycle(log, now).ready)
    return {
      id: 'baseline',
      action: 'Probar otro texto',
      message:
        'Ya toca la medición semanal. Prueba otro texto y compara el ritmo junto con los aciertos.',
    };
  if (recent?.kind === 'baseline' || (recent?.kind === 'rhythm' && !recent.right))
    return {
      id: 'rhythm',
      action: 'Practicar lectura',
      span: recent?.kind === 'rhythm' ? Math.max(1, recent.span - 1) : test.hits < 2 ? 1 : 2,
      message:
        recent?.kind === 'rhythm'
          ? recent.span > 1
            ? 'La última idea se escapó. Prueba con un grupo más corto y vuelve a contarla.'
            : 'Baja el ritmo con el botón − y haz una pausa al final de cada frase.'
          : test.hits < 2
            ? 'Empieza con una palabra por paso. Haz una pausa al terminar cada frase.'
            : 'Prueba dos palabras por paso. Antes de acelerar, comprueba que puedes resumir el texto.',
    };
  if (recent?.kind === 'schulte' && recent.errors >= 2)
    return {
      id: 'shapes',
      action: 'Buscar figuras',
      message: 'Hubo varios fallos en la tabla. Aísla primero una figura entre distracciones.',
    };
  if (recent?.kind === 'attention' && recent.hits < 4)
    return {
      id: recent.mode,
      action: 'Repetir atención',
      message: 'Localizaste ' + recent.hits + ' de 5 señales. Repite este nivel antes de subir.',
    };
  const day = calendarDay(now);
  const choices = [
    ['schulte', 'Entrenar con Schulte', 'Hoy combina precisión y ritmo con una tabla.'],
    ['center', 'Practicar punto central', 'Hoy observa el centro y localiza una figura a la vez.'],
    ['rhythm', 'Practicar lectura', 'Prueba otro texto y explica qué cambió.'],
    ['shapes', 'Buscar figuras', 'Busca una forma entre otras y comprueba cuántas reconoces.'],
  ];
  const [id, action, message] =
    choices[(day + log.filter((r) => calendarDay(r.at) === day).length) % 4];
  return { id, action, message };
}

export function mergeAttempts(local: Attempt[], incoming: Attempt[]) {
  const seen = new Map(local.map((a) => [a.at, a]));
  for (const a of incoming) if (!seen.has(a.at)) seen.set(a.at, a);
  return [...seen.values()].sort((a, b) => a.at - b.at);
}

// Compare like-for-like runs. A personal observation, not a population ranking.
export function directionComparison(attempts: Attempt[], size: number) {
  function median(direction: Direction) {
    const times: number[] = [];
    for (let i = attempts.length - 1; i >= 0 && times.length < 3; i--) {
      const a = attempts[i];
      if (a.kind === 'schulte' && a.size === size && a.direction === direction && a.errors === 0)
        times.push(a.seconds);
    }
    return times.length === 3 ? times.sort((a, b) => a - b)[1] : undefined;
  }
  const ascending = median(0),
    descending = median(1);
  if (ascending && descending)
    return { ascending, descending, delta: Math.round((descending - ascending) * 100) / 100 };
}
