import { course, modules, type CourseEntry, type ModuleId } from './course';
import type { CourseSlug, FilmSlug } from './courseScripts';
import filmFiles from './filmFiles.json';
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
  // The same film on Cloudflare. The player goes back to src if it does not answer.
  hosted?: string;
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

// Written by scripts/clases/subir.cjs. A film without an entry plays from src.
const films: Partial<Record<string, string>> = filmFiles;
const filmHost = 'https://lectorapp-videos.nicolasrp432.workers.dev/';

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
    hosted: films[slug] && filmHost + films[slug],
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

// Short films outside the Academy. The first one welcomes you to a world, beside its route
// and never as a step of it; the others explain an exercise: how it works, where it comes
// from and what it is good for.
export const worldOpeners: Partial<Record<number, Lesson>> = {
  1: {
    title: 'El despertar',
    guide: 'Focus',
    artWorld: 1,
    goal: 'Qué vas a entrenar en este mundo y qué puedes esperar.',
    module: 'ojos',
    ...film('mundo-despertar'),
  },
  2: {
    title: 'El ritmo',
    guide: 'Swift',
    artWorld: 2,
    goal: 'Por qué una pausa cambia lo que entiendes, y qué practicarás aquí.',
    module: 'bases',
    ...film('mundo-ritmo'),
    sources: [
      {
        label: 'Rayner y otros, 2016: velocidad y comprensión',
        url: 'https://journals.sagepub.com/doi/pdf/10.1177/1529100615623267',
      },
    ],
  },
  3: {
    title: 'La concentración',
    guide: 'Focus',
    artWorld: 3,
    goal: 'Atender es dejar fuera casi todo. Qué harás en este mundo con esa idea.',
    module: 'mejor',
    ...film('mundo-concentracion'),
    sources: [
      {
        label: 'Atención selectiva: el experimento de Cherry, 1953',
        url: 'https://pressbooks.cuny.edu/sensationandperception/chapter/selective-attention/',
      },
    ],
  },
  4: {
    title: 'Las conexiones',
    guide: 'Memo',
    artWorld: 2,
    goal: 'Se recuerda lo que se entiende. Un tablero de ajedrez lo demuestra.',
    module: 'origen',
    ...film('mundo-conexiones'),
    sources: [
      {
        label: 'Simon y Chase, 1973: habilidad en ajedrez',
        url: 'https://www.gwern.net/doc/psychology/chess/1973-simon.pdf',
      },
    ],
  },
  6: {
    title: 'El dominio',
    guide: 'Joy',
    artWorld: 3,
    goal: 'Cómo comprueban una página quienes viven de verificarla.',
    module: 'maximo',
    ...film('mundo-dominio'),
    sources: [
      {
        label: 'Stanford, 2017: verificadores, historiadores y estudiantes',
        url: 'https://news.stanford.edu/stories/2017/10/fact-checkers-outperform-historians-evaluating-online-information',
      },
    ],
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
  shapes: {
    title: 'Buscar figuras',
    guide: 'Focus',
    artWorld: 1,
    goal: 'Por qué unas figuras saltan a la vista y otras te obligan a comparar.',
    module: 'ojos',
    ...film('ej-figuras'),
    sources: [
      {
        label: 'Teoría de la integración de rasgos: Treisman y Gelade, 1980',
        url: 'https://en.wikipedia.org/wiki/Feature_integration',
      },
    ],
  },
  switch: {
    title: 'Cambio de regla',
    guide: 'Focus',
    artWorld: 1,
    goal: 'Cambiar de tarea cuesta. De dónde sale la prueba y cómo se juega.',
    module: 'ojos',
    ...film('ej-cambio-de-regla'),
    sources: [
      {
        label: 'Cambio de tarea: Jersild, 1927, y Rogers y Monsell, 1995',
        url: 'https://en.wikipedia.org/wiki/Task_switching_(psychology)',
      },
    ],
  },
  center: {
    title: 'Punto central',
    guide: 'Calm',
    artWorld: 1,
    goal: 'Mover la atención sin mover los ojos, y el límite que tiene.',
    module: 'ojos',
    ...film('ej-punto-central'),
    sources: [
      { label: 'Tarea de Posner, 1980', url: 'https://en.wikipedia.org/wiki/Posner_cueing_task' },
    ],
  },
  radar: {
    title: 'Radar del puerto',
    guide: 'Focus',
    artWorld: 1,
    goal: 'El reloj que inventaron para los operadores de radar y cómo buscar por filas.',
    module: 'ojos',
    ...film('ej-radar'),
    sources: [
      { label: 'Reloj de Mackworth, 1948', url: 'https://en.wikipedia.org/wiki/Mackworth_Clock' },
    ],
  },
  focus_circle: {
    title: 'Pausa de enfoque',
    guide: 'Calm',
    artWorld: 1,
    goal: 'Qué se ha medido sobre parar un momento y qué puedes esperar tú.',
    module: 'bases',
    ...film('ej-pausa'),
    sources: [
      {
        label: 'Mrazek y otros, 2013: atención plena y lectura',
        url: 'https://news.ucsb.edu/2013/013489/mindfulness-improves-reading-ability-working-memory-and-task-focus-say-uc-santa-barbara',
      },
    ],
  },
  rhythm: {
    title: 'Ritmo de lectura',
    guide: 'Swift',
    artWorld: 1,
    goal: 'La máquina que prometía lectores rápidos y para qué sirve el ritmo.',
    module: 'bases',
    ...film('ej-ritmo'),
    sources: [
      {
        label: 'Taquistoscopio en las escuelas',
        url: 'https://en.wikipedia.org/wiki/Tachistoscope',
      },
      {
        label: 'Rayner y otros, 2016: velocidad y comprensión',
        url: 'https://journals.sagepub.com/doi/pdf/10.1177/1529100615623267',
      },
    ],
  },
  reading_test: {
    title: 'Ritmo y detalle',
    guide: 'Swift',
    artWorld: 1,
    goal: 'Guardas el sentido y pierdes las palabras exactas. Qué hacer con los datos.',
    module: 'bases',
    ...film('ej-ritmo-y-detalle'),
    sources: [
      {
        label: 'Sachs, 1967: memoria del sentido y de la forma',
        url: 'https://link.springer.com/article/10.3758/BF03208784',
      },
    ],
  },
  comprehension: {
    title: 'Comprensión',
    guide: 'Joy',
    artWorld: 1,
    goal: 'Un texto que nadie entiende hasta que sabe de qué trata.',
    module: 'bases',
    ...film('ej-comprension'),
    sources: [{ label: 'Bransford y Johnson, 1972', url: 'https://memlab.yale.edu/node/19' }],
  },
  tray: {
    title: 'La bandeja',
    guide: 'Memo',
    artWorld: 1,
    goal: 'El juego que salió de una novela y cómo mirar para recordar.',
    module: 'mejor',
    ...film('ej-bandeja'),
    sources: [
      {
        label: 'El juego de Kim: novela y uso en los exploradores',
        url: 'https://en.wikipedia.org/wiki/Kim%27s_Game',
      },
    ],
  },
  wordspan: {
    title: 'Cadena de palabras',
    guide: 'Memo',
    artWorld: 1,
    goal: 'Dos grupos, las mismas listas y una historia de diferencia.',
    module: 'mejor',
    ...film('ej-cadena'),
    sources: [
      { label: 'Bower y Clark, 1969', url: 'https://link.springer.com/article/10.3758/BF03332778' },
    ],
  },
  boss: {
    title: 'Reto combinado',
    guide: 'Joy',
    artWorld: 1,
    goal: 'Por qué mezclar tareas se siente peor y suele enseñar más.',
    module: 'maximo',
    ...film('ej-reto-combinado'),
    sources: [
      {
        label: 'Taylor y Rohrer, 2010: práctica mezclada',
        url: 'https://digitalcommons.usf.edu/psy_facpub/1760/',
      },
    ],
  },
  panaderia: {
    title: 'La cola del sábado',
    guide: 'Joy',
    artWorld: 1,
    goal: 'Cómo encontrar el punto donde algo deja de avanzar.',
    module: 'origen',
    ...film('ej-panaderia'),
    sources: [
      {
        label: 'La meta, de Goldratt: la excursión y el cuello de botella',
        url: 'https://www.slate.com/articles/business/operations/2012/06/the_goal_eli_goldratt_s_gripping_thriller_about_operations_theory_.html',
      },
    ],
  },
  audio: {
    title: 'El último ferry',
    guide: 'Memo',
    artWorld: 1,
    goal: 'Una cosa es cuándo pasó y otra cuándo te enteras.',
    module: 'ojos',
    ...film('ej-ferry'),
    sources: [
      {
        label: 'Fábula y trama en el formalismo ruso',
        url: 'https://en.wikipedia.org/wiki/Fabula_and_syuzhet',
      },
    ],
  },
  butacas: {
    title: 'Las butacas vacías',
    guide: 'Joy',
    artWorld: 1,
    goal: 'Una encuesta enorme que se equivocó porque faltaba gente.',
    module: 'maximo',
    ...film('ej-butacas'),
    sources: [
      {
        label: 'La encuesta de 1936: cifras',
        url: 'https://en.wikipedia.org/wiki/The_Literary_Digest',
      },
      {
        label: 'Squire, 1988: por qué falló',
        url: 'https://www.cambridge.org/core/journals/social-science-history/article/president-landon-and-the-1936-literary-digest-poll/E360C38884D77AA8D71555E7AB6B822C',
      },
    ],
  },
  tazas: {
    title: 'Doce tazas rotas',
    guide: 'Focus',
    artWorld: 1,
    goal: 'Por qué un número suelto engaña y cómo compararlo.',
    module: 'origen',
    ...film('ej-tazas'),
    sources: [
      {
        label: 'Gigerenzer y Hoffrage, 1995, resumen de 1999',
        url: 'https://pure.mpg.de/pubman/item/item_2102742_6/component/file_2102741/GG_Overcoming_1999.pdf',
      },
    ],
  },
  terraza: {
    title: 'La mesa de la azotea',
    guide: 'Joy',
    artWorld: 1,
    goal: 'Lo que hace falta no siempre asegura algo.',
    module: 'mejor',
    ...film('ej-azotea'),
    sources: [
      {
        label: 'Tarea de selección de Wason, 1966',
        url: 'https://en.wikipedia.org/wiki/Wason_test',
      },
    ],
  },
  zumbido: {
    title: 'El invitado invisible',
    guide: 'Focus',
    artWorld: 1,
    goal: 'Cambiar una sola cosa para saber qué causó qué.',
    module: 'bases',
    ...film('ej-zumbido'),
    sources: [
      {
        label: 'La prueba de Lind y sus dudas',
        url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3536506',
      },
    ],
  },
  maleta: {
    title: 'El traje de boda',
    guide: 'Memo',
    artWorld: 1,
    goal: 'Tachar lo que no cumple hasta que quede una opción.',
    module: 'maximo',
    ...film('ej-traje'),
    sources: [
      {
        label: 'George Boole y Las leyes del pensamiento, 1854',
        url: 'https://plato.stanford.edu/entries/Boole',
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
  if ((world === 1 && step === 8) || (world === 2 && step === 1)) return blocks;
  if (world === 1 && step === 11) return recall;
  if (world === 3 && step === 4) return attention;
}

export function lessonTime(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}
