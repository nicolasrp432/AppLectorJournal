import type { CourseSlug } from './courseScripts';

export const modules = {
  origen: { title: 'De dónde venimos', note: 'La historia de leer, sin mitos.', tone: 'origen' },
  ojos: { title: 'Cómo lees', note: 'Qué hacen tus ojos y tu cabeza.', tone: 'ojos' },
  bases: { title: 'Tus bases', note: 'Mide, elige un propósito y practica.', tone: 'bases' },
  mejor: { title: 'Leer mejor', note: 'Comprende más y recuerda sin mirar.', tone: 'mejor' },
  maximo: { title: 'Hasta el máximo', note: 'Repaso, memoria y un plan propio.', tone: 'maximo' },
} as const;
export type ModuleId = keyof typeof modules;

// The same two colours open the film and its card in the app.
export const moduleTones: Record<ModuleId, { deep: string; accent: string; glow: string; soft: string }> = {
  origen: { deep: '#2B1A15', accent: '#FFBE8F', glow: '#A3482B', soft: '#FBE9DC' },
  ojos: { deep: '#0D2733', accent: '#8FDCFF', glow: '#1C6B86', soft: '#DDF0F7' },
  bases: { deep: '#0D2B23', accent: '#D7FF3F', glow: '#1F6B52', soft: '#E6F2D3' },
  mejor: { deep: '#231A3D', accent: '#D3BCFF', glow: '#5B3FA6', soft: '#ECE5FA' },
  maximo: { deep: '#331320', accent: '#FFA9B8', glow: '#96324F', soft: '#FBE3E8' },
};

type Guide = 'Focus' | 'Calm' | 'Joy' | 'Swift' | 'Memo' | 'Loci';
type Check = { question: string; choices: readonly string[]; correct: number; why: string };
type Source = { label: string; url: string };
export type CourseEntry = {
  title: string;
  hook: string;
  module: ModuleId;
  guide: Guide;
  exercise: string;
  skill: 'Fluidez' | 'Atención' | 'Memoria' | 'Comprensión';
  check: Check;
  sources?: readonly Source[];
};

const rayner: Source = {
  label: 'Rayner y otros, 2016. So Much to Read, So Little Time',
  url: 'https://journals.sagepub.com/doi/pdf/10.1177/1529100615623267',
};
const saenger: Source = {
  label: 'Paul Saenger, 1997. Space Between Words',
  url: 'https://www.sup.org/books/cite/?id=683',
};
const brysbaert: Source = {
  label: 'Brysbaert, 2019. Revisión de 190 estudios, resumida por la BPS',
  url: 'https://www.bps.org.uk/research-digest/most-comprehensive-review-date-finds-average-persons-reading-speed-slower',
};

