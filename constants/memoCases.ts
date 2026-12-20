// A different setting from both the story and its first application card.
export type MemoCase = {
  prompt: string;
  choices: [string, string, string];
  correct: 0 | 1 | 2;
  why: string;
};
export const memoCases: Record<string, MemoCase> = {
  panaderia: {
    prompt:
      'En una clínica hay consultas libres. La cola empieza donde se comprueban las citas. ¿Qué cambio probarías durante una mañana?',
    choices: [
      'Abrir otra consulta.',
      'Poner una segunda persona a verificar citas.',
      'Dar citas más cortas.',
    ],
    correct: 1,
    why: 'Comprueba si baja la espera al reforzar el punto donde se forma la cola. En la panadería ese punto era la caja.',
  },
  audio: {
    prompt:
      'Un reloj sin conexión sube una ruta a las 19:00. El mapa muestra una sombra larga al amanecer. ¿Qué dato buscarías para saber cuándo empezó la caminata?',
    choices: [
      'La hora de la primera posición guardada por el reloj.',
      'La hora de la notificación.',
      'La hora de la última sincronización.',
    ],
    correct: 0,
    why: 'El reloj pudo guardar la ruta y enviarla más tarde. Igual que en el ferry, el envío y el hecho pueden ocurrir en momentos distintos.',
  },
  butacas: {
    prompt:
      'El 95 % de quienes terminaron un curso lo recomienda. Quieres saber si el curso funciona para los principiantes. ¿A quién te falta escuchar?',
    choices: [
      'A los alumnos con mejores notas.',
      'A quienes enseñan en el curso.',
      'A los principiantes que lo dejaron antes del final.',
    ],
    correct: 2,
    why: 'Los que abandonaron no pudieron responder a la encuesta final. En el teatro ocurrió algo parecido con quienes se marcharon antes.',
  },
  tazas: {
    prompt:
      'Una tienda tuvo 8 devoluciones en 400 pedidos. Otra tuvo 6 en 100. ¿Dónde fue mayor la proporción de devoluciones?',
    choices: ['En la primera tienda.', 'En la segunda tienda.', 'Fue la misma en ambas.'],
    correct: 1,
    why: 'Por cada cien pedidos hubo dos devoluciones en la primera y seis en la segunda. Comparar sobre la misma base cambia la conclusión.',
  },
  terraza: {
    prompt:
      'Una entrada garantiza acceso al museo. La visita al taller requiere además una reserva y se llena por orden de solicitud. Llegas con entrada, sin reserva. ¿Qué tienes garantizado?',
    choices: [
      'Solo la entrada al museo.',
      'La primera visita al taller.',
      'Una plaza en el taller si llegas antes de abrir.',
    ],
    correct: 0,
    why: 'Cada servicio tiene su condición. Igual que con la mesa de la azotea, tener acceso general no asegura la opción especial.',
  },
  zumbido: {
    prompt:
      'Las fotos salen borrosas desde que estrenaste trípode y objetivo. ¿Qué prueba aislaría el efecto del trípode?',
    choices: [
      'Cambiar el objetivo y la luz a la vez.',
      'Hacer una foto con otra cámara.',
      'Alternar los dos trípodes con el mismo objetivo, escena y ajustes.',
    ],
    correct: 2,
    why: 'Si solo cambia el trípode, puedes observar qué sucede al ponerlo y quitarlo. Vera hizo esa comparación con el cargador.',
  },
  maleta: {
    prompt:
      'Un registro indica que las cajas A y C son frágiles. Las cajas B y C llegaron ayer. Tu envío es frágil y llegó ayer. ¿Cuál es?',
    choices: ['La caja B.', 'La caja C.', 'La caja A.'],
    correct: 1,
    why: 'Solo C cumple las dos condiciones. Como en la consigna, cada pista por separado deja dos posibilidades.',
  },
};
