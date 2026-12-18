// Canonical option indices never change when cards are shuffled for a replay.
type Prompt = { ask: string; why: string };
type Task = Prompt &
  (
    | { kind: 'pair'; pairs: [string, string][] }
    | { kind: 'order'; items: string[] }
    | { kind: 'select'; facts: string[]; distractors: string[] }
  );
type Chapter = { passage?: string; tasks: Task[]; closing: string };

export const archive: Partial<Record<number, Chapter>> = {
  1: {
    passage:
      'El puente de piedra termina bajo un arco de glicinias. Leire entra en la biblioteca con un libro que encontró en un banco. En la primera página hay una pregunta escrita a lápiz. «¿Quién abrió la biblioteca la noche de la crecida?»',
    tasks: [
      {
        kind: 'pair',
        ask: 'Empareja cada objeto del vestíbulo con su función.',
        pairs: [
          ['Catálogo', 'Localizar un título'],
          ['Carné', 'Identificar al lector'],
          ['Marcapáginas', 'Señalar dónde seguir'],
        ],
        why: 'Piensa en el gesto que haces con cada objeto. Buscas el título, enseñas el carné y abres el libro donde dejaste la marca.',
      },
    ],
    closing: 'Entre las fichas del catálogo asoma un plano doblado.',
  },
  2: {
    passage:
      'El plano señala tres lugares. Sobre el puente hay dibujada una llave, en el patio una campana y en la sala de lectura un farol. Leire imagina la llave cayendo al río, la campana despertando a las palomas y la llama del farol temblando entre los libros.',
    tasks: [
      {
        kind: 'pair',
        ask: '¿Qué símbolo corresponde a cada lugar del plano?',
        pairs: [
          ['Puente', 'Llave'],
          ['Patio', 'Campana'],
          ['Sala de lectura', 'Farol'],
        ],
        why: 'Recorre el edificio en tu imaginación. La llave cae desde el puente, la campana suena en el patio y el farol alumbra la sala.',
      },
    ],
    closing: 'Leire vuelve al puente para seguir el recorrido del plano.',
  },
  3: {
    passage:
      'El farol de la sala está apagado cuando llega Leire. Para llegar hasta allí tuvo que levantar una losa en el puente, sacar una llave de bronce y abrir la verja del patio. Fue justo después de cruzar la verja cuando oyó la campana.',
    tasks: [
      {
        kind: 'order',
        ask: '¿En qué orden ocurrieron los hechos?',
        items: ['Levantó la losa', 'Sacó la llave', 'Abrió la verja', 'Oyó la campana'],
        why: 'El relato empieza al final del trayecto. La losa oculta la llave, la llave abre la verja y la campana suena después.',
      },
    ],
    closing: 'La campana ha avisado a Ane, la encargada del archivo.',
  },
  4: {
    passage:
      'Ane enciende el farol. La placa de la pared dice «A don Julián, que abrió la biblioteca la noche de la crecida». Pero el diario de Julián dice «El río cortó el puente al anochecer. Me quedé en la otra orilla hasta el amanecer. Desde allí vi encenderse las lámparas de la sala».',
    tasks: [
      {
        kind: 'select',
        ask: '¿Qué parte de la placa pone en duda el diario?',
        facts: ['Que Julián abriera la biblioteca en persona.'],
        distractors: ['Que hubiese una crecida.', 'Que la biblioteca tuviese lámparas.'],
        why: 'Julián sitúa su propio cuerpo al otro lado del río durante toda la noche.',
      },
      {
        kind: 'select',
        ask: '¿Qué falta por averiguar?',
        facts: ['Quién abrió la sala y cómo lo hizo.'],
        distractors: ['Si Julián vio luces en la sala.', 'Cuándo volvió a ser de día.'],
        why: 'El diario describe lo que vio desde lejos. No identifica a la persona que abrió.',
      },
    ],
    closing: 'Ane descuelga de la pared un pequeño estuche de nogal.',
  },
  6: {
    passage:
      'El estuche guarda cuatro testimonios. Inés, la panadera, llevó hogazas a la entrada. Tomás, el barquero, tendió una cuerda desde el muelle. Elvira, la encuadernadora, secó un atlas junto al fuego. Martín, el relojero, anotó la hora exacta en su libreta.',
    tasks: [
      {
        kind: 'pair',
        ask: 'Une cada testigo con el objeto que recuerda.',
        pairs: [
          ['Inés', 'Pan'],
          ['Tomás', 'Cuerda'],
          ['Elvira', 'Atlas'],
          ['Martín', 'Libreta'],
        ],
        why: 'Usa el oficio como puente. La panadera llevó pan, el barquero tendió una cuerda, la encuadernadora salvó el atlas y el relojero anotó la hora.',
      },
    ],
    closing: 'La libreta de Martín conserva la cronología de aquella noche.',
  },
  7: {
    passage:
      'Martín empezó por lo que más le impresionó. «A las diez, las familias ya dormían en la sala. Una hora antes, Inés repartió el pan. Cinco minutos antes del reparto, la puerta se abrió. Había sonado la campana justo después de que Tomás atara la cuerda y antes de que se abriera la puerta».',
    tasks: [
      {
        kind: 'order',
        ask: 'Reconstruye la noche desde el primer suceso.',
        items: [
          'Tomás ata la cuerda',
          'Suena la campana',
          'Se abre la puerta',
          'Inés reparte el pan',
          'Las familias duermen',
        ],
        why: 'Fija primero las nueve, la hora del reparto. Sitúa la apertura cinco minutos antes y la campana entre la cuerda y la puerta.',
      },
    ],
    closing: 'En la página siguiente faltan unas líneas. Al trasluz se lee «dos llaves».',
  },
  8: {
    passage:
      'Una factura del cerrajero registra dos llaves para la puerta de la sala. Julián recibió una y Elvira la otra. Ane encuentra además un recorte sin firma que dice que el alcalde forzó la puerta. En su informe de la mañana siguiente, el cerrajero describe la cerradura intacta.',
    tasks: [
      {
        kind: 'select',
        ask: 'Elige dos datos que hacen plausible una entrada con llave.',
        facts: ['Había una copia en manos de Elvira.', 'La cerradura seguía intacta.'],
        distractors: ['El recorte carece de firma.', 'El alcalde vivía cerca del río.'],
        why: 'La copia ofrece una vía de entrada y el estado de la cerradura es compatible con su uso.',
      },
      {
        kind: 'select',
        ask: '¿Qué afirmación supera lo que permiten concluir esos datos?',
        facts: ['Elvira fue sin duda quien giró la llave.'],
        distractors: [
          'Elvira tenía una copia.',
          'El informe describe la cerradura al día siguiente.',
        ],
        why: 'Tener una llave y usarla son dos hechos distintos. Falta un testigo de la apertura.',
      },
    ],
    closing: 'Leire pide a Ane una mesa para comparar los documentos.',
  },
  9: {
    passage:
      'Leire ordena cinco papeles. La placa atribuye la apertura a Julián. Su diario lo sitúa enfrente. La libreta de Martín fija la apertura a las ocho y cincuenta y cinco. La factura acredita una segunda llave. El informe del cerrajero confirma que el mecanismo no sufrió daños.',
    tasks: [
      {
        kind: 'pair',
        ask: '¿Qué dato aporta cada fuente?',
        pairs: [
          ['Placa', 'Homenaje a Julián'],
          ['Diario', 'Otra orilla'],
          ['Libreta', 'Hora de apertura'],
          ['Factura', 'Dos llaves'],
          ['Informe', 'Cerradura intacta'],
        ],
        why: 'Piensa en la finalidad de cada documento. Un homenaje atribuye, un diario sitúa, una libreta registra horas, una factura enumera y un informe comprueba.',
      },
    ],
    closing: 'Ane recoge los documentos para guardarlos antes de cerrar.',
  },
  10: {
    tasks: [
      {
        kind: 'select',
        ask: '¿Qué dos objetos manejaron la panadera y el barquero durante la crecida?',
        facts: ['Las hogazas', 'La cuerda'],
        distractors: ['El atlas', 'La libreta', 'El farol de la sala de lectura'],
        why: 'Imagina de nuevo a Inés en la entrada con el pan y a Tomás en el muelle con la cuerda.',
      },
      {
        kind: 'select',
        ask: '¿Qué sucedió entre la campana y el reparto de pan?',
        facts: ['Se abrió la puerta.'],
        distractors: [
          'Tomás ató la cuerda.',
          'Las familias se durmieron.',
          'Julián volvió a cruzar el puente.',
        ],
        why: 'Martín situó la apertura a las ocho y cincuenta y cinco, después de la campana y cinco minutos antes del reparto.',
      },
      {
        kind: 'select',
        ask: '¿Qué dos fuentes consultarías para contrastar el homenaje con el paradero de Julián?',
        facts: ['La placa', 'El diario'],
        distractors: ['La factura', 'El informe del cerrajero', 'La libreta de Martín'],
        why: 'La placa conserva la versión pública del suceso. El diario relata dónde pasó Julián la noche.',
      },
    ],
    closing:
      'Al recordar el atlas de Elvira, Leire decide volver a la biblioteca al día siguiente.',
  },
  11: {
    passage:
      'Bajo una hoja del atlas aparece una carta firmada por Inés. «Al oír la campana corrí a la puerta con la cesta. Vi a Elvira sacar una llave y ponerla en la mano de Martín. Fue él quien la giró. Cuando la puerta se abrió, vi a Tomás guiando a las familias por la cuerda». La carta lleva fecha de la mañana siguiente.',
    tasks: [
      {
        kind: 'order',
        ask: 'Ordena las acciones que narra Inés.',
        items: [
          'Suena la campana',
          'Inés llega con la cesta',
          'Elvira entrega la llave',
          'Martín gira la llave',
          'Tomás guía a las familias ante la puerta abierta',
        ],
        why: 'Inés cuenta lo que vio desde que llegó. La entrega de la llave explica cómo pudo usarla Martín.',
      },
      {
        kind: 'select',
        ask: '¿Qué dos detalles permiten distinguir a la dueña de la llave de quien la usó?',
        facts: ['Inés vio a Elvira entregar la llave.', 'Inés vio a Martín girarla.'],
        distractors: [
          'La carta se guardó en un atlas.',
          'Inés llevaba una cesta.',
          'Tomás guiaba a las familias.',
        ],
        why: 'La atribución depende de dos verbos y de sus sujetos. Elvira entregó y Martín giró.',
      },
    ],
    closing: 'Ane invita a Leire a escribir una nueva placa que haga justicia a todos.',
  },
  12: {
    passage:
      'Antes de elegir las palabras, Leire encuentra un telegrama de Julián. «Desde la otra orilla autorizo que la sala se use como refugio». El sello marca las ocho y media de aquella noche. La factura, el diario, la libreta de Martín y la carta de Inés siguen sobre la mesa.',
    tasks: [
      {
        kind: 'select',
        ask: '¿Qué ocurrió después de la autorización y antes de las nueve?',
        facts: ['Martín abrió la puerta con la llave de Elvira.'],
        distractors: [
          'Julián cruzó el puente para abrir en persona.',
          'Inés ya había repartido el pan.',
          'Las familias ya dormían en la sala.',
        ],
        why: 'El telegrama es de las ocho y media. Martín anotó la apertura a las ocho y cincuenta y cinco e Inés describió la entrega de la llave.',
      },
      {
        kind: 'pair',
        ask: 'Une cada papel con la conclusión que puedes defender.',
        pairs: [
          ['Telegrama', 'Autorización'],
          ['Diario', 'Paradero de Julián'],
          ['Factura', 'Copia de Elvira'],
          ['Carta', 'Quién giró la llave'],
          ['Libreta', 'Hora de apertura'],
        ],
        why: 'Cada fuente responde a una pregunta diferente. Distingue la decisión, la presencia, la posesión, la acción y la hora.',
      },
      {
        kind: 'select',
        ask: '¿Qué inscripción respeta mejor el conjunto de las pruebas?',
        facts: [
          'Julián autorizó el refugio. Elvira prestó la llave y Martín abrió. El pueblo acogió a las familias.',
        ],
        distractors: [
          'Julián volvió con una copia y abrió la sala con ayuda de Martín.',
          'Sin permiso de Julián, Elvira abrió la sala mientras Martín anotaba la hora.',
          'El alcalde forzó la puerta y autorizó el refugio a las nueve.',
        ],
        why: 'El telegrama explica el papel de Julián sin contradecir su diario. La carta identifica a quienes hicieron posible la apertura.',
      },
    ],
    closing:
      'Leire devuelve el libro al banco bajo las glicinias. Debajo de la pregunta escribe otra. «¿Qué historia contarías si solo hubieras leído la placa?»',
  },
};

export function archiveChoices(task: Task, random = Math.random) {
  const size =
    task.kind === 'pair'
      ? task.pairs.length
      : task.kind === 'order'
        ? task.items.length
        : task.facts.length + task.distractors.length;
  const ids = Array.from({ length: size }, (_, i) => i);
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  if (task.kind !== 'select' && ids.every((id, i) => i === id)) ids.push(ids.shift()!);
  return ids;
}

export function archiveCheck(task: Task, answers: number[]) {
  const required =
    task.kind === 'pair'
      ? task.pairs.length
      : task.kind === 'order'
        ? task.items.length
        : task.facts.length;
  if (answers.length !== required || new Set(answers).size !== required) return false;
  return Array.from(answers).every((answer, i) =>
    task.kind === 'select'
      ? Number.isInteger(answer) && answer >= 0 && answer < required
      : answer === i,
  );
}
