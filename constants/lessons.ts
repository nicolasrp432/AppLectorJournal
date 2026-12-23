import { course, modules, type CourseEntry, type ModuleId } from './course';
import type { CourseSlug, FilmSlug } from './courseScripts';
import { timing, type Cue } from './filmTiming';

// Media is loaded only when the reader chooses a lesson. Use an app-relative
// public path or the HTTPS URL of the video file, not a hosting page.
export type Lesson = {
  title: string;
  guide: string;
  artWorld: 1 | 2 | 3;
  goal?: string;
  seconds: number;
  src: string;
  poster?: string;
  captions?: string;
  transcript: string;
  chapters: { at: number; label: string }[];
  demo?: boolean;
  slug?: string;
  hook?: string;
  module?: ModuleId;
  // One line per moment of the film. Used to follow and seek.
  cues?: Cue[];
  check?: CourseEntry['check'];
  sources?: CourseEntry['sources'];
};

// Everything that comes with a film. The path is also the key of saved positions and
// favourites, so it never changes.
function film(slug: FilmSlug) {
  const { cues, chapters, seconds } = timing(slug);
  const src = '/clases/' + slug;
  return {
    cues,
    chapters,
    seconds,
    src: src + '.mp4',
    poster: src + '.jpg',
    captions: src + '.vtt',
    transcript: cues.map((c) => c.text).join('\n\n'),
  };
}

export const blocks: Lesson = {
  title: 'Lee por bloques',
  guide: 'Swift',
  artWorld: 2,
  goal: 'Sigue las palabras de dos en dos. Al final, intenta recordar un detalle sin volver a leer.',
  ...film('bloques-demo'),
  demo: true,
  slug: 'lee-por-bloques',
  module: 'bases',
  hook: 'Dos palabras en cada parada.',
  check: {
    question: 'Pierdes el hilo al leer por bloques. ¿Qué haces?',
    choices: ['Bajo el ritmo', 'Acelero', 'Leo más palabras por bloque'],
    correct: 0,
    why: 'El tamaño del bloque ayuda solo si sigues entendiendo la frase.',
  },
};

export const recall: Lesson = {
  title: 'Recuerda sin mirar',
  guide: 'Memo',
  artWorld: 1,
  goal: 'Practica el recuerdo activo. Cuando desaparezca la frase, intenta contarla con tus palabras.',
  ...film('recuerdo'),
  slug: 'recuerda-sin-mirar',
  module: 'mejor',
  hook: 'Lee, tapa y comprueba.',
  check: {
    question: 'Terminas un párrafo. ¿Qué te ayuda más a recordarlo?',
    choices: ['Leerlo otra vez enseguida', 'Contarlo sin mirar y comprobar', 'Copiarlo entero'],
    correct: 1,
    why: 'Intentar recordar te enseña qué falta. Después, vuelves solo a eso.',
  },
};

export const attention: Lesson = {
  title: 'Busca la excepción',
  guide: 'Calm',
  artWorld: 3,
  goal: 'Lee un horario y decide qué dato te sirve. Una sola palabra puede cambiar la respuesta.',
  ...film('atencion'),
  slug: 'busca-la-excepcion',
  module: 'bases',
  hook: 'Una palabra cambia el plan.',
  check: {
    question: '«Abre a las nueve, salvo los sábados.» ¿Qué indica «salvo»?',
    choices: [
      'Que los sábados siguen la misma regla',
      'Que los sábados son la excepción',
      'Que los sábados cierra',
    ],
    correct: 1,
    why: 'Salvo, excepto y aunque avisan de que la regla cambia.',
  },
};

// Short films outside the Academy. The first one opens a world; the others explain an
// exercise: how it works, where it comes from and what it is good for.
export const worldOpeners: Partial<Record<number, Lesson>> = {
  1: {
    title: 'El despertar',
    guide: 'Focus',
    artWorld: 1,
    goal: 'Qué vas a entrenar en este mundo y qué puedes esperar.',
    module: 'ojos',
    ...film('mundo-despertar'),
  },
};
export const exerciseFilms: Partial<Record<string, Lesson>> = {
  schulte: {
    title: 'La tabla de Schulte',
    guide: 'Focus',
    artWorld: 1,
    goal: 'De dónde viene, cómo se juega y qué no puede hacer por ti.',
    module: 'ojos',
    ...film('ej-schulte'),
    sources: [
      {
        label: 'Tabla de Schulte: origen atribuido',
        url: 'https://handwiki.org/wiki/Schulte_table',
      },
    ],
  },
  intruder: {
    title: 'El intruso',
    guide: 'Memo',
    artWorld: 1,
    goal: 'Un detalle cambia sin avisar. Comprueba si tu memoria se da cuenta.',
    module: 'mejor',
    ...film('ej-intruso'),
    sources: [
      {
        label: 'Loftus, Miller y Burns, 1978',
        url: 'https://faculty.kutztown.edu/rryan/classes/cog/resources/Loftus,%20Miller,%20&%20Burns%201978%20Post%20event%20misinformation%20effect.pdf',
      },
    ],
  },
};

type Item = {
  lesson: Lesson;
  exercise: string;
  skill: CourseEntry['skill'];
  module: ModuleId;
  slug: string;
};

function produced(slug: CourseSlug): Item {
  const { title, hook, guide, module, exercise, skill, check, sources } = course[slug];
  const lesson: Lesson = {
    ...film(slug),
    title,
    hook,
    guide,
    module,
    slug,
    check,
    sources,
    artWorld: 1,
    goal: hook,
  };
  return { lesson, exercise, skill, module, slug };
}
const item = (lesson: Lesson, exercise: string, skill: Item['skill']): Item => ({
  lesson,
  exercise,
  skill,
  module: lesson.module!,
  slug: lesson.slug!,
});

// The recommended order. Nothing is locked: a reader can start anywhere.
export const academyLessons: readonly Item[] = [
  produced('cuando-leer-sonaba'),
  produced('la-promesa'),
  produced('ojo-a-saltos'),
  produced('de-la-palabra-a-la-idea'),
  produced('que-es-leer-rapido'),
  produced('punto-de-partida'),
  produced('para-que-lees'),
  item(blocks, 'rhythm', 'Fluidez'),
  item(attention, 'reading_test', 'Atención'),
  produced('voz-interior'),
  produced('vuelve-atras'),
  item(recall, 'freereading', 'Memoria'),
  produced('repasa-antes'),
  produced('palacio-memoria'),
  produced('cambia-de-marcha'),
  produced('plan-cuatro-semanas'),
];
export const academyModules = (Object.keys(modules) as ModuleId[]).map((id) => ({
  id,
  ...modules[id],
  lessons: academyLessons.filter((l) => l.module === id),
}));
export const findLesson = (slug?: string) => academyLessons.find((l) => l.slug === slug);
export const nextLesson = (slug: string): Item | undefined =>
  academyLessons[academyLessons.findIndex((l) => l.slug === slug) + 1];

export function lessonAt(world: number, step: number): Lesson | undefined {
  if (step === 1 && worldOpeners[world]) return worldOpeners[world];
  if ((world === 1 && step === 8) || (world === 2 && step === 1)) return blocks;
  if (world === 1 && step === 11) return recall;
  if (world === 3 && step === 4) return attention;
}

export function lessonTime(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}
