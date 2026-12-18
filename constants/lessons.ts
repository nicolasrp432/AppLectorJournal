// Media is loaded only when the reader chooses a lesson. Use an app-relative
// public path or the HTTPS URL of the video file, not a hosting page.
export type Lesson = {
  title: string;
  guide: string;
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

export function lessonAt(world: number, step: number): Lesson | undefined {
  if ((world === 1 && step === 8) || (world === 2 && step === 1)) return blocks;
}

export function lessonTime(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}
