// Cada noticia es ficción. La actualización se reserva hasta la decisión final.
export type Edition = {
  id: string;
  title: string;
  section: string;
  question: string;
  lines: string[];
  evidence: number[];
  clue: string;
  reason: string;
  // Reconstrucción sin el texto. Las alternativas compiten por un mismo hueco.
  memory: [label: string, fact: string, alternative: string, extra: string][];
  update: string;
  headlines: [headline: string, feedback: string][];
  publish: number;
  tip: string;
};

export const editions: Edition[] = [
  {
    id: 'panaderia',
    title: 'La noche del Rialto',
    section: 'Cultura',
    question: '¿Qué dos frases permiten saber por qué se cortó la película?',
    lines: [
      'El viernes, el Rialto estrenó una película en su terraza.',
      'A las diez de la noche, la pantalla se quedó en negro.',
      'La cabina seguía con luz y el proyector de reserva tampoco recibió imagen.',
      'Al cambiar solo el cable de vídeo, los dos proyectores volvieron a funcionar.',
      'El público se quedó hasta los créditos.',
    ],
    evidence: [2, 3],
    clue: 'Busca lo que falló en ambos equipos y qué se cambió para recuperarlos.',
    reason:
      'Los dos proyectores compartían una conexión. Cambiar solo el cable devolvió la imagen en ambos.',
    memory: [
      ['Lugar', 'Terraza', 'Patio', 'Vestíbulo'],
      ['Hora del corte', '22:00', '21:00', '23:00'],
      ['Pieza cambiada', 'Cable', 'Lámpara', 'Fusible'],
    ],
    update:
      'La técnica prueba el cable retirado en otra sala. Allí funciona. Al mover el conector de la terraza, la imagen vuelve a cortarse.',
    headlines: [
      [
        'Un cable roto deja al Rialto sin cine',
        'El cable funcionó en otra sala. ¿Qué pasó al mover la conexión?',
      ],
      [
        'Un falso contacto, principal sospechoso en el Rialto',
        'El fallo reapareció al mover el conector. Es la mejor pista de momento, aunque queda revisar la instalación.',
      ],
      [
        'Un apagón general interrumpe el estreno',
        'La cabina conservó la luz. Una pantalla negra admite varias causas.',
      ],
    ],
    publish: 1,
    tip: 'Comprueba si la última prueba sostiene tu primera explicación.',
  },
  {
    id: 'audio',
    title: 'La foto del espigón',
    section: 'Puerto',
    question: '¿Qué dos frases sitúan la foto respecto al cierre del puerto?',
    lines: [
      'A las 08:40 la redacción recibió una foto de un barco junto al espigón.',
      'La cámara registró la toma a las 08:05.',
      'El barco lucía una bandera azul.',
      'Capitanía cerró el puerto a las 08:20.',
      'La radio anunció el cierre a las 08:30.',
    ],
    evidence: [1, 3],
    clue: 'Separa el momento de hacer la foto del momento de recibirla.',
    reason:
      'La cámara marca las 08:05 y el cierre fue a las 08:20. Con esos relojes, la foto sería anterior.',
    memory: [
      ['Hora de la cámara', '08:05', '08:15', '08:25'],
      ['Cierre', '08:20', '08:30', '08:10'],
      ['Recepción de la foto', '08:40', '08:35', '08:50'],
    ],
    update:
      'La fotógrafa confirma que el reloj de la cámara iba 20 minutos atrasado. El reloj de Capitanía estaba en hora.',
    headlines: [
      [
        'La foto se tomó 15 minutos antes del cierre',
        'Las 08:05 son la hora sin corregir. Un reloj atrasado marca una hora anterior a la real.',
      ],
      [
        'El barco salió del puerto tras la prohibición',
        'La imagen sitúa al barco junto al espigón. ¿Demuestra en qué dirección navegaba?',
      ],
      [
        'La cámara captó el barco cinco minutos después del cierre',
        'Las 08:05 de la cámara eran las 08:25 reales. El puerto cerró a las 08:20. Desconocemos cuándo salió el barco.',
      ],
    ],
    publish: 2,
    tip: 'Corrige la hora de la toma antes de compararla con el cierre.',
  },
  {
    id: 'butacas',
    title: 'Voces del último bus',
    section: 'Ciudad',
    question: '¿Qué dos frases muestran a quién deja fuera el sondeo?',
    lines: [
      'La ciudad quiere saber si el último bus sirve a todo el personal del hospital.',
      'El trayecto termina en la estación.',
      'Solo se entrevistó a quienes ya viajaban en ese bus.',
      'Nueve de cada diez personas entrevistadas aprobaron el horario.',
      'El cuestionario tenía cuatro preguntas.',
    ],
    evidence: [0, 2],
    clue: 'Compara el grupo que importa con el que pudo responder.',
    reason:
      'El hospital también tiene personal que no usa el bus. Esas personas no pudieron participar a bordo.',
    memory: [
      ['Centro', 'Hospital', 'Universidad', 'Museo'],
      ['Entrevistas', 'A bordo', 'En la estación', 'Por teléfono'],
      ['Aprobación', '9 de 10', '7 de 10', '8 de 10'],
    ],
    update:
      'El turno de noche termina diez minutos después de que pase el último bus. Nadie de ese turno pudo contestar.',
    headlines: [
      [
        'El sondeo del bus deja fuera al turno de noche',
        'La forma de recoger respuestas excluyó precisamente a un grupo al que el horario impide viajar.',
      ],
      [
        'El 90 % del hospital aprueba el último bus',
        'Ese porcentaje corresponde a quienes respondieron a bordo. ¿Quién se quedó fuera?',
      ],
      [
        'Todo el turno de noche pide otro autobús',
        'Conocemos el horario del turno. Aún falta preguntar qué transporte prefiere.',
      ],
    ],
    publish: 0,
    tip: 'Delimita a quién se refiere cada porcentaje.',
  },
  {
    id: 'tazas',
    title: 'Dos orillas',
    section: 'Medioambiente',
    question: '¿Qué dos frases permiten comparar la densidad de residuos en las orillas?',
    lines: [
      'El domingo se limpiaron dos tramos del río.',
      'En la orilla este se recogieron 12 botellas en 300 metros.',
      'Participaron veinte voluntarios.',
      'En la oeste aparecieron 6 botellas en 100 metros.',
      'Las bolsas se pesaron al acabar.',
    ],
    evidence: [1, 3],
    clue: 'Necesitas el número de botellas y la distancia recorrida en cada orilla.',
    reason: 'Por cada cien metros encontraron cuatro botellas al este y seis al oeste.',
    memory: [
      ['Botellas al este', '12', '10', '18'],
      ['Tramo este', '300 m', '200 m', '400 m'],
      ['Botellas al oeste', '6', '4', '8'],
    ],
    update:
      'Corrección de última hora. El tramo oeste medía 150 metros. Los demás datos eran correctos.',
    headlines: [
      [
        'El este duplica la densidad de residuos',
        'Has comparado los totales. El equipo del este también recorrió el doble de distancia.',
      ],
      [
        'Las dos orillas empatan en botellas por metro',
        '12 en 300 metros y 6 en 150 equivalen a cuatro botellas por cada cien metros en ambos tramos.',
      ],
      [
        'El oeste acumula más botellas por metro',
        'Eso encajaba con el primer informe. Repite la comparación usando la distancia corregida.',
      ],
    ],
    publish: 1,
    tip: 'Expresa las dos cantidades para tramos de 150 metros.',
  },
  {
    id: 'terraza',
    title: 'La beca de Vera',
    section: 'Educación',
    question: '¿Qué tres frases definen si Vera puede competir por la beca?',
    lines: [
      'La escuela ofrece una beca para estudiar fotografía.',
      'Exige tener al menos 18 años al cierre del plazo.',
      'Hay que entregar una serie de seis fotos antes del lunes.',
      'Vera tiene 18 años y envió sus seis imágenes el domingo.',
      'Un jurado escogerá una serie entre las admitidas.',
    ],
    evidence: [1, 2, 3],
    clue: 'Necesitas las dos condiciones y los datos de la candidata.',
    reason: 'Vera alcanza la edad mínima y envió la serie a tiempo. Puede entrar en la selección.',
    memory: [
      ['Edad de Vera', '18 años', '19 años', '20 años'],
      ['Serie', '6 fotos', '5 fotos', '8 fotos'],
      ['Envío', 'Domingo', 'Sábado', 'Lunes'],
    ],
    update:
      'La escuela confirma que Vera y otras cuatro personas cumplen los requisitos. Mañana se reúne el jurado.',
    headlines: [
      [
        'Vera gana la beca de fotografía',
        'La admisión solo da acceso a la selección. Falta la decisión del jurado.',
      ],
      [
        'Vera tiene un 20 % de posibilidades de ganar',
        'Hay cinco candidaturas, pero el jurado elige por mérito. No se ha anunciado un sorteo.',
      ],
      [
        'Vera, entre las cinco candidaturas admitidas',
        'Se confirmó la admisión de cinco personas. El resultado depende aún de la deliberación.',
      ],
    ],
    publish: 2,
    tip: 'Distingue lo que ya ha pasado de la decisión que sigue pendiente.',
  },
  {
    id: 'zumbido',
    title: 'La tinta invisible',
    section: 'Ciencia',
    question: '¿Qué dos frases revelan que el ensayo cambió dos cosas a la vez?',
    lines: [
      'El archivo investiga si el sol borra la tinta.',
      'Imprimió dos copias con la misma tinta.',
      'Una quedó al sol sobre papel reciclado.',
      'La otra se guardó a oscuras sobre papel de algodón.',
      'Al mes, la primera apenas se leía.',
    ],
    evidence: [2, 3],
    clue: 'Compara los materiales y la iluminación de las dos copias.',
    reason:
      'Las copias diferían en luz y tipo de papel. El primer ensayo deja abiertas las dos explicaciones.',
    memory: [
      ['Copia al sol', 'Reciclado', 'Algodón', 'Cartulina'],
      ['Copia a oscuras', 'Algodón', 'Reciclado', 'Cartulina'],
      ['Duración', 'Un mes', 'Una semana', 'Dos meses'],
    ],
    update:
      'Repiten la prueba con dos hojas de algodón idénticas. Solo cambia la exposición a la luz. Vuelve a perder color la copia al sol.',
    headlines: [
      [
        'La nueva prueba apunta al efecto de la luz en esta tinta',
        'Al mantener el papel y cambiar la luz, se reduce la ambigüedad. Para generalizar harían falta otras tintas y más ensayos.',
      ],
      [
        'El papel reciclado es la causa del deterioro',
        'En la segunda prueba no había papel reciclado y el color también se perdió.',
      ],
      [
        'El sol destruye todas las tintas en un mes',
        'La prueba usó una sola tinta. ¿Hasta dónde llega esa evidencia?',
      ],
    ],
    publish: 0,
    tip: 'Busca el titular más preciso que admite este ensayo.',
  },
  {
    id: 'maleta',
    title: 'El directo de las ocho',
    section: 'Radio',
    question: '¿Qué tres frases contienen los límites para elegir la conexión?',
    lines: [
      'El equipo va a emitir un concierto en directo.',
      'Necesita llegar antes de las 20:00.',
      'El viaje puede costar hasta 30 €.',
      'El técnico lleva un violonchelo que debe viajar en cabina.',
      'La emisora tiene su sede junto al mercado.',
    ],
    evidence: [1, 2, 3],
    clue: 'Reúne la hora límite, el presupuesto y el requisito del instrumento.',
    reason:
      'Llegar justo a las ocho es tarde. Gastar exactamente treinta euros sí está permitido. El instrumento va en cabina.',
    memory: [
      ['Hora límite', '20:00', '21:00', '19:00'],
      ['Presupuesto', '30 €', '35 €', '25 €'],
      ['Instrumento', 'Violonchelo', 'Contrabajo', 'Violín'],
    ],
    update:
      'Solo quedan tres billetes. Norte llega a las 20:00 por 24 € con cabina. Sur llega a las 19:50 por 30 € con cabina. Mar llega a las 19:30 por 20 € con el instrumento en bodega.',
    headlines: [
      [
        'Norte permite emitir a tiempo por 24 €',
        'Llegar a las ocho en punto incumple el requisito de estar allí antes de esa hora.',
      ],
      [
        'Sur salva el directo sin superar el presupuesto',
        'Sur llega diez minutos antes, permite llevar el instrumento en cabina y cuesta exactamente el máximo autorizado.',
      ],
      [
        'Mar resuelve el viaje por solo 20 €',
        'La oferta más barata obliga a dejar el violonchelo en la bodega.',
      ],
    ],
    publish: 1,
    tip: 'Comprueba cada opción contra los tres requisitos, incluido el equipaje.',
  },
];
