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
};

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
};

export const academyLessons = [
  { lesson: blocks, exercise: 'rhythm', skill: 'Fluidez' },
  { lesson: attention, exercise: 'reading_test', skill: 'Atención' },
  { lesson: recall, exercise: 'freereading', skill: 'Memoria' },
] as const;

export function lessonAt(world: number, step: number): Lesson | undefined {
  if ((world === 1 && step === 8) || (world === 2 && step === 1)) return blocks;
  if (world === 1 && step === 11) return recall;
  if (world === 3 && step === 4) return attention;
}

export function lessonTime(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}
