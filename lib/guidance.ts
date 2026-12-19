import { serials } from '../constants/serials';
import type { MascotKey } from '../components/ui/MascotChar';
import { calendarDay } from './activity';
import {
  serialWorlds,
  season,
  type Journal,
  type Recall,
  type Skill,
  type SerialWorld,
} from './serials';
import type { Attempt } from './training';

export const strategies = {
  detail: {
    guide: 'loci',
    activity: 'loci',
    label: 'los detalles',
    tip: 'Coloca cada dato en un lugar de la escena. Al volver, recorre esos lugares en el mismo orden.',
    goal: 'Asocia cada objeto a una parada antes de pasar a la siguiente.',
  },
  sequence: {
    guide: 'memo',
    activity: 'wordspan',
    label: 'el orden',
    tip: 'Imagina tres fotogramas. ¿Qué pasó primero, qué vino después y cómo terminó?',
    goal: 'Enlaza cada palabra con la siguiente y reconstruye la secuencia.',
  },
  main: {
    guide: 'calm',
    activity: 'freereading',
    label: 'la idea central',
    tip: 'Haz una pausa al final. ¿Cómo contarías lo que cambió en una sola frase?',
    goal: 'Cuenta la idea central en una frase antes de mirar el texto.',
  },
  inference: {
    guide: 'joy',
    activity: 'freereading',
    label: 'las inferencias',
    tip: 'Distingue lo que dice el texto de lo que supones. Busca una segunda pista antes de decidir.',
    goal: 'Al contar lo leído, explica qué dos pistas apoyan tu conclusión.',
  },
} as const;
type Signal = {
  skill: Skill;
  at: number;
  last: Recall['last'];
  previous?: Recall['last'];
  title: string;
  world: SerialWorld;
};
export function signals(
  journal: Journal | undefined,
  now: number,
  beforeToday = false,
  only?: SerialWorld,
) {
  const result: Signal[] = [];
  const today = calendarDay(now);
  for (const world of serialWorlds) {
    if (only && world !== only) continue;
    for (const [id, chapter] of Object.entries(season(journal, world).stories)) {
      const ep = serials[world].episodes[Number(id) - 1];
      if (!ep) continue;
      // The transfer case remains visible during the question. It is not a memory test.
      for (const i of [0, 1, 2]) {
        const answer = chapter.answers[i];
        if (!answer) continue;
        const at = answer.at ?? (answer.reviewed ? undefined : chapter.read);
        if (!at || !Number.isFinite(at) || at > now) continue;
        const prior = beforeToday && calendarDay(at) === today;
        const stamp = prior ? answer.previous?.at : at;
        const last = prior ? answer.previous?.last : answer.last;
        if (
          !stamp ||
          !last ||
          stamp > now ||
          today - calendarDay(stamp) > 21 ||
          (beforeToday && calendarDay(stamp) >= today)
        )
          continue;
        result.push({
          at: stamp,
          last,
          skill: ep.tasks[i].skill,
          title: ep.title,
          world,
          previous: prior ? undefined : answer.previous?.last,
        });
      }
    }
  }
  return result.sort((a, b) => b.at - a.at || a.world - b.world);
}

