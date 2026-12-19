import type { SerialWorld, Stage } from './serials';
import { shuffled } from './warmups';

type Brief = { title: string; clue: string; why: string };
type Challenge = Brief &
  (
    | { kind: 'order'; steps: string[] }
    | { kind: 'pair'; pairs: [string, string][] }
    | { kind: 'evidence'; facts: string[]; distractors: string[] }
  );

// These are self-contained cases. No prior knowledge of the setting is needed.
const challenges: Record<SerialWorld, [Challenge, Challenge, Challenge, Challenge]> = {
  1: [
    {
      kind: 'order',
      title: 'El envío de la lonja',
      clue: 'La furgoneta sale en cuanto firmas el albarán. Antes de firmar, pesa las cajas.',
      steps: ['Pesar las cajas', 'Firmar el albarán', 'Salir con la furgoneta'],
      why: 'La firma depende del peso y da luz verde a la salida.',
    },
    {
      kind: 'order',
      title: 'Una foto en el espigón',
      clue: 'El sol asomó justo después de la foto. Antes de disparar, Vera montó el trípode. La gaviota se posó entre el montaje y la foto.',
      steps: ['Montar el trípode', 'Llegar la gaviota', 'Tomar la foto', 'Salir el sol'],
      why: 'La gaviota ya estaba sobre el espigón en la foto. El sol todavía no había salido.',
    },
    {
      kind: 'order',
      title: 'El cuaderno de guardia',
      clue: 'La boya volvió a emitir justo después del cambio de batería. Antes del cambio, el equipo llegó en lancha tras recibir el aviso. El informe se cerró con la señal ya recuperada.',
      steps: [
        'Recibir el aviso',
        'Llegar en lancha',
        'Cambiar la batería',
        'Recuperar la señal',
        'Cerrar el informe',
      ],
      why: 'La llegada queda entre el aviso y la reparación. La señal es la prueba para cerrar el informe.',
    },
    {
      kind: 'order',
      title: 'Seis barcos, una esclusa',
      clue: 'El Sol pasó el último. El Mar fue justo antes del Sol y justo después del Sur. El Pez pasó entre el Eco y el Sur. El Alba pasó antes que el Eco.',
      steps: ['Alba', 'Eco', 'Pez', 'Sur', 'Mar', 'Sol'],
      why: 'Fija el final Sur, Mar, Sol. En los tres huecos restantes, el Eco va después del Alba y antes del Pez.',
    },
  ],
  2: [
    {
      kind: 'order',
      title: 'Último enlace',
      clue: 'El tren de las 18:20 sale diez minutos después del aviso. El andén se anuncia cinco minutos antes del aviso.',
      steps: ['Anuncio del andén', 'Aviso de salida', 'Salida del tren'],
      why: 'El andén se anuncia a las 18:05 y el aviso suena a las 18:10. El tren sale a las 18:20.',
    },
    {
      kind: 'order',
      title: 'El transbordo',
      clue: 'El bus del hotel sale al llegar el tren local. Para subir al local, compra un billete en la plaza en cuanto bajes del expreso.',
      steps: ['Bajar del expreso', 'Comprar el billete', 'Viajar en el local', 'Salir en bus'],
      why: 'Entre los dos trenes tienes que pasar por la plaza. El bus espera a los viajeros del segundo tren.',
    },
    {
      kind: 'order',
      title: 'Cambio de programa',
      clue: 'En el tren cultural, el café cierra la jornada y el concierto abre el acto. La entrevista sigue a la lectura. La pausa, que iba antes de leer, pasa a ser justo después de la entrevista.',
      steps: ['Concierto', 'Lectura', 'Entrevista', 'Pausa', 'Café'],
      why: 'Cuenta la hora nueva de la pausa. Ahora queda entre la entrevista y el café.',
    },
    {
      kind: 'order',
      title: 'El horario de medianoche',
      clue: 'El viaje empieza a las 23:40 en Prado. Río queda veinte minutos después. Mina está a las 00:25 y Lago, diez minutos antes que Mina. Entre Río y Lago se para en Soto. El tren termina en Valle.',
      steps: ['Prado', 'Río', 'Soto', 'Lago', 'Mina', 'Valle'],
      why: 'Río marca el cambio de día. Antes de las 00:25 hay dos paradas más, Soto y luego Lago a las 00:15.',
    },
  ],
  3: [
    {
      kind: 'pair',
      title: 'El código del sendero',
      clue: 'Aprende las tres marcas que ha pintado el equipo en las piedras del bosque.',
      pairs: [
        ['Círculo', 'Fuente'],
        ['Triángulo', 'Refugio'],
        ['Cuadrado', 'Mirador'],
      ],
      why: 'Imagina la fuente redonda, el tejado triangular y la ventana del mirador.',
    },
    {
      kind: 'pair',
      title: 'El equipo de campo',
      clue: 'Cada integrante lleva un objeto. Imagina a cada persona usándolo.',
      pairs: [
        ['Cora', 'Grabadora'],
        ['Hugo', 'Cámara'],
        ['Nadia', 'Brújula'],
        ['Leo', 'Prismáticos'],
      ],
      why: 'Ensaya cuatro gestos distintos al decir los nombres. Grabar, fotografiar, orientarse y mirar a lo lejos.',
    },
    {
      kind: 'pair',
      title: 'Huellas al amanecer',
      clue: 'En cada lugar se detectó una especie distinta. Recorre el camino en tu imaginación.',
      pairs: [
        ['Puente', 'Zorro'],
        ['Fuente', 'Erizo'],
        ['Robledal', 'Corzo'],
        ['Cabaña', 'Ardilla'],
        ['Claro', 'Tejón'],
      ],
      why: 'Da a cada animal una acción en su lugar. El zorro cruza el puente y el erizo bebe en la fuente.',
    },
    {
      kind: 'pair',
      title: 'El relevo de las cámaras',
      clue: 'Vas a repartir seis tarjetas de memoria. Retén qué cámara corresponde a cada puesto.',
      pairs: [
        ['Pinar alto', 'Cámara 21'],
        ['Pinar bajo', 'Cámara 12'],
        ['Senda sur', 'Cámara 31'],
        ['Senda norte', 'Cámara 13'],
        ['Balsa nueva', 'Cámara 23'],
        ['Balsa vieja', 'Cámara 32'],
      ],
      why: 'Agrupa por paisaje. En cada pareja se invierten las cifras, así que basta con fijar cuál va primero.',
    },
  ],
  4: [
    {
      kind: 'pair',
      title: 'La mesa de préstamos',
      clue: 'Tres lectores han reservado un libro. Recuerda a quién entregar cada ejemplar.',
      pairs: [
        ['Inés', 'Mareas'],
        ['Omar', 'El jardín'],
        ['Luz', 'La linterna'],
      ],
      why: 'Visualiza a Inés en la playa, a Omar entre las flores y a Luz encendiendo una linterna.',
    },
    {
      kind: 'pair',
      title: 'Las salas del club',
      clue: 'Hoy cambian de sala cuatro talleres. Asocia cada actividad a su nuevo espacio.',
      pairs: [
        ['Poesía', 'Patio'],
        ['Teatro', 'Sótano'],
        ['Cómic', 'Galería'],
        ['Cine', 'Desván'],
      ],
      why: 'Forma una escena por sala. En el patio se recitan poemas y en el desván se proyecta una película.',
    },
    {
      kind: 'pair',
      title: 'Papeles entre páginas',
      clue: 'En cada volumen apareció un recuerdo. Reconstruye el inventario de la exposición.',
      pairs: [
        ['El huerto', 'Entrada de cine'],
        ['La sal', 'Carta sin abrir'],
        ['La plaza', 'Hoja de roble'],
        ['Los viajes', 'Receta de pan'],
        ['El río', 'Foto de boda'],
      ],
      why: 'Haz que cada recuerdo forme parte del título. Por ejemplo, imagina una boda sobre un río o una película en el huerto.',
    },
    {
      kind: 'pair',
      title: 'Las llaves del archivo',
      clue: 'Seis cajones guardan materiales de dos épocas. Memoriza el destino de cada lote.',
      pairs: [
        ['Fotos de 1950', 'Cajón C'],
        ['Fotos de 1980', 'Cajón F'],
        ['Planos de 1950', 'Cajón B'],
        ['Planos de 1980', 'Cajón E'],
        ['Cartas de 1950', 'Cajón A'],
        ['Cartas de 1980', 'Cajón D'],
      ],
      why: 'En cada época, las letras siguen el orden cartas, planos y fotos. Para 1950 empiezan en A y para 1980 en D.',
    },
  ],
  5: [
    {
      kind: 'evidence',
      title: 'Una entrega antes de las nueve',
      clue: 'Rescata los registros que confirman que el pan ya estaba en el café del valle antes de las 9:00.',
      facts: [
        '8:42 · El café firma la recepción del pan.',
        '8:55 · Foto del pan en la barra del café.',
      ],
      distractors: [
        '8:20 · El horno confirma la salida del pan.',
        '8:50 · Un vecino ve la furgoneta en la plaza.',
        '9:10 · Se vende el primer bocadillo en el café.',
      ],
      why: 'La firma y la foto sitúan el pan dentro del café a tiempo. Salir del horno no demuestra la llegada.',
    },
    {
      kind: 'evidence',
      title: 'El regreso del ferry',
      clue: 'Busca constancia de que el ferry volvió a transportar pasajeros el domingo. El sábado se hicieron pruebas sin público.',
      facts: [
        'Domingo · Billetes validados a bordo durante el cruce.',
        'Domingo · El capitán registra 24 pasajeros al llegar.',
      ],
      distractors: [
        'Sábado · El ferry cruza con la tripulación.',
        'Domingo · Abren las taquillas del puerto.',
        'Domingo · Se reservan 40 plazas para el lunes.',
        'Domingo · Una cámara muestra el ferry amarrado.',
      ],
      why: 'La validación durante el trayecto y el registro de llegada prueban que hubo pasajeros. La apertura de taquillas solo acredita que hubo atención al público.',
    },
    {
      kind: 'evidence',
      title: 'Las entradas del estreno',
      clue: 'Para medir la asistencia real, guarda solo pruebas de que una persona entró en la sala grande el viernes a partir de las 20:00.',
      facts: [
        'Viernes 20:00 · Acceso de Ana registrado en la sala grande.',
        'Viernes 20:08 · El acomodador ve entrar a Max en la sala grande.',
        'Viernes 20:22 · Vídeo de Luz entrando en la sala grande.',
      ],
      distractors: [
        'Viernes 19:58 · Jaime entra en la sala grande.',
        'Viernes 20:05 · Vega reserva plaza en la sala grande.',
        'Viernes 20:07 · Ada entra en la sala pequeña.',
        'Sábado 20:00 · Abel entra en la sala grande.',
      ],
      why: 'La hora inicial cuenta. Verifica día, hora, sala y entrada efectiva antes de sumar a cada persona.',
    },
    {
      kind: 'evidence',
      title: 'La cuenta del mercado',
      clue: 'Selecciona recibos válidos para la ayuda. Solo cuentan compras locales pagadas en mayo por al menos 30 € tras descuentos. Excluye devoluciones.',
      facts: [
        '3 mayo · Local, 30 € pagados sin descuento.',
        '19 mayo · Local, 45 € menos 10 €, pagados.',
        '31 mayo · Local, 50 € pagados, recogida en junio.',
      ],
      distractors: [
        '1 junio · Local, 39 € pagados, reserva en mayo.',
        '5 mayo · Local, 35 € menos 6 €, pagados.',
        '8 mayo · Fuera del valle, 90 € pagados.',
        '21 mayo · Local, 40 € pagados y devueltos.',
        '28 mayo · Local, 60 € pendientes de pago.',
      ],
      why: 'Importan la fecha de pago y el total final. El recibo de 35 € baja a 29 € y la recogida de junio no invalida un pago de mayo.',
    },
  ],
  6: [
    {
      kind: 'evidence',
      title: 'Una rendija de cielo',
      clue: 'La cúpula debía abrirse esta noche. Selecciona solo pruebas de que llegó a abrirse por completo.',
      facts: [
        'El sensor registra un 100 % de apertura esta noche.',
        'La cámara de esta noche muestra ambas hojas en sus topes de apertura.',
      ],
      distractors: [
        'El programa de hoy incluye una apertura completa.',
        'Esta noche se oye el motor girar.',
        'Ayer el observador vio la cúpula abierta.',
      ],
      why: 'El sensor y la cámara muestran el estado final. Un motor en marcha no indica cuánto se abrió la cúpula.',
    },
    {
      kind: 'evidence',
      title: 'El registro de la lluvia',
      clue: 'Conserva las observaciones directas de lluvia en la terraza del observatorio entre las 21:00 y las 22:00 de hoy.',
      facts: [
        '21:12 · La cámara graba lluvia cayendo en la terraza.',
        '21:46 · Una técnica ve llover desde la propia terraza.',
      ],
      distractors: [
        '21:30 · La previsión da un 90 % de lluvia.',
        '21:42 · Un vecino ve lluvia en el pueblo.',
        '21:55 · La terraza está mojada tras la limpieza.',
        '22:18 · Llueve sobre la terraza.',
      ],
      why: 'Coinciden lugar, hora y observación directa. Ni el pronóstico ni la humedad del suelo confirman la lluvia.',
    },
    {
      kind: 'evidence',
      title: 'La serie nocturna',
      clue: 'Guarda solo imágenes originales del telescopio B tomadas después de las 23:00 y antes de medianoche. Descarta pruebas de enfoque.',
      facts: [
        '23:03 · B, original de la Luna.',
        '23:29 · B, original de Saturno.',
        '23:59 · B, original de Júpiter.',
      ],
      distractors: [
        '23:00 · B, original de Marte.',
        '23:18 · A, original de la Luna.',
        '23:40 · B, copia de Saturno.',
        '23:51 · B, original de prueba de enfoque.',
      ],
      why: 'El límite inicial es estricto. Además de la hora, revisa instrumento, tipo de archivo y propósito de la toma.',
    },
    {
      kind: 'evidence',
      title: 'Una señal en dos estaciones',
      clue: 'El informe debe probar que Norte y Sur registraron el mismo destello a las 22:14 con instrumentos distintos. Reúne las dos lecturas originales y la comprobación de que sus relojes estaban sincronizados.',
      facts: [
        'Norte · Sensor N4, lectura original del destello a las 22:14.',
        'Sur · Sensor S2, lectura original del mismo destello a las 22:14.',
        'Control horario · N4 y S2 sincronizados de 22:00 a 23:00.',
      ],
      distractors: [
        'Sur · Copia del registro N4 recibido a las 22:14.',
        'Norte · Sensor N4, lectura del destello anterior a las 22:13.',
        'Sur · Sensor S2, simulación de destello a las 22:14.',
        'Control horario · N4 y S3 sincronizados de 22:00 a 23:00.',
        'Control horario · N4 y S2 sincronizados de 20:00 a 21:00.',
      ],
      why: 'Una copia aporta un segundo archivo, pero sigue siendo una sola medición. La comprobación horaria debe cubrir los dos sensores y el instante del destello.',
    },
  ],
};

