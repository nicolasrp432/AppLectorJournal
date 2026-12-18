import type { MascotKey } from '../ui/MascotChar';
import type { Icon } from './ui';
import { coastChapters } from '../../lib/coastChallenges';
type Step = {
  title: string;
  short: string;
  guide: MascotKey;
  icon: Icon;
  skill: string;
  goal: string;
  minutes: number;
  exercise?: string;
};
export const coastSteps: Step[] = [
  {
    title: 'Punto de partida',
    short: 'Empieza aquí',
    guide: 'swift',
    icon: 'timer-outline',
    skill: 'Lectura',
    goal: 'Lee a tu ritmo y responde tres preguntas. Usaremos tu tiempo y tus aciertos para orientar la práctica.',
    minutes: 3,
    exercise: 'baseline',
  },
  {
    title: 'Tabla de Schulte',
    short: 'Schulte',
    guide: 'focus',
    icon: 'grid-outline',
    skill: 'Atención',
    goal: 'Busca los números del 1 al 9 en orden. Completa una tabla sin fallos, a tu ritmo.',
    minutes: 1,
    exercise: 'schulte',
  },
  {
    title: 'Buscar figuras',
    short: 'Buscar figuras',
    guide: 'focus',
    icon: 'shapes',
    skill: 'Atención',
    goal: 'Encuentra la única figura igual al modelo. Acierta al menos cuatro de las cinco rondas.',
    minutes: 1,
    exercise: 'shapes',
  },
  {
    title: 'Ritmo de lectura',
    short: 'Tu ritmo',
    guide: 'swift',
    icon: 'book-outline',
    skill: 'Fluidez',
    goal: 'Ajusta el ritmo de la guía y responde bien a la pregunta sobre el texto. No hay prisa.',
    minutes: 2,
    exercise: 'rhythm',
  },
  {
    title: 'El cofre del faro',
    short: 'Abrir cofre',
    guide: 'joy',
    icon: 'gift-outline',
    skill: 'Recompensa',
    goal: 'Has completado el primer tramo de la costa. Abre el cofre para descubrir tu primera insignia.',
    minutes: 0,
  },
  {
    title: 'Punto central',
    short: 'Punto central',
    guide: 'calm',
    icon: 'locate-outline',
    skill: 'Concentración',
    goal: 'Recuerda la figura central y dónde apareció el objetivo. Acierta ambas cosas en tres de cinco rondas.',
    minutes: 1,
    exercise: 'center',
  },
  {
    title: 'Schulte inversa',
    short: 'Del 9 al 1',
    guide: 'focus',
    icon: 'grid-outline',
    skill: 'Atención',
    goal: 'Cambia de sentido. Empieza por el 9 y llega al 1 sin fallos.',
    minutes: 1,
    exercise: 'schulte',
  },
  {
    title: 'Leer por bloques',
    short: 'Por bloques',
    guide: 'swift',
    icon: 'reorder-three-outline',
    skill: 'Fluidez',
    goal: 'Sigue la guía hasta el final con dos o más palabras por paso. Después, acierta la pregunta.',
    minutes: 2,
    exercise: 'rhythm',
  },
  ...[9, 10, 11, 12].map((n, i) => {
    const c = coastChapters[n]!;
    return {
      title: c.title,
      short: ['La caja', 'El reloj', 'Recordar', 'El desenlace'][i],
      guide: c.guide,
      icon: (['cube-outline', 'time-outline', 'layers-outline', 'trophy-outline'] as const)[i],
      skill: c.skill,
      goal: [
        'Explora el faro con Leire. Reconstruye sus movimientos y acierta dos de tres preguntas. Volveremos a esta historia en 24 horas.',
        'Contrasta las pistas del puerto. Necesitas dos aciertos en tres preguntas.',
        'Sin releer el relato del faro, recupera al menos dos de las tres pistas.',
        'Resuelve el misterio de la bahía. Une las pistas y acierta las tres preguntas del desafío final.',
      ][i],
      minutes: [3, 2, 2, 4][i],
    };
  }),
];
