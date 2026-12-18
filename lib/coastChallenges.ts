import { shuffled } from './warmups';

type Question = {
  prompt: string;
  // Canonical option indices make scoring independent of the shuffled display order.
  choices: [string, string, string];
  solution: [number] | [number, number, number];
  explanation: string;
};

export type CoastChapter = {
  skill: string;
  title: string;
  guide: 'memo' | 'joy' | 'boss';
  instruction: string;
  passage?: string;
  questions: [Question, Question, Question];
  minimum: number;
  success: string;
  retry: string;
};

export const coastChapters: Record<number, CoastChapter | undefined> = {
  9: {
    skill: 'Memoria',
    title: 'La caja del faro',
    guide: 'memo',
    instruction:
      'Imagina el recorrido de Leire. Al terminar, ocultaré la historia para que reconstruyas la escena.',
    passage:
      'El archivo de Bermeo acababa de recibir una colección de fotografías. Leire abrió una caja atada con un cordón azul. Dentro había una placa de vidrio con una imagen de la bahía al anochecer. Dos puntos blancos flotaban sobre el agua. Al pie, alguien había escrito a lápiz «Mis hijas, de camino a casa».\n\nAl día siguiente, Leire subió al faro. Primero contó los peldaños de la torre. Luego midió la ventana y, por último, dibujó la bahía.\n\nAl guardar el dibujo, notó un bulto bajo el forro de la caja. Era un sobre cerrado con un sello de cera en forma de hoja.',
    questions: [
      {
        prompt: '¿En qué orden hizo Leire estas tres cosas?',
        choices: ['Dibujó la bahía', 'Contó los peldaños', 'Midió la ventana'],
        solution: [1, 2, 0],
        explanation:
          'Recorre la torre de abajo arriba. Leire contó al subir, midió al llegar y dibujó la vista al final.',
      },
      {
        prompt: '¿Sobre qué material estaba la fotografía?',
        choices: ['Una hoja de papel', 'Una placa de vidrio', 'Una lámina de metal'],
        solution: [1],
        explanation:
          'El archivo recibió la imagen en una placa de vidrio. El dibujo de Leire llegó después.',
      },
      {
        prompt: '¿Qué encontró Leire bajo el forro?',
        choices: ['Un sobre cerrado', 'Un retrato pequeño', 'Una llave oxidada'],
        solution: [0],
        explanation: 'Leire notó un bulto al guardar el dibujo. Bajo el forro descubrió el sobre.',
      },
    ],
    minimum: 2,
    success:
      'Guarda esta escena en la memoria. Más adelante volveremos a la caja antes de abrir el sobre.',
    retry: 'Al releer, imagina cada objeto en su sitio y acompaña a Leire por la escalera.',
  },
  10: {
    skill: 'Comprensión',
    title: 'El reloj del puerto',
    guide: 'joy',
    instruction:
      'Busca qué cambia entre una observación y otra. Después tendrás que elegir qué explicación encaja mejor.',
    passage:
      'Mientras esperaba permiso para abrir el sobre, Leire fue a ver a su amigo Iker al museo del puerto. Desde una sala acristalada se veían los barcos. Cada noche aparecía un reloj suspendido entre dos mástiles.\n\nIker hizo una prueba. Sin moverse de la sala, apagó la luz que iluminaba el reloj de la pared a su espalda. Los barcos seguían a la vista, pero el reloj del puerto se esfumó. Cuando volvió a encenderla, reapareció.\n\nLeire salió al muelle. Desde allí podía ver los dos mástiles, pero ni rastro del reloj.',
    questions: [
      {
        prompt: '¿Qué explica mejor lo que vio Iker?',
        choices: [
          'Un barco proyectaba la hora en la niebla.',
          'Había un reloj colgado entre los barcos.',
          'El cristal reflejaba el reloj de la sala.',
        ],
        solution: [2],
        explanation: 'La imagen respondía a la luz de la sala y solo se veía desde dentro.',
      },
      {
        prompt: '¿Qué observación permite descartar que todo el puerto quedara a oscuras?',
        choices: [
          'Iker permaneció en la misma sala.',
          'Los barcos seguían siendo visibles.',
          'Leire salió al muelle más tarde.',
        ],
        solution: [1],
        explanation: 'Los barcos seguían a la vista. Solo desapareció la imagen del reloj.',
      },
      {
        prompt:
          'Con la luz encendida, ¿qué prueba ayudaría más a identificar el origen de la imagen?',
        choices: [
          'Tapar el reloj de la pared y observar el puerto.',
          'Contar los barcos que quedan al anochecer.',
          'Comparar la hora de dos relojes de pulsera.',
        ],
        solution: [0],
        explanation:
          'Si al tapar el reloj desaparece la imagen, hay una pista más sobre su origen.',
      },
    ],
    minimum: 2,
    success:
      'Ya tienes una forma de comprobar una sospecha. Cambia una sola cosa y observa qué ocurre.',
    retry: 'Separa lo que pasó dentro de la sala de lo que siguió igual en el muelle.',
  },
  11: {
    skill: 'Recuerdo diferido',
    title: 'Regreso a Bermeo',
    guide: 'memo',
    instruction:
      'Vuelve mentalmente al archivo. Antes de ver las opciones, intenta reconstruir la primera historia con tus palabras.',
    questions: [
      {
        prompt: '¿Cómo estaba atada la caja?',
        choices: ['Con una cinta roja', 'Con un cordón azul', 'Con una cuerda blanca'],
        solution: [1],
        explanation:
          'Lo primero que hizo Leire en el archivo fue abrir una caja atada con un cordón azul.',
      },
      {
        prompt: '¿Qué decía la anotación al pie de la imagen?',
        choices: [
          '«Mis hijas, de camino a casa»',
          '«Mis hermanas, de vuelta al puerto»',
          '«Mis amigas, de paseo por la bahía»',
        ],
        solution: [0],
        explanation:
          'Alguien había escrito a lápiz «Mis hijas, de camino a casa». Esa frase es la pista para el desenlace.',
      },
      {
        prompt: '¿Qué forma tenía el sello de cera del sobre?',
        choices: ['Una estrella', 'Una concha', 'Una hoja'],
        solution: [2],
        explanation: 'Al levantar el forro de la caja, Leire descubrió el sello en forma de hoja.',
      },
    ],
    minimum: 2,
    success:
      'La caja, la fotografía y el sello ya forman parte de una misma escena. Es hora de abrir el sobre.',
    retry:
      'Asocia cada detalle con un objeto. En el siguiente intento practicarás las pistas que acabas de revisar.',
  },
  12: {
    skill: 'Desafío final',
    title: 'Dos luces en el agua',
    guide: 'boss',
    instruction:
      'Une lo que recuerdas de la fotografía con la carta. Para resolver el misterio tendrás que acertar las tres preguntas.',
    passage:
      'Leire recibió el permiso y rompió el sello. La carta llevaba la firma de la farera.\n\n«Tomé la foto desde la torre, con la ventana cerrada. Yo miraba al mar. A mi espalda, las niñas volvían a casa por el sendero de tierra. Cada una llevaba un farol».\n\nAl anochecer, Leire puso su cámara en el mismo sitio. Dos amigas se detuvieron en el sendero con sendos faroles. En la pantalla apareció el mismo efecto que en la placa antigua. Leire abrió la ventana sin mover la cámara. El efecto desapareció, aunque sus amigas seguían allí con los faroles encendidos.',
    questions: [
      {
        prompt:
          'Antes de abrir la carta, ¿qué detalle de la foto original podía hacer pensar que las niñas volvían en barco?',
        choices: [
          'Una vela blanca en el horizonte',
          'Dos puntos blancos sobre el agua',
          'Dos remos en la orilla',
        ],
        solution: [1],
        explanation:
          'En la placa aparecían dos puntos sobre el agua. La fotografía por sí sola no indicaba dónde estaban las niñas.',
      },
      {
        prompt: '¿Qué mantuvo Leire en la segunda toma?',
        choices: [
          'La posición de la cámara y las luces del sendero.',
          'La ventana cerrada y las luces del sendero.',
          'La ventana abierta y la cámara en el muelle.',
        ],
        solution: [0],
        explanation:
          'Solo abrió la ventana. La cámara y las dos amigas con los faroles permanecieron donde estaban.',
      },
      {
        prompt: '¿Qué título de exposición recoge mejor la solución del misterio?',
        choices: [
          'El barco que cruzó la bahía',
          'Las luces ocultas del fondo marino',
          'El sendero reflejado en la ventana',
        ],
        solution: [2],
        explanation:
          'Las luces desaparecieron al abrir la ventana. El cristal había superpuesto el reflejo de los faroles a la vista de la bahía.',
      },
    ],
    minimum: 3,
    success:
      'Las niñas caminaban por tierra. El cristal puso sus luces sobre el agua. Uniste la foto, la carta y la prueba de Leire para descubrirlo.',
    retry: 'Imagina dónde estaban las niñas respecto a la cámara y qué cambió al abrir la ventana.',
  },
};

export function coastChoices(chapter: CoastChapter, random = Math.random) {
  return chapter.questions.map((q) => {
    const order = shuffled(q.choices.length, random);
    if (q.solution.length > 1 && q.solution.every((option, i) => option === order[i]))
      order.reverse();
    return order;
  });
}

export function coastReview(chapter: CoastChapter, answers: number[][]) {
  const complete =
    answers.length === chapter.questions.length &&
    chapter.questions.every(({ solution, choices }, i) => {
      const answer = answers[i];
      return (
        answer?.length === solution.length &&
        new Set(answer).size === answer.length &&
        answer.every((n) => Number.isInteger(n) && n >= 0 && n < choices.length)
      );
    });
  const correct = chapter.questions.map(({ solution }, i) => {
    const answer = answers[i];
    return (
      answer?.length === solution.length && solution.every((option, n) => option === answer[n])
    );
  });
  const hits = correct.filter(Boolean).length;
  return { correct, hits, passed: complete && hits >= chapter.minimum };
}
