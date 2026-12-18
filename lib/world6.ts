// Cada expediente es independiente. Una respuesta incorrecta se corrige antes
// de avanzar, incluso si el lector ya superó otra pregunta del mismo paso.
type Task = {
  prompt: string;
  options: string[];
  key: number[];
  ordered?: boolean;
  tip: string;
  reason: string;
};
type File = {
  documents: [string, string][];
  memory?: boolean;
  tasks: Task[];
};
function task(
  prompt: string,
  options: string[],
  key: number[],
  tip: string,
  reason: string,
  ordered = false,
): Task {
  return { prompt, options, key, tip, reason, ordered };
}
function classify(sentence: string, answer: number, tip: string, reason: string) {
  return task(
    sentence,
    ['Lo confirma el registro', 'Contradice el registro', 'Faltan datos'],
    [answer],
    tip,
    reason,
  );
}
export const files: Partial<Record<number, File>> = {
  1: {
    documents: [
      [
        'Turno de noche · Leire',
        'El cielo se había despejado cuando subí al observatorio. Anoté dos destellos al norte. Un momento antes había apagado la luz de la mesa para que el cristal no me devolviera mi propia cara. La cúpula llevaba abierta desde mi llegada.',
      ],
    ],
    tasks: [
      task(
        '¿En qué orden ocurrió?',
        ['Abrir la cúpula', 'Apagar la luz de la mesa', 'Anotar dos destellos'],
        [0, 1, 2],
        '«Un momento antes» te lleva hacia atrás. ¿Qué estaba abierto ya entonces?',
        'Al contar una historia podemos retroceder en el tiempo. Aquí el último enunciado describe el primer hecho.',
        true,
      ),
    ],
  },
  2: {
    documents: [
      [
        'Borrador de Leire',
        'A las diez y cuarto apareció otro par de destellos blancos. Duraron apenas un segundo. Alguien me estaba llamando desde la nieve, seguro. Quizá fuera el guarda que subió ayer.',
      ],
    ],
    tasks: [
      task(
        '¿Qué dos detalles podría comprobar una grabación con hora y color?',
        [
          'La intención de pedir ayuda',
          'La hora del segundo par',
          'La identidad del guarda',
          'El color de la luz',
        ],
        [1, 3],
        'Imagina el vídeo sin narrador. ¿Qué información conserva?',
        'La cámara mostraría dos luces blancas a las 22:15. Saber quién las encendió y para qué exige otras pruebas.',
      ),
    ],
  },
  3: {
    memory: true,
    documents: [
      [
        'Radio · Amaia, técnica de guardia',
        '«Tenemos tres cámaras. Mirador apunta al valle y graba sin sonido. Cima mira al norte y guarda una foto cada minuto. El equipo del refugio, Abedul, filma la ladera norte sin interrupciones. Si necesitas el vídeo, llámame antes del relevo de medianoche».',
      ],
    ],
    tasks: [
      task(
        '¿Qué equipo cubre el norte sin dejar huecos entre imágenes?',
        ['Mirador', 'Cima', 'Abedul'],
        [2],
        'Cruza dos datos, orientación y frecuencia.',
        'Abedul cubre el norte de forma continua. Cima podría perder un destello breve entre dos fotos.',
      ),
      task(
        '¿Qué dos límites mencionó Amaia?',
        [
          'El relevo es a las doce de la noche',
          'Mirador carece de audio',
          'Abedul pierde la señal a medianoche',
          'Cima fotografía cada segundo',
        ],
        [0, 1],
        'Distingue el horario del personal de la duración de la grabación.',
        'El relevo afecta a la llamada. La única limitación de sonido mencionada era la de Mirador.',
      ),
    ],
  },
  4: {
    documents: [
      [
        'Reloj de la cúpula',
        'Leire marcó las 22:15 con el reloj de la cúpula, sincronizado con la radio.',
      ],
      [
        'Mensaje de Amaia',
        '«Abedul sigue adelantado tres minutos. Encontré tres clips con dos fogonazos cada uno. Las etiquetas aún tienen la hora de la cámara».',
      ],
    ],
    tasks: [
      task(
        '¿Qué etiqueta corresponde a las 22:15 de Leire?',
        ['22:12', '22:15', '22:18'],
        [2],
        'Cuando en el observatorio son las diez, la cámara ya marca las diez y tres.',
        'Un reloj adelantado etiqueta el mismo instante con una hora posterior.',
      ),
      task(
        'El clip correcto muestra dos puntos blancos junto a una puerta. ¿Qué permite concluir?',
        ['Alguien pidió ayuda', 'La cámara también captó las luces', 'La puerta estaba abierta'],
        [1],
        'La proximidad a una puerta no identifica a una persona.',
        'Dos fuentes coinciden en el momento. Aún falta identificar el origen de la luz.',
      ),
    ],
  },
  6: {
    documents: [
      [
        'Parte del refugio',
        '22:12 · Se corta la corriente de la red.\n22:14 · El generador alimenta solo la radio y el foco de la puerta.\n22:20 · Regresa la corriente.',
      ],
      [
        'Registro de Abedul',
        '22:18 · Dos destellos junto a la puerta. El reloj de Abedul lleva tres minutos de adelanto.',
      ],
    ],
    tasks: [
      task(
        'Ordena los hechos según la hora real.',
        ['Corte de red', 'Arranque del generador', 'Destellos', 'Regreso de la corriente'],
        [0, 1, 2, 3],
        'Corrige primero la hora del vídeo. Luego intercala ese hecho entre las entradas del parte.',
        'Los destellos ocurrieron a las 22:15, un minuto después del arranque.',
        true,
      ),
      task(
        '¿Qué afirmación sigue siendo posible?',
        [
          'La red se había recuperado antes del vídeo',
          'El foco pudo encenderse durante el corte',
          'El generador encendió todas las habitaciones',
        ],
        [1],
        'Comprueba qué aparatos quedaron conectados al generador.',
        'El parte explica cómo pudo funcionar el foco, pero no prueba que fuera la fuente.',
      ),
    ],
  },
  7: {
    memory: true,
    documents: [
      [
        'Placa bajo la radio',
        '«Durante el relevo enviamos dos destellos blancos y uno ámbar, en ese orden. Si la cúpula nos ve, responde con una sola luz blanca. Si no recibe la serie completa, pide confirmación por radio».',
      ],
      ['Leire', 'Dejé el dedo a un centímetro del interruptor. Solo había visto el par blanco.'],
    ],
    tasks: [
      task(
        'Reconstruye la serie del refugio y la respuesta luminosa que correspondería a la serie completa.',
        ['Primer blanco', 'Segundo blanco', 'Ámbar del refugio', 'Blanco de la cúpula'],
        [0, 1, 2, 3],
        'Separa lo que transmite el refugio de lo que devuelve la cúpula.',
        'La lámpara ámbar cierra el mensaje. La respuesta blanca viene después.',
        true,
      ),
      task(
        '¿Cómo debe responder Leire a lo que vio realmente?',
        ['Con una luz blanca', 'Pidiendo confirmación por radio', 'Repitiendo los dos blancos'],
        [1],
        '¿La serie observada coincide con la que has reconstruido?',
        'Al faltar el cierre ámbar corresponde hablar por radio.',
      ),
    ],
  },
  8: {
    documents: [
      [
        'Transcripción de radio',
        'Guarda · «Pulsé los dos botones, blanco y ámbar. Desde dentro no veo el foco».',
      ],
      ['Consola', '22:15 · Orden blanca recibida dos veces. Orden ámbar recibida una vez.'],
      ['Nota técnica', 'La consola registra las órdenes incluso con la bombilla fundida.'],
    ],
    tasks: [
      classify(
        '«La consola recibió la orden ámbar».',
        0,
        'Busca el registro que cuenta las órdenes.',
        'La consola presenta una entrada ámbar.',
      ),
      classify(
        '«La lámpara emitió luz ámbar».',
        2,
        '¿El sensor mide la luz o el botón?',
        'Una orden registrada no acredita que el foco se encendiera.',
      ),
      classify(
        '«El guarda vio la luz desde el interior».',
        1,
        'Vuelve a las palabras exactas del guarda.',
        'El guarda declaró que no podía ver el foco desde dentro.',
      ),
    ],
  },
  9: {
    documents: [
      [
        'Dos hipótesis',
        'La bombilla ámbar pudo fallar. O quizá se encendió, pero algo ocultó la luz hacia la cúpula. Amaia tiene una cámara portátil y el guarda puede repetir la serie.',
      ],
      [
        'Condiciones',
        'Hay que distinguir las dos explicaciones en una misma prueba. Hasta terminarla, nada de cambiar piezas ni despejar la puerta.',
      ],
    ],
    tasks: [
      task(
        'Elige dos acciones que juntas permitan comparar el mismo destello desde ambos extremos.',
        [
          'Filmar junto a la lámpara durante la serie',
          'Limpiar la puerta antes de repetir',
          'Observar desde la cúpula durante esa serie',
          'Consultar solo el contador de órdenes',
          'Probar otra bombilla al amanecer',
        ],
        [0, 2],
        'Compara una observación sin obstáculos con otra desde lejos sin alterar el montaje.',
        'Una prueba simultánea mantiene las mismas condiciones en ambos puntos.',
      ),
      task(
        'La cámara cercana ve el ámbar y Leire no. ¿Qué descarta esta prueba?',
        [
          'Que algo bloquee la vista',
          'Que el ámbar haya fallado en esta repetición',
          'Que el ámbar fallara en el primer intento',
        ],
        [1],
        'Delimita a qué instante pertenece la nueva observación.',
        'Solo podemos descartar el fallo de la bombilla durante esta prueba.',
      ),
    ],
  },
  10: {
    memory: true,
    documents: [
      [
        'Cuaderno de Amaia',
        'En la puerta hay dos lámparas. La blanca está arriba. Bajo ella, la ámbar queda a la altura de una placa metálica que el viento ha girado. Desde un lado veo las dos. Desde la marca azul, alineada con el observatorio, solo veo la superior.',
      ],
      [
        'Prueba de las 23:10',
        'El guarda sujeta la placa paralela a la pared. Leire ve la serie completa. Al soltarla, el viento la cruza otra vez y vuelve a faltar la última luz.',
      ],
    ],
    tasks: [
      task(
        'Reconstruye la vista desde la marca azul. Selecciona dos detalles.',
        [
          'Blanca en lo alto',
          'Ámbar arriba',
          'Placa a la altura de la lámpara inferior',
          'Placa sobre las dos lámparas',
          'Dos luces visibles con la placa cruzada',
        ],
        [0, 2],
        'Imagina primero las alturas y luego la línea de visión.',
        'La placa tapa la lámpara inferior desde la trayectoria que sigue la mirada de Leire.',
      ),
      task(
        'Ordena la prueba desde el momento en que interviene el guarda.',
        ['Sujeta la placa', 'Se ve la serie completa', 'Suelta la placa', 'Desaparece el ámbar'],
        [0, 1, 2, 3],
        'Busca la acción y su efecto. Repite con la acción contraria.',
        'El cambio se repitió al invertir la intervención, un dato más fuerte que una coincidencia.',
        true,
      ),
    ],
  },
  11: {
    documents: [
      [
        'Edición de madrugada',
        'El boletín anuncia que una placa ocultó el ámbar a las 22:15. Cita dos fuentes. El diario de Leire relata su prueba de las 23:10. La crónica del valle reproduce ese mismo diario.',
      ],
      [
        'Archivo de Amaia',
        'Quedan dos archivos originales. Una foto lateral tomada a las 23:10 y la grabación de Abedul de las 22:18, hora de cámara, con tres minutos de adelanto.',
      ],
    ],
    tasks: [
      task(
        '¿Qué dos textos dependen de la misma observación?',
        ['El diario de Leire', 'La grabación de Abedul', 'La crónica del valle', 'La foto lateral'],
        [0, 2],
        'Sigue el origen de las palabras, aunque cambie la publicación.',
        'La crónica reproduce el diario. Contarla dos veces exageraría el apoyo al titular.',
      ),
      task(
        '¿Qué archivo conviene examinar para verificar la posición de la placa en el primer incidente?',
        ['La foto lateral', 'La grabación de Abedul', 'La crónica', 'El diario de las 23:10'],
        [1],
        'Corrige el reloj y compara el instante con el titular.',
        'La grabación corresponde al instante buscado. Hay que comprobar si permite distinguir la placa.',
      ),
      task(
        'La puerta se ve, pero el borde de la placa queda fuera del encuadre. ¿Cómo editarías el titular?',
        [
          'Placa confirmada a las 22:15',
          'La placa queda descartada',
          'La prueba posterior apunta a la placa',
        ],
        [2],
        'Que algo quede fuera de plano no indica que esté ausente.',
        'La prueba explica un mecanismo plausible. El encuadre deja abierta la primera causa.',
      ),
    ],
  },
  12: {
    memory: true,
    documents: [
      [
        'Última página · 23:55',
        'Faltan cinco minutos para el relevo. Leire escribe para quien ocupará su silla. A las 22:15 se vieron dos destellos blancos. La consola registró la orden ámbar. Ninguna imagen muestra la posición de la placa en aquel instante.',
      ],
      [
        'Anexo firmado',
        'A las 23:10 se comprobó que la placa cruzada ocultaba el ámbar desde la cúpula. A las 23:50 el guarda fijó la placa a la pared. Ambos puestos vieron la nueva serie completa. La norma exige una respuesta blanca tras una serie completa y confirmación por radio si falta una luz.',
      ],
    ],
    tasks: [
      task(
        'Parte de relevo · conserva solo los tres hechos comprobados.',
        [
          'Hubo una orden ámbar a las 22:15',
          'Se demostró la causa a las 22:15',
          'La placa ocultó el ámbar en la prueba',
          'Ambos puestos vieron la última serie',
          'Hubo que cambiar la bombilla',
        ],
        [0, 2, 3],
        'Separa el primer registro de la reproducción posterior.',
        'El registro demuestra una orden, la prueba demuestra un mecanismo y la última serie confirma la visibilidad.',
      ),
      task(
        'Reconstruye el hilo del informe, desde el incidente hasta la respuesta que toca enviar.',
        [
          'Se observan dos blancos',
          'Se prueba con la placa cruzada',
          'Se fija la placa',
          'Se verifica la serie completa',
          'Se responde con un blanco',
        ],
        [0, 1, 2, 3, 4],
        'Sitúa primero el cambio permanente, luego su verificación y por último la respuesta.',
        'La última serie ya está completa. Leire puede devolver un destello.',
        true,
      ),
      task(
        '¿Qué frase dejarías al siguiente turno para que no herede una certeza falsa?',
        [
          'La placa pudo ocultar la primera luz ámbar. Si vuelve a faltar, confirma por radio.',
          'Si falta el ámbar, da siempre por hecho que la placa se ha soltado.',
          'Como la primera causa es incierta, ignora las próximas señales.',
          'Todo quedó demostrado al fijar la placa. Responde aunque solo veas dos luces.',
        ],
        [0],
        'Necesitas una frase que respete tanto la incertidumbre como el protocolo.',
        'Leire pulsa una vez. Al otro lado de la nieve alguien apaga la radio y se quita los guantes. En el cuaderno deja una última línea. «Hoy aprendí a distinguir lo que vi de lo que imaginé. Te toca mirar».',
      ),
    ],
  },
};
export function solved(t: Task, answer: readonly number[]) {
  return (
    answer.length === t.key.length &&
    (t.ordered
      ? t.key.every((id, i) => answer[i] === id)
      : t.key.every((id) => answer.includes(id)))
  );
}
export function shuffled(t: Task, random = Math.random) {
  const ids = t.options.map((_, i) => i);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  if (t.ordered && solved(t, ids)) ids.push(ids.shift()!);
  return ids;
}