// Prefer a pattern over a single answer. Look at most four questions back for each skill.
export function priority(recent: Signal[], allowed?: Skill[]) {
  const candidates = (Object.keys(strategies) as Skill[])
    .filter((s) => !allowed || allowed.includes(s))
    .map((skill) => {
      const samples = recent.filter((a) => a.skill === skill).slice(0, 4);
      const weight = samples.reduce(
        (n, a, i) => n + (a.last === 'miss' ? 2 : a.last === 'hint' ? 1 : 0) * (4 - i),
        0,
      );
      return { skill, weight, samples, latest: samples[0] };
    })
    .filter((c) => c.latest && c.latest.last !== 'solo');
  return candidates.sort((a, b) => b.weight - a.weight || b.latest.at - a.latest.at)[0];
}
export function questionNote(last: Recall['last'] | undefined, right: boolean, assisted: boolean) {
  if (!last) return '';
  if (!right) return last === 'miss' ? 'Esta pista se te volvió a escapar. ' : '';
  if (assisted) return last === 'miss' ? 'Esta vez la encontraste al releer. ' : '';
  if (last === 'hint') return 'Antes releíste esta parte. Hoy la recordaste sin mirar. ';
  if (last === 'miss')
    return 'La vez anterior fallaste esta pregunta. Hoy la acertaste sin releer. ';
  return 'Volviste a recordarlo sin mirar. ';
}
export function storyLead(
  journal: Journal | undefined,
  world: SerialWorld,
  skills: Skill[],
  now: number,
) {
  const recent = signals(journal, now, false, world);
  const target = priority(recent, skills);
  if (!target) return;
  const info = strategies[target.skill];
  return {
    guide: info.guide,
    message:
      'En «' +
      target.latest.title +
      '» ' +
      (target.latest.last === 'hint' ? 'releíste para acertar. ' : 'se te escapó una pista. ') +
      'Hoy vamos a trabajar ' +
      info.label +
      '.',
    extra: info.tip,
  };
}
type Visual = Extract<Attempt, { kind: 'attention' | 'schulte' }>;
export function compareVisual(a: Visual, log: readonly Attempt[]) {
  const b = log
    .filter(
      (row): row is Visual =>
        row.at < a.at &&
        row.at > 0 &&
        calendarDay(a.at) - calendarDay(row.at) <= 21 &&
        (a.kind === 'schulte'
          ? row.kind === 'schulte' && row.direction === a.direction && row.size === a.size
          : row.kind === 'attention' &&
            a.mode === row.mode &&
            a.total === row.total &&
            a.level === row.level),
    )
    .sort((x, y) => y.at - x.at)[0];
  if (!b) return;
  if (a.kind === 'attention' && b.kind === 'attention') {
    if (a.hits > b.hits)
      return (
        'En este nivel pasaste de ' + b.hits + ' a ' + a.hits + ' aciertos de ' + a.total + '.'
      );
    if (a.hits === a.total && b.hits === a.hits)
      return 'Dos rondas perfectas seguidas en este nivel.';
  }
  if (a.kind === 'schulte' && b.kind === 'schulte') {
    if (a.errors === 1 && b.errors > 1)
      return 'Antes cometiste ' + b.errors + ' fallos. Esta vez, solo uno.';
    if (a.errors < b.errors)
      return 'En esta tabla pasaste de ' + b.errors + ' a ' + a.errors + ' fallos.';
    if (!a.errors && !b.errors && b.seconds - a.seconds >= 0.1)
      return (
        'Sin fallos en ambas tablas. Esta vez tardaste ' +
        (b.seconds - a.seconds).toFixed(1).replace('.', ',') +
        ' s menos.'
      );
  }
}
export type Advice = { guide: MascotKey; message: string; why: string; celebrate?: boolean };
export function focusAdvice(log: readonly Attempt[]): Advice {
  const a = log.find((row): row is Visual => row.kind === 'attention' || row.kind === 'schulte');
  if (!a)
    return {
      guide: 'focus',
      message: 'Empecemos con una sola consigna. Mira bien el objetivo antes de tocar.',
      why: 'Aún no hay una tabla o una ronda de atención en los últimos 21 días.',
    };
  const improvement = compareVisual(a, log);
  if (a.kind === 'schulte') {
    const order = ['ascendente', 'descendente', 'alterno'][a.direction];
    return {
      guide: 'focus',
      celebrate: !!improvement,
      message:
        improvement ??
        (a.errors
          ? 'En la última tabla hubo ' +
            a.errors +
            (a.errors === 1 ? ' fallo.' : ' fallos.') +
            ' Localiza el próximo número antes de tocar.'
          : 'Completaste la última tabla sin fallos. Mantén esa precisión al cambiar de ejercicio.'),
      why:
        'Última tabla de ' +
        a.size +
        ' × ' +
        a.size +
        ' en orden ' +
        order +
        '. Solo comparo tablas con el mismo tamaño y orden.',
    };
  }
  const center = a.mode === 'center';
  const tip = center
    ? a.centers > a.hits
      ? 'Recordaste el centro más veces que el conjunto. Sitúa el borde como si fuera un reloj.'
      : 'Fija primero la figura del centro. Después nombra la posición del objetivo.'
    : a.level === 0
      ? 'Descarta primero las figuras con otro número de puntas.'
      : 'Compara primero la abertura del aro y luego el punto.';
  return {
    guide: center ? 'calm' : 'focus',
    celebrate: !!improvement,
    message:
      improvement ??
      (a.hits === a.total
        ? 'Acertaste las ' + a.total + ' rondas. Prueba otra consigna con la misma calma.'
        : tip),
    why:
      (center ? 'Punto central' : 'Buscar figuras') +
      ' · Nivel ' +
      (a.level + 1) +
      ' · ' +
      a.hits +
      '/' +
      a.total +
      ' rondas completas' +
      (center ? ' · Centro ' + a.centers + '/' + a.total : '') +
      '. Solo comparo rondas del mismo tipo y nivel.',
  };
}
export function readingAdvice(log: readonly Attempt[]): Advice {
  const a = log.find((r) => r.kind === 'baseline' || r.kind === 'rhythm');
  if (!a)
    return {
      guide: 'swift',
      message: 'Lee como lo harías en casa. Primero vamos a conocer tu ritmo.',
      why: 'Aún no hay una lectura medida en los últimos 21 días.',
    };
  if (a.kind === 'baseline')
    return {
      guide: a.hits < 2 ? 'joy' : 'swift',
      message:
        a.hits < 2
          ? 'En la última lectura faltaron detalles. Haz una pausa al final de cada idea.'
          : 'Acertaste ' +
            a.hits +
            ' de 3. Conserva un ritmo que te permita resumir la idea central.',
      why:
        'Punto de partida · ' +
        a.ppm +
        ' palabras por minuto · ' +
        a.hits +
        '/3 respuestas correctas. El resultado depende del texto.',
    };
  const unique = new Set<number>();
  let correct = 0;
  for (const r of log) {
    if (r.kind !== 'rhythm' || unique.has(r.index)) continue;
    unique.add(r.index);
    if (r.right) correct++;
    if (unique.size === 3) break;
  }
  return {
    guide: 'swift',
    celebrate: correct === 3,
    message:
      correct === 3
        ? a.mode === 'guide' && a.span === 1
          ? 'Acertaste en tres textos distintos. Prueba con dos palabras por bloque y comprueba la idea al final.'
          : 'Acertaste en tres textos distintos. Mantén tu ritmo y resume el siguiente sin mirar.'
        : !a.right
          ? 'En el último texto se te escapó la respuesta. Haz una pausa al terminar cada frase.'
          : 'Acertaste la última pregunta. Antes de acelerar, intenta contar la idea en una frase.',
    why:
      'Ritmo de lectura · ' +
      correct +
      ' de ' +
      unique.size +
      '. Cuento el último intento de cada texto, hasta tres textos distintos.',
  };
}
export function memoryAdvice(recent: Signal[]): Advice {
  const target = priority(recent);
  if (target) {
    const info = strategies[target.skill];
    const count = target.samples.filter((r) => r.last !== 'solo').length;
    return {
      guide: info.guide,
      message: 'Vamos a trabajar ' + info.label + '. ' + info.tip,
      why:
        target.samples.length === 1
          ? 'En «' +
            target.latest.title +
            '» ' +
            (target.latest.last === 'hint'
              ? 'acertaste la pregunta sobre ' + info.label + ' al releer.'
              : 'te costó responder a la pregunta sobre ' + info.label + '.')
          : 'En ' +
            count +
            ' de ' +
            target.samples.length +
            ' preguntas sobre ' +
            info.label +
            ' necesitaste releer o corregir. La más reciente fue en «' +
            target.latest.title +
            '».',
    };
  }
  const recovered = recent.find((r) => r.last === 'solo' && r.previous && r.previous !== 'solo');
  if (recovered)
    return {
      guide: 'memo',
      celebrate: true,
      message:
        'En «' + recovered.title + '» recuperaste sin mirar una respuesta que antes te costó.',
      why: 'Comparé tus dos últimos intentos de esa misma pregunta. El caso práctico con el texto visible queda fuera.',
    };
  if (recent.length)
    return {
      guide: 'memo',
      message:
        'En «' +
        recent[0].title +
        '» acertaste sin releer. Ahora intenta reconstruir la escena en orden.',
      why: 'Me baso en tus respuestas más recientes de las historias, sin contar los casos con el texto visible.',
    };
  return {
    guide: 'memo',
    message: 'Convierte cada palabra en una imagen y haz que pase algo entre ellas.',
    why: 'Cuando termines un episodio, usaré tus respuestas para elegir qué practicar.',
  };
}
export function guidance(log: readonly Attempt[], journal: Journal | undefined, now: number) {
  const active = log
    .filter((a) => a.at > 0 && a.at <= now && calendarDay(now) - calendarDay(a.at) <= 21)
    .sort((a, b) => b.at - a.at);
  return [focusAdvice(active), readingAdvice(active), memoryAdvice(signals(journal, now))];
}