export const course: Record<CourseSlug, CourseEntry> = {
  'cuando-leer-sonaba': {
    title: 'Cuando leer sonaba',
    hook: 'Cómo un hueco en blanco cambió la lectura.',
    module: 'origen',
    guide: 'Memo',
    exercise: 'reading',
    skill: 'Fluidez',
    sources: [saenger],
    check: {
      question: '¿Qué ayudó a extender la lectura en silencio?',
      choices: ['Separar las palabras con espacios', 'Escribir con letras más grandes', 'Leer más deprisa'],
      correct: 0,
      why: 'Con las palabras separadas ya no hacía falta pronunciar para encontrarlas.',
    },
  },
  'la-promesa': {
    title: 'La promesa de leer rápido',
    hook: 'De dónde sale y qué parte es verdad.',
    module: 'origen',
    guide: 'Swift',
    exercise: 'rhythm',
    skill: 'Fluidez',
    sources: [rayner, { label: 'Evelyn Wood, biografía', url: 'https://en.wikipedia.org/wiki/Evelyn_Wood_(teacher)' }],
    check: {
      question: '¿Qué concluyó la revisión de 2016?',
      choices: ['Que cualquiera puede llegar a mil palabras por minuto', 'Que al acelerar mucho se entiende menos', 'Que leer rápido depende de mover bien los ojos'],
      correct: 1,
      why: 'Velocidad y comprensión se intercambian. Se avanza con lectura, vocabulario y método.',
    },
  },
  'ojo-a-saltos': {
    title: 'Tu ojo lee a saltos',
    hook: 'Una página, a cámara lenta.',
    module: 'ojos',
    guide: 'Focus',
    exercise: 'center',
    skill: 'Atención',
    sources: [rayner],
    check: {
      question: '¿Cuándo ves las letras con nitidez?',
      choices: ['Mientras el ojo se mueve', 'En cada parada', 'Al mirar la página entera'],
      correct: 1,
      why: 'La información entra durante las paradas, y solo una zona pequeña es nítida.',
    },
  },
  'de-la-palabra-a-la-idea': {
    title: 'De la palabra a la idea',
    hook: 'Lo que pones tú al leer.',
    module: 'ojos',
    guide: 'Memo',
    exercise: 'comprehension',
    skill: 'Comprensión',
    sources: [rayner],
    check: {
      question: 'Marta cierra la ventana y busca el paraguas. ¿Quién dice que lloverá?',
      choices: ['Lo dice el texto', 'Lo deduces tú con lo que ya sabes', 'Nadie puede saberlo'],
      correct: 1,
      why: 'El texto da pistas y tú construyes la escena. Eso es comprender.',
    },
  },
  'que-es-leer-rapido': {
    title: 'Qué significa leer rápido',
    hook: 'Los números, con cuidado.',
    module: 'ojos',
    guide: 'Swift',
    exercise: 'rhythm',
    skill: 'Fluidez',
    sources: [brysbaert, rayner],
    check: {
      question: '¿Cuál es una buena meta?',
      choices: ['Superar la media en cualquier texto', 'Leer siempre a la misma velocidad', 'Ir deprisa sin perder lo que buscas'],
      correct: 2,
      why: 'La media no es una nota. El ritmo adecuado cambia con el texto y con tu propósito.',
    },
  },
  'punto-de-partida': {
    title: 'Mide tu punto de partida',
    hook: 'Dos datos bastan.',
    module: 'bases',
    guide: 'Swift',
    exercise: 'baseline',
    skill: 'Fluidez',
    check: {
      question: 'Lees 300 palabras en 90 segundos. ¿Cuál es tu ritmo?',
      choices: ['200 palabras por minuto', '270 palabras por minuto', '300 palabras por minuto'],
      correct: 0,
      why: 'Noventa segundos son un minuto y medio. 300 dividido entre 1,5 son 200.',
    },
  },
  'para-que-lees': {
    title: 'Decide para qué lees',
    hook: 'La pregunta que casi nadie se hace.',
    module: 'bases',
    guide: 'Joy',
    exercise: 'reading_test',
    skill: 'Comprensión',
    check: {
      question: 'Quieres la idea general de un artículo. ¿Qué haces primero?',
      choices: ['Leerlo entero a toda velocidad', 'Mirar título, apartados y primeras frases', 'Buscar un número concreto'],
      correct: 1,
      why: 'Explorar te dice qué partes merecen una lectura completa.',
    },
  },
  'voz-interior': {
    title: 'La voz interior ayuda',
    hook: 'No hace falta silenciarla.',
    module: 'mejor',
    guide: 'Calm',
    exercise: 'freereading',
    skill: 'Comprensión',
    sources: [rayner],
    check: {
      question: '¿Qué conviene hacer con la voz interior en un texto difícil?',
      choices: ['Usarla a propósito', 'Eliminarla', 'Taparla con música'],
      correct: 0,
      why: 'Aporta pausa, tono y orden. Suprimirla suele empeorar la comprensión.',
    },
  },
  'vuelve-atras': {
    title: 'Vuelve atrás con intención',
    hook: 'Releer no es fallar.',
    module: 'mejor',
    guide: 'Focus',
    exercise: 'intruder',
    skill: 'Comprensión',
    sources: [rayner],
    check: {
      question: 'Te has distraído a mitad de página. ¿A dónde vuelves?',
      choices: ['Al principio del capítulo', 'Al último punto que recuerdas', 'A ningún sitio, sigues adelante'],
      correct: 1,
      why: 'Un salto corto al último punto claro basta para retomar el hilo.',
    },
  },
  'repasa-antes': {
    title: 'Repasa antes de olvidar',
    hook: 'Poco, y en varios días.',
    module: 'maximo',
    guide: 'Memo',
    exercise: 'wordspan',
    skill: 'Memoria',
    sources: [{ label: 'Roediger y Karpicke, 2006. Test-Enhanced Learning', url: 'https://doi.org/10.1111/j.1467-9280.2006.01693.x' }],
    check: {
      question: '¿Qué ayuda más a recordar dentro de una semana?',
      choices: ['Releer varias veces hoy', 'Subrayar más', 'Intentar recordarlo sin mirar, en días distintos'],
      correct: 2,
      why: 'El esfuerzo de recordar refuerza lo leído. Repartirlo lo hace durar.',
    },
  },
  'palacio-memoria': {
    title: 'Construye un palacio',
    hook: 'Una técnica antigua para hoy.',
    module: 'maximo',
    guide: 'Loci',
    exercise: 'loci',
    skill: 'Memoria',
    check: {
      question: '¿Para qué sirve mejor el palacio de la memoria?',
      choices: ['Para entender un argumento complejo', 'Para recordar listas y esquemas en orden', 'Para leer más rápido'],
      correct: 1,
      why: 'El recorrido conserva el orden. Para entender un argumento, toca leer despacio.',
    },
  },
  'cambia-de-marcha': {
    title: 'Cambia de marcha',
    hook: 'Quien lee bien no va siempre igual.',
    module: 'maximo',
    guide: 'Swift',
    exercise: 'switch',
    skill: 'Fluidez',
    check: {
      question: 'No puedes contar lo que acabas de leer. ¿Qué haces?',
      choices: ['Bajo una marcha', 'Subo una marcha', 'Sigo igual'],
      correct: 0,
      why: 'Si pierdes el hilo, frena, vuelve al último punto claro y sigue.',
    },
  },
  'plan-cuatro-semanas': {
    title: 'Tu plan de cuatro semanas',
    hook: 'Diez minutos al día.',
    module: 'maximo',
    guide: 'Focus',
    exercise: 'boss',
    skill: 'Memoria',
    check: {
      question: 'Un día no practicas. ¿Qué haces al siguiente?',
      choices: ['El doble', 'Lo de siempre', 'Empezar de cero'],
      correct: 1,
      why: 'Compensar cansa y rompe el hábito. Vuelve y sigue con tu plan.',
    },
  },
};
