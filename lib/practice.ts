export type SchulteHistory = {
  direction?: import('./training').Direction;
  level: number;
  reverse: boolean;
  rounds: number;
  best: Record<string, number>;
};
export const initialSchulte: SchulteHistory = { level: 1, reverse: false, rounds: 0, best: {} };
export function board(level: number, reverse: boolean) {
  const size = 2 + Math.min(3, Math.max(1, Math.floor(level)));
  const total = size * size;
  return {
    size,
    total,
    key: size + (reverse ? 'desc' : 'asc'),
    target: (done: number) => (reverse ? total - done : done + 1),
  };
}
export function finishBoard(previous: SchulteHistory, seconds: number, errors: number) {
  const key = board(previous.level, previous.reverse).key;
  const best = previous.best[key];
  const record = errors === 0 && (!best || seconds < best);
  const suggestion =
    errors === 0
      ? Math.min(3, previous.level + 1)
      : errors >= 3
        ? Math.max(1, previous.level - 1)
        : previous.level;
  return {
    record,
    suggestion,
    history: {
      ...previous,
      rounds: previous.rounds + 1,
      best: record ? { ...previous.best, [key]: seconds } : previous.best,
    },
  };
}
export const paceStep = (value: number, delta: number) =>
  Math.min(400, Math.max(80, value + delta));

export const readings = [
  {
    title: 'La ventana encendida',
    text: 'Cada noche, al cerrar su librería, Ada dejaba encendida una lámpara junto a la ventana. Los vecinos creían que lo hacía para iluminar los libros nuevos. Una tarde se fundió la bombilla y, por primera vez, el conductor del último autobús pasó de largo. La parada quedaba justo enfrente, en una curva sin farolas. Al día siguiente, Ada compró dos bombillas y guardó una en el cajón del mostrador.',
    question: '¿Para qué guardó Ada una segunda bombilla?',
    choices: [
      'Para iluminar más libros.',
      'Para que la parada siguiera siendo visible si fallaba la luz.',
      'Para avisar de un cambio de horario.',
    ],
    correct: 1,
    why: 'El autobús pasó de largo cuando la lámpara se apagó. Con una bombilla de repuesto, Ada puede volver a iluminar la parada.',
  },
  {
    title: 'Una mesa junto al río',
    text: 'El primer sábado del mes, la asociación del barrio puso seis mesas junto al río para intercambiar libros. A las doce se había llevado la mitad de los ejemplares, pero nadie se había quedado a conversar. El mes siguiente, con el mismo horario y los mismos títulos, quitaron dos mesas y pusieron sillas en círculo. Al mediodía aún quedaban muchos libros. En cambio, cinco desconocidos habían decidido reunirse el viernes para hablar de una novela.',
    question: '¿Qué cambió en el segundo encuentro?',
    choices: [
      'Hubo un espacio para conversar y se formó un grupo.',
      'Ampliaron el horario de intercambio.',
      'Se llevaron todos los libros antes de mediodía.',
    ],
    correct: 0,
    why: 'Las sillas y la reunión del viernes son las pistas. El horario y los títulos se mantuvieron.',
  },
  {
    title: 'El mapa del puerto',
    text: 'Durante años, los visitantes que llegaban al puerto preguntaban por el mercado, aunque la oficina de turismo repartía un plano con la ruta marcada. Mara recorrió el paseo con uno de aquellos planos. Al bajar del barco, el mar quedaba a su espalda. En el papel, en cambio, aparecía arriba. Antes de encargar más copias, giró el plano del panel de bienvenida para que coincidiera con lo que veía al desembarcar. Durante la semana siguiente recibió menos preguntas, aunque habían llegado más barcos.',
    question: '¿Qué hipótesis probó Mara?',
    choices: [
      'Que faltaban copias del plano.',
      'Que el mercado estaba demasiado lejos.',
      'Que costaba relacionar el mapa con la vista desde el muelle.',
    ],
    correct: 2,
    why: 'Mara cambió la orientación del plano para que coincidiera con el entorno. La bajada de consultas es una pista, aunque otros factores pudieron influir.',
  },

  {
    title: 'El eco de la campana',
    text: 'En el faro, la campana anunciaba cada cambio de guardia. Tras instalar unas ventanas nuevas, los marineros de la sala de cartas empezaron a llegar tarde. El encargado subió al campanario y comprobó que la campana seguía sonando a su hora. En el patio se oía con claridad. Aquella noche dejó entreabierta una ventana de la sala. Todos acudieron al relevo a tiempo.',
    question: '¿Qué explicación encaja mejor con las pistas?',
    choices: [
      'La campana se había retrasado.',
      'Las ventanas aislaban la sala del sonido.',
      'Los marineros habían cambiado de turno.',
    ],
    correct: 1,
    why: 'El sonido llegaba al patio. Al abrir la ventana, los marineros de la sala volvieron a oírlo.',
  },
  {
    title: 'Las dos libretas',
    text: 'Elena contó las bicicletas que cruzaban el puente entre las ocho y las nueve de la mañana. Anotó cuarenta el lunes y sesenta el martes. Su compañero, que trabajaba al otro extremo del puente, contó la misma cantidad ambos días. Al comparar las libretas descubrieron una diferencia. Él registraba solo a quienes llegaban a la otra orilla. Elena incluía a los ciclistas que giraban a mitad del puente para bajar al paseo.',
    question: '¿Qué conviene acordar antes de repetir el recuento?',
    choices: [
      'El color de las bicicletas.',
      'Un horario distinto para cada persona.',
      'Qué recorrido cuenta como cruce.',
    ],
    correct: 2,
    why: 'El horario coincidía. La diferencia estaba en cómo definía cada persona un cruce.',
  },
  {
    title: 'Un refugio de papel',
    text: 'Una biblioteca de montaña enviaba cajas de libros a tres refugios. En el más alto, las novelas apenas se prestaban, así que la bibliotecaria pensó en sustituirlas por guías. Antes de hacerlo pasó una noche allí. A las diez se apagaba el generador y las habitaciones quedaban a oscuras. El mes siguiente envió lámparas de lectura junto con los mismos libros. Al recoger la caja encontró una lista de espera para dos novelas.',
    question: '¿Qué hizo la bibliotecaria antes de cambiar la selección?',
    choices: [
      'Probó a mejorar las condiciones de lectura.',
      'Pidió novelas más cortas.',
      'Trasladó la caja a otro refugio.',
    ],
    correct: 0,
    why: 'Las novelas siguieron siendo las mismas. Lo que cambió fue la posibilidad de leer por la noche.',
  },
];
