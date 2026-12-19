// Fixed order: the index is part of the stored result. Append only.
// Each delayed question tests a different detail from the initial three.
export const extraTexts = [
  {
    title: 'Los mapas del domingo',
    text: 'El museo del puerto imprimía cien mapas cada domingo. Al cerrar, casi nunca sobraba uno. Cuando la imprenta anunció una subida de precios, la directora pidió a Bruno que averiguara cuántos visitantes se quedarían sin mapa si encargaban solo ochenta. Durante cuatro domingos, Bruno contó a quienes entraban y preguntó a la salida qué habían usado para orientarse.\n\nLa mitad de las familias compartía un solo ejemplar. Muchos mapas acababan en una papelera junto al ascensor, todavía doblados. Bruno puso allí una bandeja azul con un cartel que invitaba a devolver los ejemplares limpios. El domingo siguiente imprimieron ochenta mapas. Al mediodía ya habían entregado noventa y tres y aún quedaban seis en el mostrador.',
    questions: [
      [
        '¿Qué motivó el recuento?',
        'El precio de la impresión',
        'La apertura de otra sala',
        'Las quejas por las colas',
        0,
      ],
      [
        '¿Cómo repartieron más mapas de los que imprimieron?',
        'Compraron un segundo lote',
        'Reutilizaron las devoluciones',
        'Cada familia recibió dos',
        1,
      ],
      [
        '¿Qué hacía la mitad de las familias?',
        'Usaba el móvil',
        'Dejaba el museo sin mapa',
        'Compartía un ejemplar',
        2,
      ],
    ],
  },
  {
    title: 'La sombra del campanario',
    text: 'En las fotos antiguas de una plaza, un reloj de piedra siempre marcaba las once. A Inés le extrañó que los puestos del mercado estuvieran ya vacíos en una de ellas. Su abuelo vendía fruta y nunca recogía antes de las dos. En el reverso de la foto alguien había anotado a lápiz una fecha de julio.\n\nInés volvió a la plaza ese mismo día del año y llevó una cinta roja. Cada hora tendía la cinta desde la base del campanario hasta el extremo de su sombra. A las tres, la punta de la sombra tocó la misma baldosa que en la foto. Al ampliar la imagen, Inés descubrió una grieta que atravesaba las dos agujas.',
    questions: [
      ['¿Qué hora indicaba el reloj en las fotos?', 'Las dos', 'Las tres', 'Las once', 2],
      [
        '¿Qué detalle del mercado le pareció extraño?',
        'Los puestos estaban vacíos',
        'Había puestos de libros',
        'La fruta seguía en cajas',
        0,
      ],
      [
        '¿Qué le permitió estimar la hora de la foto?',
        'La fecha de una factura',
        'La posición de la sombra',
        'La hora del reloj de piedra',
        1,
      ],
    ],
  },
  {
    title: 'Una función a oscuras',
    text: 'El teatro del barrio estrenaba una obra sobre una familia que se muda de casa. En el último ensayo falló la iluminación del escenario. Las luces de la sala seguían encendidas. Mientras llegaba el técnico, la directora pidió al reparto que ensayara entre las filas de butacas. Una actriz dejó una maleta verde al lado de un espectador invitado.\n\nHasta entonces, aquel espectador había entendido que la familia se iba de vacaciones. Al tener la maleta cerca pudo leer en una etiqueta las palabras «solo ida». El técnico arregló el foco antes de cenar. Para el estreno, la directora recuperó la luz del escenario y decidió mantener el paseo entre el público.',
    questions: [
      ['¿Qué falló en el ensayo?', 'El sonido', 'La luz del escenario', 'La luz de la sala', 1],
      [
        '¿Qué hizo cambiar de opinión al invitado?',
        'Una frase del técnico',
        'La música del final',
        'Una etiqueta que pudo leer',
        2,
      ],
      [
        '¿Qué conservaron para el estreno?',
        'El recorrido entre butacas',
        'El escenario a oscuras',
        'Una cena con el público',
        0,
      ],
    ],
  },
  {
    title: 'El tercer buzón',
    text: 'En una cooperativa de bicicletas había dos buzones junto a la puerta. En uno se dejaban encargos para el taller y en otro, sugerencias para el barrio. Cada viernes, dos voluntarias abrían los sobres. Encontraban muchas peticiones de aparcabicis, pero casi ninguna indicaba una calle concreta. Sin direcciones, el ayuntamiento no podía enviar a nadie a medir el espacio.\n\nDurante un mes añadieron un tercer buzón en el mercado. A su lado dejaron un plano dividido en cuadrados y tarjetas con espacio para apuntar una letra y un número. Recibieron menos propuestas que de costumbre. Sin embargo, esa primavera pudieron visitar nueve lugares y en tres de ellos había sitio para instalar soportes.',
    questions: [
      [
        '¿Qué dato solía faltar?',
        'La ubicación',
        'El nombre del taller',
        'El precio de la bicicleta',
        0,
      ],
      [
        '¿Qué representaban las letras y los números?',
        'Los turnos de los socios',
        'Las medidas del soporte',
        'Las zonas del plano',
        2,
      ],
      [
        '¿Qué ocurrió con las nuevas propuestas?',
        'Todas se aprobaron',
        'Fueron menos, pero permitieron hacer visitas',
        'Se duplicaron las peticiones',
        1,
      ],
    ],
  },
  {
    title: 'La sala de los ecos',
    text: 'La emisora municipal grababa entrevistas en una antigua aula de música. Las voces se oían claras por la mañana y tenían un eco molesto por la tarde. El encargado sospechaba del tráfico. Para comprobarlo, grabó el mismo párrafo junto a la ventana a las nueve y a las cinco. En ambas grabaciones se oía pasar el tranvía.\n\nUna estudiante señaló que por la mañana se reunía allí un coro de veinte personas. Por la tarde solo quedaban las sillas. Colgaron dos cortinas gruesas en la pared del fondo y repitieron la grabación con la sala vacía. El eco casi desapareció. Antes de comprar más tela, acordaron probar qué ocurría al retirar una sola cortina.',
    questions: [
      ['¿Cuándo molestaba el eco?', 'Por la mañana', 'Solo los domingos', 'Por la tarde', 2],
      [
        '¿Qué otra diferencia encontró la estudiante?',
        'La ocupación de la sala',
        'La velocidad del tranvía',
        'El tamaño de la ventana',
        0,
      ],
      [
        '¿Para qué iban a retirar una cortina?',
        'Para ventilar el aula',
        'Para comprobar si bastaba con una',
        'Para volver a grabar al coro',
        1,
      ],
    ],
  },
  {
    title: 'El cuaderno de mareas',
    text: 'Nora guiaba paseos hasta una isla a la que se llegaba a pie con la marea baja. Guardaba en un cuaderno negro la hora de salida de cada grupo y la hora a la que regresaba el último visitante. Durante tres semanas, los paseos del sábado tardaron media hora más que los del martes. El sendero era idéntico.\n\nNora acompañó al grupo del sábado desde atrás. Junto al primer arco de roca, cada familia esperaba a que la anterior terminara de hacerse una foto. El martes casi nadie se detenía allí. Al sábado siguiente, Nora ofreció dos salidas separadas por quince minutos. Ambos grupos regresaron con tiempo suficiente para ver cómo el agua volvía a cubrir el camino.',
    questions: [
      [
        '¿Qué recorridos duraban más?',
        'Los del martes',
        'Los del sábado',
        'Los dos duraban igual',
        1,
      ],
      [
        '¿Dónde se acumulaba la espera?',
        'En el arco donde se hacían fotos',
        'En la taquilla de la isla',
        'En el camino cubierto de agua',
        0,
      ],
      [
        '¿Qué cambió Nora para la siguiente visita?',
        'La longitud de la ruta',
        'La dirección del paseo',
        'Los horarios de salida',
        2,
      ],
    ],
  },
  {
    title: 'La edición de la tarde',
    text: 'El periódico local publicó en portada una foto de una plaza llena de paraguas. El titular anunciaba una marcha contra el cierre de la piscina. Mateo reconoció el abrigo amarillo de su hermana junto a la fuente. Le llamó para preguntarle cómo había ido la marcha. Ella le contó que esa mañana había estado trabajando en otra ciudad.\n\nLa fotógrafa abrió la carpeta de imágenes del periódico y consultó la fecha del archivo. La plaza era la correcta, pero la foto se había tomado en noviembre, durante una feria del libro. En la edición de la tarde, el periódico mantuvo la noticia de la marcha, sustituyó la imagen y explicó el error a sus lectores.',
    questions: [
      [
        '¿Qué reconoció Mateo?',
        'Un abrigo de su hermana',
        'Su paraguas',
        'La cámara de una amiga',
        0,
      ],
      [
        '¿Cómo comprobaron cuándo se tomó la foto?',
        'Preguntaron en la piscina',
        'Consultaron la fecha del archivo',
        'Miraron el horario de la feria',
        1,
      ],
      [
        '¿Qué corrigió el periódico?',
        'La ubicación de la plaza',
        'El motivo de la marcha',
        'La fotografía de portada',
        2,
      ],
    ],
  },
  {
    title: 'Las dos vitrinas',
    text: 'Una pastelería ofrecía los mismos cuatro pasteles en dos vitrinas. En la entrada los nombres estaban escritos en pequeñas pizarras. En el fondo, cada nombre llevaba una frase sobre los ingredientes. El pastel de pera se vendía más en el fondo. El dueño pensó que la descripción convencía a quienes dudaban.\n\nPara comprobarlo, intercambió los carteles cada mañana durante ocho días y dejó los pasteles en sus sitios. Las ventas de pera siguieron siendo mayores en el fondo. Una dependienta le recordó que era allí donde se servía el café y donde los clientes esperaban su cambio. La semana siguiente decidieron anotar también cuántas personas se detenían delante de cada vitrina.',
    questions: [
      ['¿Qué intercambió el dueño?', 'Las vitrinas', 'Los pasteles', 'Los carteles', 2],
      [
        '¿Qué pasó con las ventas de pera?',
        'Siguieron siendo mayores en el fondo',
        'Se igualaron',
        'Subieron solo en la entrada',
        0,
      ],
      [
        '¿Qué iban a contar después?',
        'Los ingredientes de cada pastel',
        'Las personas que paraban en cada vitrina',
        'Los cafés que preparaba cada turno',
        1,
      ],
    ],
  },
] as const;
type Question = readonly [string, string, string, string, number];
export const followUps: readonly (readonly [Question, Question])[] = [
  [
    ['¿Con qué diferencia salían los trenes?', 'Diez minutos', 'Cuatro minutos', 'Media hora', 1],
    [
      '¿Dónde adelantaba un tren al otro?',
      'Al llegar a la capital',
      'Al salir del puerto',
      'A mitad del camino',
      2,
    ],
  ],
  [
    ['¿Qué planta sembraron?', 'Albahaca', 'Tomillo', 'Menta', 0],
    [
      '¿Cuándo se regaba en la plaza al principio?',
      'Cada dos días',
      'Cada mañana',
      'Solo los domingos',
      2,
    ],
  ],
  [
    [
      '¿Dónde estaba la papelera de los mapas?',
      'Junto a la caja',
      'Junto al ascensor',
      'En la entrada del puerto',
      1,
    ],
    ['¿De qué color era la bandeja?', 'Azul', 'Roja', 'Verde', 0],
  ],
  [
    ['¿En qué mes se tomó la foto?', 'Mayo', 'Septiembre', 'Julio', 2],
    ['¿Qué llevaba Inés para medir?', 'Una cinta roja', 'Una cadena', 'Una regla plegable', 0],
  ],
  [
    ['¿De qué color era la maleta?', 'Azul', 'Verde', 'Amarilla', 1],
    [
      '¿Cuándo reparó el técnico el foco?',
      'Al acabar el estreno',
      'Al día siguiente',
      'Antes de cenar',
      2,
    ],
  ],
  [
    ['¿Dónde instalaron el nuevo buzón?', 'En el mercado', 'Junto al taller', 'En la estación', 0],
    ['¿Qué día abrían los sobres?', 'Los martes', 'Los viernes', 'Los domingos', 1],
  ],
  [
    ['¿Qué vehículo se oía en las dos grabaciones?', 'Un autobús', 'Una moto', 'Un tranvía', 2],
    [
      '¿Qué grupo se reunía allí por la mañana?',
      'Un coro',
      'Una compañía de teatro',
      'Un equipo de radio',
      0,
    ],
  ],
  [
    ['¿Cómo llegaban a la isla?', 'En barco', 'A pie', 'En bicicleta', 1],
    ['¿De qué color era el cuaderno?', 'Marrón', 'Azul', 'Negro', 2],
  ],
  [
    [
      '¿En qué evento se tomó la foto original?',
      'Una feria del libro',
      'Una carrera',
      'Una fiesta de barrio',
      0,
    ],
    [
      '¿Dónde estaba la hermana durante la marcha?',
      'En la piscina',
      'Trabajando en otra ciudad',
      'Junto a la fuente',
      1,
    ],
  ],
  [
    ['¿Cuántos pasteles distintos ofrecían?', 'Seis', 'Dos', 'Cuatro', 2],
    ['¿Qué servían en el fondo del local?', 'Helado', 'Café', 'Chocolate', 1],
  ],
];
