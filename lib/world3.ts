import { shuffled } from './warmups';

export type Rule = 'Flecha central' | 'Palabra';
type Signal = { right: boolean; rule: Rule; center: boolean; flank: boolean; word: boolean };

// Balance both responses, and guarantee trials with misleading flankers even on a retry.
export function forestSignals(step: number, random = Math.random): Signal[] {
  const count = step === 2 ? 5 : step === 7 ? 6 : 8;
  const startRight = random() >= 0.5;
  const startWithWord = random() >= 0.5;
  return shuffled(count, random).map((i, index) => {
    const right = i % 2 === 0 ? startRight : !startRight;
    const useWord = step === 7 || (step === 11 && [0, 2, 3, 6].includes(index) === startWithWord);
    const conflict = i % 3 !== 2;
    const center = useWord && conflict ? !right : right;
    return {
      right,
      rule: useWord ? 'Palabra' : 'Flecha central',
      center,
      flank: useWord ? center : conflict ? !center : center,
      word: !useWord && conflict ? !right : right,
    };
  });
}

export function forestCodes(step: number, random = Math.random) {
  const first = step === 3;
  const targets = first ? ['C-17'] : ['BA-12', 'AB-21'];
  const labels = first
    ? [
        'C-17',
        'G-17',
        'C-71',
        'C-11',
        'C-17',
        'G-71',
        'C-77',
        'C-14',
        'C-17',
        'G-11',
        'C-12',
        'C-47',
      ]
    : [
        'BA-12',
        'AB-12',
        'AB-21',
        'BA-21',
        'BA-11',
        'AB-22',
        'BA-12',
        'AB-11',
        'BA-22',
        'BA-21',
        'AB-21',
        'AB-12',
        'BA-02',
        'AB-20',
        'AB-02',
      ];
  return { targets, labels: shuffled(labels.length, random).map((i) => labels[i]) };
}

export function exactCodes(labels: string[], targets: string[], selected: number[]) {
  const expected = labels.flatMap((s, i) => (targets.includes(s) ? [i] : []));
  return (
    expected.length > 0 &&
    expected.length === selected.length &&
    expected.every((i) => selected.includes(i))
  );
}

type Question = [
  prompt: string,
  correct: string,
  alternate: string,
  distractor: string,
  why: string,
];
type Reading = { text: string; questions: Question[] };
export const forestReadings: Partial<Record<number, Reading>> = {
  4: {
    text: 'Al cruzar el primer puente, Leire encontró una libreta. «Dos golpes en el bosque cada tarde», decía la primera página. Debajo, otra mano había añadido una precisión. En los días de lluvia solo se oía el primero. El segundo llegaba desde la cascada cinco segundos después del primero, siempre que el cauce estuviera bajo. Leire miró el agua. Las piedras del fondo se veían con claridad.',
    questions: [
      [
        '¿Qué se oía los días de lluvia?',
        'Solo el primer golpe',
        'Solo el segundo golpe',
        'Ambos golpes',
        'La anotación limita el segundo sonido a los días con el cauce bajo.',
      ],
      [
        '¿Qué medían los cinco segundos?',
        'La separación entre los golpes',
        'La duración de cada golpe',
        'La espera antes del primero',
        'El tiempo se cuenta desde que suena el primer golpe hasta que llega el segundo.',
      ],
    ],
  },
  9: {
    text: 'Registro BA-12 · Puente. A las seis, un martillo automático golpeó una placa de hierro. El guardabosques anotó que el mecanismo solo se activaba una vez al día.\n\nRegistro AB-21 · Cascada. Con el río bajo, la primera grabadora captó un segundo golpe cinco segundos más tarde. Una cámara enfocada hacia la placa no mostró otro movimiento del martillo. Al revisar el audio a menor velocidad, Leire distinguió un leve roce de madera antes del segundo golpe.',
    questions: [
      [
        '¿Qué dato procede del puente?',
        'La hora de activación',
        'El roce de madera',
        'El retraso del segundo sonido',
        'El guardabosques registró la activación a las seis en BA-12.',
      ],
      [
        '¿Qué explicación contradice la cámara?',
        'El martillo volvió a moverse',
        'Una pieza de madera rozó algo',
        'Se produjo un sonido en el bosque',
        'La cámara no vio un segundo movimiento del martillo. Solo muestra la placa.',
      ],
      [
        '¿Qué oyó Leire al ralentizar el audio?',
        'Un roce antes del segundo golpe',
        'Un roce justo después del segundo golpe',
        'Un roce cinco segundos antes del primero',
        'El orden es la pista. La madera roza algo antes de que suene el segundo golpe.',
      ],
    ],
  },
  12: {
    text: 'Tras la cascada, Leire encontró una canaleta y una pequeña rueda de madera. Una cuerda unía la placa del puente con una compuerta.\n\nHizo tres pruebas con el río bajo. Primero, soltó la cuerda. El martillo golpeó la placa y nada más ocurrió. Después, tiró de la cuerda con el martillo inmóvil. El agua llenó la canaleta, la rueda giró y, cinco segundos después del tirón, una pala golpeó una piedra. Por último, volvió a enganchar la cuerda. Esta vez sonaron los dos golpes.\n\nEn la rueda había una inscripción. «Si el agua cubre la piedra, el segundo aviso callará». Leire anotó esas palabras en una página aparte. Ninguna de sus pruebas había transcurrido con el río alto.',
    questions: [
      [
        '¿Qué aisló Leire al tirar de la cuerda?',
        'El efecto de la cuerda sin el martillo',
        'El efecto de la lluvia sin la rueda',
        'El sonido de la placa sin la cuerda',
        'La segunda prueba mantiene el martillo inmóvil mientras Leire tira de la cuerda.',
      ],
      [
        '¿Qué explica la demora del segundo golpe?',
        'El llenado de la canaleta y el giro de la rueda',
        'La repetición del golpe del martillo',
        'El tiempo que tarda Leire en cruzar el puente',
        'El agua mueve la rueda antes de que una pala choque con la piedra.',
      ],
      [
        '¿Qué indicio descarta que sea solo un eco de la placa?',
        'La pala golpeó la piedra sin sonar la placa',
        'Ambos sonidos se oyen con el río bajo',
        'El segundo golpe tarda cinco segundos',
        'Sin un golpe inicial en la placa tampoco puede haber un eco de ese golpe.',
      ],
      [
        '¿Qué queda por comprobar?',
        'Si al cubrir la piedra el segundo aviso se apaga',
        'Si la rueda gira cuando se tira de la cuerda',
        'Si la placa suena con la cuerda suelta',
        'La inscripción propone una explicación para el río alto. Las tres pruebas se hicieron con el cauce bajo.',
      ],
    ],
  },
};
