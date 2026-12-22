import { course, modules, type CourseEntry, type ModuleId } from './course';
import { courseScripts, timing, type CourseSlug, type Cue } from './courseScripts';

// Media is loaded only when the reader chooses a lesson. Use an app-relative
// public path or the HTTPS URL of the video file, not a hosting page.
export type Lesson = {
  title: string;
  guide: string;
  artWorld: 1 | 2 | 3;
  silent?: boolean;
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
  // One line per moment of the film. Used to follow, seek and narrate.
  cues?: Cue[];
  check?: CourseEntry['check'];
  sources?: CourseEntry['sources'];
};

// The first three films keep their paths: saved positions and favourites use them as keys.
const spoken = (chapters: Lesson['chapters'], transcript: string): Cue[] =>
  transcript.split('\n\n').map((text, i) => ({ at: chapters[i].at, text }));

export const blocks: Lesson = {
  title: 'Lee por bloques',
  guide: 'Swift',
  artWorld: 2,
  silent: true,
  goal: 'Sigue las palabras de dos en dos. Al final, intenta recordar un detalle sin volver a leer.',
  seconds: 24,
  src: '/clases/bloques-demo.mp4',
  poster: '/clases/bloques-demo.jpg',
  demo: true,
  chapters: [
    { at: 0, label: 'La técnica' },
    { at: 4, label: 'Sigue la guía' },
    { at: 12, label: 'Recuerda' },
    { at: 18, label: 'Comprueba' },
  ],
  transcript:
    'Prueba con dos palabras cada vez que avance la guía.\n\nEl tren / cruzó lentamente / el puente / al amanecer.\n\nSin volver al texto, ¿cuándo cruzó el puente?\n\nAl amanecer. ¿Perdiste el hilo? Baja el ritmo y prueba con otra frase.',
  slug: 'lee-por-bloques',
  module: 'bases',
  hook: 'Dos palabras en cada parada.',
  get cues() {
    return spoken(this.chapters, this.transcript);
  },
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
  silent: true,
  goal: 'Practica el recuerdo activo. Cuando desaparezca la frase, intenta contarla con tus palabras.',
  seconds: 36,
  src: '/clases/recuerdo.mp4',
  poster: '/clases/recuerdo.jpg',
  chapters: [
    { at: 0, label: 'La técnica' },
    { at: 5, label: 'Lee una vez' },
    { at: 13, label: 'Sin mirar' },
    { at: 23, label: 'Comprueba' },
    { at: 29, label: 'Tu turno' },
  ],
  transcript:
    'Lee, tapa y comprueba.\n\nLee una vez. Al caer la tarde, Nora guardó la brújula bajo el banco del muelle.\n\nDilo sin mirar. ¿Qué guardó Nora? ¿Dónde lo dejó?\n\nComprueba. Una brújula, bajo el banco del muelle. ¿Recordaste los dos detalles?\n\nAhora te toca. Al terminar un párrafo, aparta la vista. Cuéntalo con tus palabras y vuelve a leer lo que te faltó.',
  slug: 'recuerda-sin-mirar',
  module: 'mejor',
  hook: 'Lee, tapa y comprueba.',
  get cues() {
    return spoken(this.chapters, this.transcript);
  },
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
  silent: true,
  goal: 'Lee un horario y decide qué dato te sirve. Una sola palabra puede cambiar la respuesta.',
  seconds: 35,
  src: '/clases/atencion.mp4',
  poster: '/clases/atencion.jpg',
  chapters: [
    { at: 0, label: 'La técnica' },
    { at: 5, label: 'El objetivo' },
    { at: 12, label: 'Lee el aviso' },
    { at: 21, label: 'Comprueba' },
    { at: 28, label: 'Tu turno' },
  ],
  transcript:
    'Busca la excepción. Una palabra cambia el plan.\n\nDefine tu objetivo. Es sábado. ¿A qué hora abre la biblioteca?\n\nLee el aviso. La biblioteca abre a las nueve, salvo los sábados, que abre a las once.\n\nComprueba. Salvo los sábados. Ese día abre a las once. «Salvo» indica que la regla de las nueve cambia.\n\nAhora te toca. Cuando veas un número, piensa en lo que indica. ¿A qué se refiere?',
  slug: 'busca-la-excepcion',
  module: 'bases',
  hook: 'Una palabra cambia el plan.',
  get cues() {
    return spoken(this.chapters, this.transcript);
  },
  check: {
    question: '«Abre a las nueve, salvo los sábados.» ¿Qué indica «salvo»?',
    choices: ['Que los sábados siguen la misma regla', 'Que los sábados son la excepción', 'Que los sábados cierra'],
    correct: 1,
    why: 'Salvo, excepto y aunque avisan de que la regla cambia.',
  },
};

type Item = { lesson: Lesson; exercise: string; skill: CourseEntry['skill']; module: ModuleId; slug: string };

function produced(slug: CourseSlug): Item {
  const { title, hook, guide, module, exercise, skill, check, sources } = course[slug];
  const { cues, chapters, seconds } = timing(slug);
  const src = '/clases/' + slug;
  const lesson: Lesson = {
    title,
    hook,
    guide,
    module,
    slug,
    check,
    sources,
    cues,
    chapters,
    seconds,
    artWorld: 1,
    silent: true,
    goal: hook,
    src: src + '.mp4',
    poster: src + '.jpg',
    captions: src + '.vtt',
    transcript: cues.map((c) => c.text).join('\n\n'),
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
