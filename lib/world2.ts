import { shuffled } from './warmups';

// The first option is correct for a single choice. Sequences are authored in chronological order.
// The UI shuffles display positions independently on every retry.
export type RailQuestion = {
  prompt: string;
  options: [string, string, string, ...string[]];
  why: string;
  order?: boolean;
};
export type Passage = {
  title: string;
  short: string;
  goal: string;
  text: string;
  questions: RailQuestion[];
};

export const rail: Partial<Record<number, Passage>> = {
  1: {
    title: 'El tren de las voces',
    short: 'El billete',
    goal: 'Sigue la luz de dos en dos palabras. ¿Qué lleva Leire en el bolsillo?',
    text: 'Es octubre./Leire sube/al tren/de vapor./En casa/ha dejado/el mapa./En cambio,/lleva consigo/una cinta/sin título./La esconde/en su/bolsillo izquierdo.',
    questions: [
      {
        prompt: '¿Qué ha guardado Leire?',
        options: ['Una cinta sin título', 'Un mapa del valle', 'Una llave de cobre'],
        why: 'El mapa se quedó en casa. «En cambio» anuncia lo que sí llevó.',
      },
    ],
  },
  2: {
    title: 'En el andén',
    short: 'El andén',
    goal: 'Mantén el pulso. Distingue la señal de partida de la primera voz.',
    text: 'La locomotora/suelta vapor./Leire pulsa/el botón/del casete./Suenan campanas./Una mujer/saluda despacio./«Buenos días,/pasajeros»./La grabación/continúa mientras/el tren/arranca entre/los arces.',
    questions: [
      {
        prompt: '¿Qué oye en la cinta antes del saludo?',
        options: ['Campanas', 'Un silbato', 'Unas ruedas'],
        why: 'La cinta empieza con las campanas. El vapor pertenece al viaje actual.',
      },
    ],
  },
  3: {
    title: 'La entrevista incompleta',
    short: 'El saludo',
    goal: 'Lee por grupos de hasta tres palabras. Usa la pausa para anticipar qué falta.',
    text: 'La mujer pregunta./«¿Cómo te llamas?»./Durante cinco segundos/solo se oye/el traqueteo./«¿Y qué haces/aquí?», añade./Tras otra pausa,/la voz agradece/la entrevista./Leire rebobina./Nadie ha respondido/a las preguntas.',
    questions: [
      {
        prompt: '¿Qué está ausente en la entrevista?',
        options: ['Las respuestas', 'Las preguntas', 'El traqueteo'],
        why: 'La mujer pregunta y da las gracias. Entre sus frases solo queda el sonido de las ruedas.',
      },
    ],
  },
  4: {
    title: 'La prueba de Iker',
    short: 'La prueba',
    goal: 'Distingue los tres momentos de la prueba. Después tendrás que ordenarlos.',
    text: 'Iker abre primero/el compartimento trasero./Allí encuentra dos/pilas casi gastadas./Las cambia por/otras nuevas./Por último,/vuelve a escuchar/el primer minuto./El volumen mejora,/pero los huecos/siguen ahí.',
    questions: [
      {
        prompt: 'Reconstruye la prueba de Iker.',
        order: true,
        options: ['Abre el compartimento', 'Cambia las pilas', 'Escucha el principio'],
        why: 'Iker empieza por el aparato y comprueba el sonido después de cambiar las pilas.',
      },
    ],
  },
  6: {
    title: 'Un oficio invisible',
    short: 'Un oficio',
    goal: 'Agrupa hasta cuatro palabras. Identifica una profesión a partir de dos pistas.',
    text: 'Junto al cofre abierto,/una viajera examina/minuciosamente la cinta./«Conocí a esa mujer./En otoño recorría/los pueblos del valle./Preguntaba por los oficios/que iban desapareciendo./Cada domingo al mediodía,/emitía las entrevistas/desde la radio local»./Leire toma nota.',
    questions: [
      {
        prompt: '¿Qué trabajo hacía la mujer de la grabación?',
        options: ['Reportera de radio', 'Revisora del tren', 'Técnica de reparaciones'],
        why: 'Recogía testimonios y los emitía desde la radio. La viajera la conoce, pero no es la entrevistadora.',
      },
    ],
  },
  7: {
    title: 'El arco de piedra',
    short: 'El arco',
    goal: 'Alterna frases breves y largas. Resuelve dos preguntas sobre el mismo sonido.',
    text: 'El tren entra despacio/en el viejo viaducto./Las ruedas dan dos/golpes muy secos./Silencio./Otros dos golpes./En la cinta,/a media entrevista,/suena esa misma secuencia./La viajera sonríe./«Aquí las juntas/llevan medio siglo/sonando por parejas»./Leire dibuja el puente.',
    questions: [
      {
        prompt: '¿Qué ritmo identifica Leire?',
        options: [
          'Dos golpes, pausa y dos golpes',
          'Tres golpes seguidos',
          'Un golpe y un silbido',
        ],
        why: 'A ambos lados del silencio se oye una pareja de golpes.',
      },
      {
        prompt: '¿Qué sugiere la coincidencia?',
        options: [
          'La entrevista pudo grabarse al cruzar el puente',
          'La entrevistadora construyó el puente',
          'La cinta se grabó ese mismo día',
        ],
        why: 'La secuencia ayuda a situar la entrevista en el espacio. Lleva décadas sonando igual, así que no la fecha.',
      },
    ],
  },
  8: {
    title: 'Dos surcos',
    short: 'Dos surcos',
    goal: 'Sigue la explicación técnica. Ordena la prueba y deduce dónde se pierde la señal.',
    text: 'Iker conecta sus auriculares/al viejo reproductor./Escucha a la periodista/solo por la izquierda./Intercambia los auriculares/con los de Leire./El lado derecho/sigue sin sonar./Entonces enchufa ambos pares/a su teléfono./En los dos casos,/la música suena/por los dos lados.',
    questions: [
      {
        prompt: 'Ordena las pruebas.',
        order: true,
        options: [
          'Usar los auriculares de Iker',
          'Probar los de Leire',
          'Escuchar música en el teléfono',
        ],
        why: 'Primero cambia los auriculares. Solo al final cambia la fuente del sonido.',
      },
      {
        prompt: '¿Qué fallo es menos probable?',
        options: [
          'Que ambos auriculares estén rotos',
          'Que el reproductor tenga una avería',
          'Que a la cinta le falte un canal',
        ],
        why: 'Los dos pares funcionan con el teléfono. Todavía quedan por comprobar el aparato y la cinta.',
      },
    ],
  },
  9: {
    title: 'La ficha del archivo',
    short: 'La ficha',
    goal: 'Amplía el bloque hasta cinco palabras. Distingue las instrucciones del archivo de las pruebas de Iker.',
    text: 'El tren se detiene/en la estación del bosque./Desde el archivo de Bermeo/llega una foto./Es la ficha original/de la cinta./Dos líneas escritas a mano/explican el método de trabajo./«Micrófono izquierdo para las preguntas./Micrófono derecho para las respuestas»./Al pie de la hoja,/alguien ha subrayado una advertencia./«Conservar ambas pistas al copiar».',
    questions: [
      {
        prompt: '¿Qué recoge el canal derecho?',
        options: ['Las respuestas', 'Las preguntas', 'Solo el ruido del tren'],
        why: 'La ficha asigna un micrófono a cada participante.',
      },
      {
        prompt: '¿Por qué sería un problema copiar solo el canal izquierdo?',
        options: [
          'Quedaría la periodista hablando sola',
          'Se perderían todas las preguntas',
          'El tren sonaría más rápido',
        ],
        why: 'La pista izquierda conserva la voz de la entrevistadora. La otra mitad de la conversación está en la derecha.',
      },
    ],
  },
  10: {
    title: 'Una voz al otro lado',
    short: 'La voz',
    goal: 'Recupera cuatro acciones sin releer y encuentra la frase que explica el silencio.',
    text: 'En el vagón de cola,/el revisor abre un armario./Saca un equipo de música/que usaban en las excursiones./Leire coloca la cinta dentro./Una rueda del panel/permite elegir el canal./La gira hacia la derecha./«Me llamo Ane», responde alguien./Iker señala su viejo reproductor./«Ese aparato solo nos dejaba/oír la mitad del viaje».',
    questions: [
      {
        prompt: 'Ordena las cuatro acciones.',
        order: true,
        options: [
          'Abrir el armario',
          'Sacar el equipo',
          'Colocar la cinta',
          'Elegir el canal derecho',
        ],
        why: 'El revisor prepara el equipo. Después Leire carga la cinta y mueve la rueda.',
      },
      {
        prompt: '¿Qué demuestra la voz de Ane?',
        options: [
          'La respuesta sí estaba grabada',
          'Iker acaba de grabar una respuesta',
          'Ane era la periodista',
        ],
        why: 'La misma cinta, en otro equipo, permite recuperar las respuestas.',
      },
    ],
  },
  11: {
    title: 'Lo que hizo Ane',
    short: 'Ane',
    goal: 'Escucha mentalmente el testimonio. Separa lo que afirma Ane de lo que solo podríamos suponer.',
    text: '«Todos creían que mi padre/mantenía el reloj del andén./Él subía la escalera/cada mañana a las ocho./Yo me quedaba abajo,/detrás del muro de ladrillo,/donde estaban los engranajes./Cuando él levantaba el brazo,/yo movía la rueda pequeña/hasta ajustar la hora exacta./Nunca supe qué veían/los viajeros desde la ventanilla»./El tren reduce la marcha./Leire mira hacia el reloj.',
    questions: [
      {
        prompt: '¿Qué sucedía justo antes de que Ane girase la rueda?',
        options: ['Su padre levantaba el brazo', 'El tren frenaba', 'Su padre bajaba la escalera'],
        why: 'El gesto del padre era la señal para ajustar la hora.',
      },
      {
        prompt: '¿Qué conclusión sería precipitada?',
        options: [
          'Que el padre quería ocultar a Ane',
          'Que Ane ajustaba el mecanismo',
          'Que el padre colaboraba con ella',
        ],
        why: 'El muro explica que Ane quedara fuera de la vista. Ella nunca atribuye una intención a su padre.',
      },
    ],
  },
  12: {
    title: 'La mujer de la ventanilla',
    short: 'Última parada',
    goal: 'Combina ritmo, memoria e inferencia. Resuelve los tres retos para cerrar la historia.',
    text: 'Al llegar a la terminal,/Leire encuentra una foto antigua./Un hombre parece saludar/desde una escalera./La viajera del tren/se acerca despacio./«Mi padre nunca saludaba», dice./Con la mano derecha/imita el giro/de una rueda./Leire reconoce por fin/la voz del segundo canal./Le ofrece los auriculares./La mujer escucha su juventud/y señala la leyenda./Donde solo figuraba su padre,/Leire escribe dos nombres/y el oficio que compartían.',
    questions: [
      {
        prompt: 'Ordena el encuentro en la terminal.',
        order: true,
        options: [
          'Encontrar la foto',
          'Ver el gesto de la rueda',
          'Ofrecer los auriculares',
          'Añadir un nombre',
        ],
        why: 'La foto provoca el gesto, el gesto permite reconocer la voz y la escucha lleva a corregir el pie de foto.',
      },
      {
        prompt: '¿Quién ha acompañado a Leire durante el viaje?',
        options: [
          'Ane, la entrevistada',
          'La periodista del canal izquierdo',
          'La fotógrafa del archivo',
        ],
        why: 'La viajera imita el giro de la rueda y su voz coincide con la del segundo canal.',
      },
      {
        prompt: '¿Qué une la cinta y la fotografía?',
        options: [
          'Al mirar u oír solo una parte se perdía el trabajo de Ane',
          'Las dos fueron hechas por el padre de Ane',
          'Las dos muestran una avería del reloj',
        ],
        why: 'Al escuchar un solo canal y mirar solo la escalera se perdía la parte de Ane. Ahora el archivo conserva también su historia.',
      },
    ],
  },
};

export function railDelay(group: string, pace: number) {
  const count = group.trim().split(/\s+/).length;
  const breakMs = /[.?!]$/.test(group) ? 240 : /[,;]$/.test(group) ? 125 : 0;
  return Math.round((count * 60000) / pace) + breakMs;
}
export function railOrder(question: RailQuestion, random = Math.random) {
  const indices = shuffled(question.options.length, random);
  if (question.order && indices.every((value, index) => value === index)) indices.reverse();
  return indices;
}
export function railCorrect(question: RailQuestion, answer: number[]) {
  const expected = question.order ? question.options.length : 1;
  return answer.length === expected && answer.every((id, index) => id === index);
}
