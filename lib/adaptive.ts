import { diagnosticCycle, type Attempt } from './training';
import { paceStep } from './practice';
import { calendarDay } from './activity';
import { serialWorlds, season, type Journal } from './serials';

const day = 86400000;
export type Check = { read: number; index: number; at: number; hits: number; skipped: number };
export function checkups(log: readonly Attempt[], checks: readonly Check[], now: number) {
  const cycle = diagnosticCycle(log, now);
  const results = checks
    .filter(
      (c) =>
        c.at <= now &&
        c.at - c.read >= 7 * day &&
        log.some((t) => t.kind === 'baseline' && t.at === c.read && t.index === c.index),
    )
    .sort((a, b) => b.at - a.at);
  const pending = cycle.weeks.filter(
    (t) =>
      !results.some((c) => c.read === t.at) &&
      cycle.seen.get(t.index) === t.at &&
      now - t.at < 21 * day,
  );
  const target = pending[0];
  const unlock = target ? target.at + 7 * day : undefined;
  return {
    ...cycle,
    results,
    unlock,
    probe: target && unlock && now >= unlock ? target : undefined,
  };
}

// One observation per distinct story question, measured from the preceding
// scheduled attempt. Missing legacy timestamps and visible cases stay out.
export function intervals(journal: Journal | undefined, now: number) {
  const bands = ['1–2 días', '3–6 días', '7–13 días', '14 días o más'].map((label) => ({
    label,
    solo: 0,
    hint: 0,
    miss: 0,
    total: 0,
  }));
  for (const w of serialWorlds)
    for (const chapter of Object.values(season(journal, w).stories)) {
      for (const i of [0, 1, 2]) {
        const a = chapter.answers[i];
        if (!a?.reviewed || !a.at || !a.previous?.at || a.at > now || a.previous.at <= 0) continue;
        const days = Math.floor((a.at - a.previous.at) / day);
        if (!(days >= 1)) continue;
        const band = bands[days < 3 ? 0 : days < 7 ? 1 : days < 14 ? 2 : 3];
        band.total++;
        band[a.last]++;
      }
    }
  return bands;
}

function recent(log: readonly Attempt[], now: number) {
  return log
    .filter((a) => a.at > 0 && a.at <= now && calendarDay(now) - calendarDay(a.at) <= 28)
    .sort((a, b) => b.at - a.at);
}
export function focusLevel(log: readonly Attempt[], mode: 'center' | 'shapes', now: number) {
  const [a, b] = recent(log, now).filter(
    (t): t is Extract<Attempt, { kind: 'attention' }> =>
      t.kind === 'attention' && t.mode === mode && t.total === 5,
  );
  if (!a) return { level: 0, why: 'Empieza con una ronda breve para conocer el ejercicio.' };
  if (a.hits < 3 && a.level > 0)
    return {
      level: a.level - 1,
      why:
        'En la última ronda acertaste ' +
        a.hits +
        ' de 5. Vamos a bajar un nivel para cuidar la precisión.',
    };
  if (b && a.level === b.level && a.hits >= 4 && b.hits >= 4 && a.level < 2)
    return {
      level: a.level + 1,
      why: 'Al menos cuatro aciertos en dos rondas seguidas. Prueba el siguiente nivel.',
    };
  return {
    level: a.level,
    why: 'Última ronda en este ejercicio · ' + a.hits + '/5. Mantén el nivel y busca precisión.',
  };
}

export function readingLoad(log: readonly Attempt[], checks: readonly Check[], now: number) {
  const rows = recent(log, now);
  const { latest, results } = checkups(log, checks, now);
  const test = latest && calendarDay(now) - calendarDay(latest.at) <= 28 ? latest : undefined;
  const guided = rows.filter(
    (t): t is Extract<Attempt, { kind: 'rhythm' }> =>
      t.kind === 'rhythm' && t.mode === 'guide' && !!t.guidedFinish && (!test || t.at > test.at),
  );
  const a = guided[0];
  const fromTest = test ? paceStep(Math.floor(test.ppm / 20) * 20, test.hits < 2 ? -20 : 0) : 180;
  const pace = a?.pace ?? fromTest;
  const span = a?.span ?? (test && test.hits >= 2 ? 2 : 1);
  const lastCheck = results[0];
  const reinforce = !!lastCheck && lastCheck.hits < 2 && now - lastCheck.at < 7 * day;
  if (a && !a.right)
    return {
      pace: paceStep(pace, -20),
      span: Math.max(1, span - 1),
      why: 'La última respuesta se te escapó. Prueba una guía más pausada.',
    };
  if (reinforce)
    return {
      pace,
      span,
      why: 'En el repaso semanal faltó algún detalle. Mantén el ritmo y resume cada párrafo.',
    };
  const pair = guided.slice(0, 2);
  if (
    a &&
    pair.length === 2 &&
    pair[1].index !== a.index &&
    pair.every((t) => t.right && t.span === span && t.pace === pace)
  ) {
    if (span < 4)
      return {
        span: span + 1,
        pace,
        why: 'Acertaste en dos textos distintos con la misma guía. Prueba una palabra más por bloque.',
      };
    if (pace < 400)
      return {
        span,
        pace: paceStep(pace, 20),
        why: 'Dos textos distintos con acierto en bloques de cuatro. Prueba un poco más de ritmo.',
      };
  }
  return {
    span,
    pace,
    why: a
      ? 'Conserva este ajuste hasta acertar en dos textos distintos.'
      : test
        ? test.hits < 2
          ? 'La comprensión necesita un poco más de tiempo. Empieza palabra a palabra.'
          : 'Probemos bloques de dos a partir de tu última lectura medida.'
        : 'Vamos a conocer tu ritmo. Puedes ajustarlo mientras lees.',
  };
}