export type LabPuzzle = {
  kind: Challenge['kind'];
  title: string;
  clue: string;
  why: string;
  tiles: string[];
  cues: string[];
  solution: number[];
};

export function labPuzzle(world: SerialWorld, stage: Stage, random = Math.random): LabPuzzle {
  const c = challenges[world][stage - 1];
  const tiles =
    c.kind === 'order'
      ? c.steps
      : c.kind === 'pair'
        ? c.pairs.map((pair) => pair[1])
        : [...c.facts, ...c.distractors];
  const required = c.kind === 'evidence' ? c.facts.length : tiles.length;
  const order = shuffled(tiles.length, random);
  const cues = c.kind === 'pair' ? c.pairs.map((pair) => pair[0]) : [];
  const targets =
    c.kind === 'pair' ? shuffled(required, random) : Array.from({ length: required }, (_, i) => i);
  // Never present a solved order (or all the evidence together at the top).
  if (targets.every((t, i) => (c.kind === 'evidence' ? order[i] < required : order[i] === t))) {
    order.push(order.shift()!);
  }
  return {
    kind: c.kind,
    title: c.title,
    clue: c.clue,
    why: c.why,
    tiles: order.map((i) => tiles[i]),
    cues: targets.map((i) => cues[i]).filter(Boolean),
    solution: targets.map((i) => order.indexOf(i)),
  };
}

export function labPick(p: LabPuzzle, picks: number[], index: number) {
  if (!Number.isInteger(index) || index < 0 || index >= p.tiles.length) return picks;
  if (picks.includes(index)) {
    // Deleting an earlier match must not silently shift the remaining associations.
    return p.kind === 'pair' ? picks : picks.filter((i) => i !== index);
  }
  return picks.length < p.solution.length ? [...picks, index] : picks;
}

export function labResult(p: LabPuzzle, picks: number[]) {
  const matches = (tile: number, i: number) =>
    p.kind === 'evidence' ? picks.includes(tile) : picks[i] === tile;
  const correct = p.solution.filter(matches).length;
  return { passed: picks.length === p.solution.length && correct === p.solution.length, correct };
}
