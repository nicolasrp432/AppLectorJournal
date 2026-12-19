import type { Episode } from '../../lib/serials';

// La última sesión
export const valley: Episode[] = [
  {
    title: 'Un rollo entre las barras',
    story:
      'Mientras cerraba la segunda caja de la panadería, Clara descubrió bajo el mostrador una lata que un cliente había dejado para Leo. En la tapa se leía «El valle, 1978». Dentro había una película y un recibo del teatro. Clara llamó a Leo. Antes de colgar, le pidió que leyera en voz alta el número que figuraba en su copia del recibo.',
    transfer:
      'Recoges dos abrigos azules de la tintorería. El tuyo tiene un resguardo con un código que también figura en la etiqueta interior.',
    tasks: [
      {
        skill: 'detail',
        ask: '¿Qué acompañaba a la película dentro de la lata?',
        options: ['Un recibo del teatro', 'Una entrada de cine', 'Una nota de Clara'],
        why: 'El año estaba en la tapa. Dentro, junto a la película, había un recibo del teatro.',
      },
      {
        skill: 'sequence',
        ask: '¿Qué hizo Clara después de abrir la lata y antes de pedir el número?',
        options: ['Llamó a Leo', 'Cerró la segunda caja', 'Miró debajo del mostrador'],
        why: 'Primero encontró la lata. Ya con el recibo delante, llamó a Leo y le pidió el número.',
      },
      {
        skill: 'inference',
        ask: '¿Qué podría comprobar Clara al oír la cifra de Leo?',
        options: [
          'Si coinciden los dos recibos',
          'Si la cinta sigue en buen estado',
          'Si Leo aparece en la película',
        ],
        why: 'Ambos tienen un recibo. Comparar sus números permite vincular los documentos.',
      },
      {
        skill: 'inference',
        ask: '¿Cómo identificarías tu abrigo entre los dos?',
        options: [
          'Cotejando los códigos',
          'Comparando los tonos de azul',
          'Consultando la hora de cierre',
        ],
        why: 'El código vincula tu resguardo con una prenda concreta. Los dos abrigos son azules.',
      },
    ],
  },
  {
    title: 'Una fila sin nombres',
    story:
      'Los números coincidían. Leo encontró además la lista de quienes habían prestado películas al teatro. Junto al título de la lata faltaba el nombre del dueño. En el margen había un dibujo de un ancla. Inés reconoció el sello de la asociación del muelle y pidió las actas de aquel año. Aún quedaba por saber quién podía autorizar el pase.',
    transfer:
      'Una fotografía del álbum lleva un sello de la imprenta del barrio. La familia quiere invitar a la persona que hizo la foto a una exposición.',
    tasks: [
      {
        skill: 'main',
        ask: '¿Qué queda por resolver al final de la búsqueda?',
        options: [
          'Quién puede autorizar la proyección',
          'Qué número figura en el recibo',
          'Dónde se conservan las películas',
        ],
        why: 'La lista confirma un préstamo, pero la casilla del dueño está vacía.',
      },
      {
        skill: 'detail',
        ask: '¿Qué reconoció Inés en el margen?',
        options: ['Un ancla', 'Una barca', 'Una gaviota'],
        why: 'El ancla era la marca de la asociación del muelle.',
      },
      {
        skill: 'sequence',
        ask: '¿Qué pidió Inés a raíz del hallazgo en la lista?',
        options: [
          'Las actas de la asociación',
          'Un duplicado del recibo',
          'Las llaves de la cabina',
        ],
        why: 'Tras identificar el sello, Inés buscó los documentos de la asociación de aquel año.',
      },
      {
        skill: 'inference',
        ask: '¿Qué aporta el sello a la búsqueda?',
        options: [
          'Un lugar donde preguntar por la autoría',
          'La firma de quien tomó la fotografía',
          'El nombre de quien encargó las copias',
        ],
        why: 'Una imprenta puede conservar datos del encargo, aunque la marca por sí sola no identifica al fotógrafo.',
      },
    ],
  },
  {
    title: 'El permiso de Aurora',
    story:
      'El acta mencionaba a Aurora, antigua taquillera del ferry y autora de la película. A sus ochenta años aún recordaba el frío de aquel rodaje. Firmó un permiso para dos pases gratuitos en el teatro y pidió una butaca junto al pasillo. Vera propuso subir un fragmento a las redes del valle. Leo le pasó el documento con una palabra rodeada en rojo. «Teatro».',
    transfer:
      'Una ilustradora presta tres dibujos para el escaparate de una librería durante abril. La librera quiere imprimirlos en las bolsas que entregará ese mismo mes.',
    tasks: [
      {
        skill: 'detail',
        ask: '¿Qué asiento quería Aurora?',
        options: ['Junto al pasillo', 'En la primera fila', 'Cerca de la cabina'],
        why: 'Aurora pidió una butaca junto al pasillo sin especificar la fila.',
      },
      {
        skill: 'inference',
        ask: '¿Por qué rodeó Leo una palabra en rojo?',
        options: [
          'El permiso se limita a ese recinto',
          'El teatro es dueño de la película',
          'El aforo condiciona los dos pases',
        ],
        why: 'Aurora autorizó dos pases en el teatro. Publicar imágenes en redes sería otro uso.',
      },
      {
        skill: 'main',
        ask: '¿Qué anuncio se ajusta al documento de Aurora?',
        options: [
          'Dos sesiones gratuitas en el teatro',
          'Un estreno en línea y otro en la sala',
          'Dos funciones con entrada de pago',
        ],
        why: 'El anuncio debe conservar tres condiciones a la vez. Dos pases, gratuitos y en el teatro.',
      },
      {
        skill: 'inference',
        ask: '¿Qué falta por aclarar con la ilustradora?',
        options: [
          'Si permite imprimir los dibujos en bolsas',
          'Si presta los dibujos durante abril',
          'Si el escaparate puede mostrar tres obras',
        ],
        why: 'El mes y el escaparate están acordados. La impresión en bolsas queda fuera de lo descrito.',
      },
    ],
  },
  {
    title: 'La hora del muelle',
    story:
      'En la panadería, treinta vecinos votaron por una sesión a las siete y doce por otra a las nueve. Leo quiso programar las dos a las siete. Inés señaló la persiana. Clara cerraba a las seis y el turno de tarde del muelle terminaba a las ocho. Antes de enviar el cartel a imprenta, Leo se guardó una libreta y fue a esperar a los estibadores.',
    transfer:
      'El gimnasio pregunta por nuevos horarios durante la clase de las ocho de la mañana. Los socios que entrenan al salir del trabajo reciben el resultado por correo.',
    tasks: [
      {
        skill: 'sequence',
        ask: '¿En qué momento fue Leo al muelle?',
        options: [
          'Tras la votación, antes de imprimir',
          'Antes de que votaran los vecinos',
          'Una vez repartidos los carteles',
        ],
        why: 'Los votos ya estaban contados. La impresión seguía pendiente cuando Leo salió con la libreta.',
      },
      {
        skill: 'detail',
        ask: '¿Qué ocurría a las ocho de la tarde?',
        options: [
          'Terminaba el turno en el muelle',
          'Cerraba Clara la panadería',
          'Empezaba el pase más votado',
        ],
        why: 'El cierre era a las seis, el pase preferido a las siete y el fin del turno a las ocho.',
      },
      {
        skill: 'inference',
        ask: '¿Qué duda explica la visita de Leo?',
        options: [
          'Si falta la opinión del turno de tarde',
          'Si Clara contó dos veces algunos votos',
          'Si el muelle tiene espacio para una pantalla',
        ],
        why: 'Quienes salían a las ocho encontraban la panadería cerrada. Quizá su horario no estuviera representado.',
      },
      {
        skill: 'main',
        ask: '¿Qué debería recoger el gimnasio antes de decidir?',
        options: [
          'Las preferencias de quienes entrenan por la tarde',
          'Las direcciones de quienes leyeron el correo',
          'La edad media del grupo de la mañana',
        ],
        why: 'Comunicar el resultado a un grupo no recoge su opinión. Falta preguntar a los socios de la tarde.',
      },
    ],
  },
  {
    title: 'Los talones verdes',
    story:
      'Tras hablar con los estibadores, Leo anunció una sesión a las siete y otra a las nueve. La víspera, Mara llevó al taller los talones de reserva para hacer recuento. De los sesenta verdes del primer pase, seis se habían devuelto. De los veinte azules del segundo, cuatro. «En el primero hay más bajas», dijo Bruno. Mara puso los talones en montones de diez. Al terminar, Bruno miró de otra forma el montón azul.',
    transfer:
      'En una clase de treinta personas faltaron tres el lunes. En otra de diez faltaron dos. La directora compara el porcentaje de ausencias en las dos aulas.',
    tasks: [
      {
        skill: 'detail',
        ask: '¿Qué correspondía al pase de las nueve?',
        options: ['Veinte talones azules', 'Sesenta talones verdes', 'Veinte talones verdes'],
        why: 'La sesión de las nueve era la segunda, identificada con veinte talones azules.',
      },
      {
        skill: 'inference',
        ask: '¿En qué sesión se devolvió una parte mayor de las reservas?',
        options: ['En la segunda', 'En la primera', 'En ambas por igual'],
        why: 'Cuatro de veinte son dos de cada diez. Seis de sesenta equivalen a una de cada diez.',
      },
      {
        skill: 'main',
        ask: '¿Qué aporta el gesto de Mara?',
        options: [
          'Permite comparar grupos de distinto tamaño',
          'Separa las reservas de quienes ya entraron',
          'Revela el motivo de las devoluciones',
        ],
        why: 'Los montones de diez dan a ambos grupos una unidad común. No contienen los motivos de las bajas.',
      },
      {
        skill: 'inference',
        ask: '¿En qué aula fue mayor el porcentaje de ausencias?',
        options: [
          'En la de diez personas',
          'En la de treinta personas',
          'Fue igual en las dos aulas',
        ],
        why: 'Dos de diez son el 20 %. Tres de treinta son el 10 %. El grupo pequeño tuvo mayor proporción de ausencias.',
      },
    ],
  },
  {
    title: 'El silencio de la plaza',
    story:
      'En el ensayo, cada vez que la cámara llegaba a la plaza, las voces se apagaban. Vera cambió el altavoz y volvió a pasar la escena. El silencio regresó en el mismo fotograma. Reprodujo después otra película con el altavoz nuevo y oyó hasta el roce de un abrigo. Aurora pidió que le enseñaran la lata por debajo. Alguien había pegado allí un sobre de papel cebolla.',
    transfer:
      'Un capítulo de un audiolibro se corta en el minuto ocho con dos pares de auriculares. El resto de los capítulos suena bien con ambos.',
    tasks: [
      {
        skill: 'sequence',
        ask: '¿Qué probó Vera justo después de cambiar el altavoz?',
        options: ['La misma escena de la plaza', 'Una película distinta', 'El contenido del sobre'],
        why: 'Vera repitió la escena con el nuevo altavoz antes de probar otra película.',
      },
      {
        skill: 'inference',
        ask: '¿Qué explicación perdió fuerza con las pruebas?',
        options: [
          'Un fallo exclusivo del primer altavoz',
          'Un hueco en la grabación original',
          'Un daño localizado en esa escena',
        ],
        why: 'La misma ausencia de voces se repitió con dos altavoces. Todavía quedan varias causas posibles en la película.',
      },
      {
        skill: 'detail',
        ask: '¿Dónde apareció el sobre?',
        options: ['En la base de la lata', 'Detrás del altavoz nuevo', 'Bajo la butaca de Aurora'],
        why: 'Aurora pidió ver la lata por debajo. Allí estaba pegado el sobre de papel cebolla.',
      },
      {
        skill: 'inference',
        ask: '¿Qué prueba ayudaría ahora a localizar el problema?',
        options: [
          'Escuchar otra copia del mismo capítulo',
          'Probar unos terceros auriculares',
          'Repetir un capítulo que ya suena bien',
        ],
        why: 'El corte ya se repitió con dos pares. Otra copia permite comprobar si el fallo acompaña al archivo concreto.',
      },
    ],
  },
  {
    title: 'Una voz entre el público',
    story:
      'El sobre guardaba el texto que Aurora leía en directo en 1978. Arriba, a lápiz, figuraba la indicación «Entrar cuando se abra el paraguas». En la pantalla aparecían dos. Una mujer abría el primero antes de llegar a la plaza. Un niño desplegaba el segundo junto a la fuente, ya en silencio. Aurora encontró al dorso otra indicación. «Dejar que termine la última frase grabada». Vera hizo retroceder la película.',
    transfer:
      'Durante una presentación debes repartir unas tarjetas al aparecer una gráfica, una vez terminada la introducción. Hay una gráfica en la portada y otra en el primer apartado.',
    tasks: [
      {
        skill: 'main',
        ask: '¿Qué explica ahora la ausencia de voces en la plaza?',
        options: [
          'La escena se acompañaba de una lectura en vivo',
          'El sonido dependía del altavoz de la cabina',
          'La copia perdió una conversación de la fuente',
        ],
        why: 'El sobre contiene la intervención que Aurora leía en directo y las señales para iniciarla.',
      },
      {
        skill: 'detail',
        ask: '¿Qué indicación estaba al dorso del papel?',
        options: [
          'Esperar al final de la frase grabada',
          'Entrar al abrirse el paraguas',
          'Volver al principio de la película',
        ],
        why: 'La señal del paraguas estaba arriba. El reverso añadía la condición sobre el fin de la grabación.',
      },
      {
        skill: 'sequence',
        ask: '¿Cuál es la entrada que respeta las dos indicaciones?',
        options: [
          'Cuando el niño abre el paraguas',
          'Cuando la mujer abre el suyo',
          'Al terminar la voz, antes del segundo paraguas',
        ],
        why: 'El paraguas del niño se abre una vez terminado el sonido. Empezar antes dejaría sin cumplir una de las pistas.',
      },
      {
        skill: 'sequence',
        ask: '¿Cuándo toca repartir las tarjetas?',
        options: [
          'Al verse la gráfica del primer apartado',
          'Al aparecer la gráfica de portada',
          'Al empezar a leer la introducción',
        ],
        why: 'La señal visual debe llegar después de la introducción. La gráfica de portada aparece demasiado pronto.',
      },
    ],
  },
  {
    title: 'La última sesión',
    story:
      'En el pase de las siete, Aurora leyó de pie desde el pasillo. En el de las nueve le cedió el papel a una estibadora que había reconocido a su madre en la escena de la plaza. Al salir, dos vecinos recordaban haber oído esa segunda voz en el estreno de 1978. Vera estuvo a punto de anotarlo como un hecho. Prefirió guardar cada testimonio con su fecha y, aparte, el reparto de aquella noche. Dejó una línea libre para quien trajera el programa original.',
    transfer:
      'Dos compañeros recuerdan que una compañera diseñó el primer cartel del club. El ejemplar expuesto hoy es una reedición firmada por ella diez años después.',
    tasks: [
      {
        skill: 'detail',
        ask: '¿Qué reconoció la estibadora en la película?',
        options: [
          'A su madre entre la gente de la plaza',
          'A su hermana en la taquilla del ferry',
          'A su padre en la puerta del teatro',
        ],
        why: 'La segunda lectora identificó a su madre en la escena de la plaza.',
      },
      {
        skill: 'sequence',
        ask: '¿Qué orden de voces consta en los dos pases actuales?',
        options: [
          'Aurora y luego la estibadora',
          'La estibadora y después Aurora',
          'Los vecinos y luego la estibadora',
        ],
        why: 'Aurora leyó a las siete y cedió el papel a las nueve. Los vecinos hablaron al salir.',
      },
      {
        skill: 'main',
        ask: '¿Qué protege la forma de archivar elegida por Vera?',
        options: [
          'La diferencia entre recuerdos y reparto documentado',
          'El anonimato de las dos lectoras de la noche',
          'La coincidencia exacta entre estreno y reposición',
        ],
        why: 'Vera fecha los recuerdos y conserva por separado lo que presenció. Queda abierta la verificación del estreno.',
      },
      {
        skill: 'inference',
        ask: '¿Qué dato buscarías para atribuir el primer cartel?',
        options: [
          'Un boceto firmado de la primera edición',
          'Otra copia de la reedición expuesta',
          'La fecha en que se colgó la reedición',
        ],
        why: 'La firma actual acredita la reedición. Un documento de la época permitiría contrastar los recuerdos sobre el original.',
      },
    ],
  },
];

// La hora prestada
export const night: Episode[] = [
  {
    title: 'Después del relevo',
    story:
      'Apenas había pasado un cuarto de hora desde el relevo de Leire cuando Amaia la llamó desde la sala de radio. En el altavoz se oía la voz de Leire anunciando el cierre de la cúpula. Las dos miraron por la ventana. La cúpula seguía abierta. Amaia bajó el volumen y apuntó la hora en el margen del parte. Eran las doce y dieciocho de la noche.',
    transfer:
      'Se oye en la estación un aviso de salida. Desde el andén ves el tren detenido y las puertas abiertas. Un viajero pregunta si ya ha partido.',
    tasks: [
      {
        skill: 'detail',
        ask: '¿Dónde estaba Amaia cuando llamó a Leire?',
        options: ['En la sala de radio', 'En la cúpula', 'En el puesto del guarda'],
        why: 'La llamada sale de la sala de radio, donde las dos escuchan el altavoz.',
      },
      {
        skill: 'main',
        ask: '¿Qué llamó la atención de las dos compañeras?',
        options: [
          'El aviso de cierre y la cúpula abierta',
          'La hora del parte y la del relevo',
          'El volumen de la radio y el ruido exterior',
        ],
        why: 'El altavoz anunciaba el cierre mientras la ventana permitía ver la cúpula abierta.',
      },
      {
        skill: 'sequence',
        ask: '¿Qué ocurrió entre la mirada por la ventana y la anotación en el parte?',
        options: ['Amaia bajó el volumen', 'Leire terminó su turno', 'Amaia llamó a Leire'],
        why: 'La comprobación visual precede al ajuste del volumen. Después Amaia anota la hora.',
      },
      {
        skill: 'detail',
        ask: '¿Qué acabas de comprobar con tus propios ojos?',
        options: [
          'El tren sigue en el andén',
          'La salida acumula retraso',
          'El aviso se emitió por error',
        ],
        why: 'Ves el tren detenido. Para juzgar el horario o el motivo del aviso necesitarías otro dato.',
      },
    ],
  },
  {
    title: 'El golpe de la cucharilla',
    story:
      'Diecisiete minutos antes del aviso, Leire había ensayado una frase para las visitas escolares. Al decir «cúpula», rozó con la cucharilla el borde de la taza. Amaia recuperó la grabación del altavoz y se puso los cascos. Justo en mitad de la misma palabra oyó un golpe de metal. Buscó el archivo del ensayo para comparar las pistas.',
    transfer:
      'En dos mensajes de voz se oye el mismo estornudo al pronunciar tu nombre. Uno procede de un grupo de amigos y el otro te llega por correo.',
    tasks: [
      {
        skill: 'inference',
        ask: '¿Qué posibilidad merece explorar Amaia?',
        options: [
          'Que el aviso reproduzca el ensayo',
          'Que la cúpula se cierre con una campana',
          'Que las visitas escolares hayan empezado',
        ],
        why: 'El ruido metálico coincide con la misma palabra del ensayo. Comparar ambos audios permitiría contrastar esa pista.',
      },
      {
        skill: 'detail',
        ask: '¿Qué rozó Leire mientras ensayaba?',
        options: ['El borde de la taza', 'El cable de los cascos', 'El soporte del micrófono'],
        why: 'Leire tocó la taza con la cucharilla al pronunciar «cúpula».',
      },
      {
        skill: 'sequence',
        ask: '¿Cuándo buscó Amaia el archivo del ensayo?',
        options: [
          'Al oír el golpe en los cascos',
          'Antes de recuperar el aviso',
          'Al preparar la visita escolar',
        ],
        why: 'Primero escuchó la pista del altavoz. La coincidencia sonora motivó la búsqueda del ensayo.',
      },
      {
        skill: 'inference',
        ask: '¿Qué comprobarías antes de contar los mensajes como dos testimonios?',
        options: [
          'Si proceden de una sola grabación',
          'Si los envíos costaron lo mismo',
          'Si los recibiste en el mismo aparato',
        ],
        why: 'Los canales de envío difieren, pero un sonido idéntico en el mismo punto sugiere un posible origen común.',
      },
    ],
  },
  {
    title: 'Tres minutos de más',
    story:
      'La cámara Abedul mostró a Leire con la taza junto al micrófono a las 00:04. El archivo de sonido situaba el ensayo a las 00:01 y el aviso a las 00:18. Los dos audios usaban la hora de la sala. El guarda recordó que el reloj de Abedul aún iba tres minutos adelantado respecto al de la sala. Leire trazó una raya entre las dos primeras anotaciones.',
    transfer:
      'El reloj de un aparcamiento lleva cinco minutos de adelanto respecto al de tu móvil. El tique registra la entrada a las 18:25 y tu móvil marca las 18:40 al salir.',
    tasks: [
      {
        skill: 'sequence',
        ask: '¿A qué hora de la sala corresponde la imagen de Leire?',
        options: ['A las 00:01', 'A las 00:04', 'A las 00:07'],
        why: 'Abedul marca tres minutos de más. Al restarlos de las 00:04, la imagen coincide con el ensayo de las 00:01.',
      },
      {
        skill: 'detail',
        ask: '¿Qué registros compartían reloj desde el principio?',
        options: [
          'El ensayo y el aviso sonoro',
          'La imagen y el aviso sonoro',
          'La imagen y el ensayo grabado',
        ],
        why: 'Los dos archivos de sonido usan la hora de la sala. La cámara lleva su propio reloj.',
      },
      {
        skill: 'inference',
        ask: '¿Qué indica la raya que une las primeras anotaciones?',
        options: [
          'La imagen es compatible con el ensayo',
          'La cámara grabó el aviso del altavoz',
          'El reloj de la sala ya se había corregido',
        ],
        why: 'Tras ajustar el desfase, Leire aparece junto al micrófono en el minuto del ensayo. El aviso es posterior.',
      },
      {
        skill: 'sequence',
        ask: '¿Cuánto tiempo permaneciste en el aparcamiento?',
        options: ['Veinte minutos', 'Quince minutos', 'Diez minutos'],
        why: 'Las 18:25 del tique equivalen a las 18:20 del móvil. Hasta las 18:40 pasan veinte minutos.',
      },
    ],
  },
  {
    title: 'La mesa de mezclas',
    story:
      'En la mesa de mezclas, un piloto azul indicaba que el canal escolar estaba conectado a los altavoces. Otro, de color verde, se encendía al emitir en directo. A las 00:18, la foto de la consola mostraba el azul encendido y el verde apagado. El técnico dejó una advertencia en el reverso. El piloto verde llevaba dos días fundido. La conexión azul se había revisado esa tarde.',
    transfer:
      'Una taquilla tiene una luz roja de «ocupada» y una pantalla con el número de la reserva. La bombilla está fundida. La pantalla muestra el número 41.',
    tasks: [
      {
        skill: 'main',
        ask: '¿Qué afirmación puede sostenerse con la foto y la nota del técnico?',
        options: [
          'El canal escolar estaba conectado',
          'La emisión en directo estaba apagada',
          'El aviso salió de un archivo escolar',
        ],
        why: 'El azul confirma una conexión. El verde averiado no permite decidir si alguien emitía en directo ni precisar el origen del audio.',
      },
      {
        skill: 'detail',
        ask: '¿Qué habría indicado el piloto verde si funcionara y estuviera encendido?',
        options: ['Una emisión en directo', 'El enlace con los altavoces', 'Una avería en la mesa'],
        why: 'El verde corresponde al directo. El azul señala la conexión del canal escolar.',
      },
      {
        skill: 'inference',
        ask: '¿Qué dato adicional serviría para saber si hubo directo?',
        options: [
          'Un registro de activación del micrófono',
          'Otra foto del mismo piloto verde',
          'La fecha de revisión del cable azul',
        ],
        why: 'Un registro independiente permite comprobar el uso del micrófono aunque el indicador luminoso falle.',
      },
      {
        skill: 'inference',
        ask: '¿Cómo interpretarías que la luz roja esté apagada?',
        options: [
          'No permite decidir si hay algo dentro',
          'Confirma que la taquilla está vacía',
          'Indica que se ha anulado la reserva',
        ],
        why: 'Una bombilla fundida permanece apagada en ambos casos. El número identifica una reserva, pero no muestra el interior.',
      },
    ],
  },
  {
    title: 'Un corte de dos segundos',
    story:
      'Amaia superpuso las dos pistas. Coincidían la voz, el golpe de la cucharilla y hasta una tos lejana. El ensayo duraba doce segundos. El aviso, diez. Leire escuchó de nuevo el principio del ensayo. Durante los dos primeros segundos se oía «Vamos a probar». El resto coincidía con el aviso de principio a fin. En el ordenador encontró una carpeta llamada «Extractos para la visita». Le faltaba saber quién había elegido el archivo.',
    transfer:
      'Una reseña cita «volvería mañana». La grabación de la entrevista conserva la frase completa del cliente. «Si cambiaran el menú, volvería mañana».',
    tasks: [
      {
        skill: 'detail',
        ask: '¿Qué palabras faltaban en la versión más corta?',
        options: ['«Vamos a probar»', '«Cierre de la cúpula»', '«Extractos para la visita»'],
        why: 'El aviso empieza tras los dos segundos de introducción que presentaban la frase como una prueba.',
      },
      {
        skill: 'main',
        ask: '¿Qué explica la diferencia entre las dos pistas?',
        options: [
          'Un recorte elimina el contexto del ensayo',
          'Un ruido de fondo interrumpe el aviso',
          'Una segunda voz sustituye a Leire',
        ],
        why: 'Coinciden los diez segundos finales, incluidos los ruidos. La entrada omitida era la clave para interpretar la frase.',
      },
      {
        skill: 'inference',
        ask: '¿Qué sigue abierto después de comparar los audios?',
        options: [
          'Quién seleccionó el fragmento',
          'Cuánto duraba la versión breve',
          'Qué ruido coincidía con la voz',
        ],
        why: 'La comparación revela qué se conserva y qué falta. La selección del archivo requiere otra fuente.',
      },
      {
        skill: 'main',
        ask: '¿Qué cambia al recuperar la frase completa?',
        options: [
          'El regreso depende de un cambio de menú',
          'El cliente anuncia una visita al día siguiente',
          'El cliente confirma que el menú ya cambió',
        ],
        why: 'La palabra «si» introduce una condición. Al recortarla, la reseña convierte un deseo condicionado en una aparente promesa.',
      },
    ],
  },
  {
    title: 'La cola de reproducción',
    story:
      'El programa del observatorio permitía guardar los últimos diez segundos de audio en una cola con un solo clic. La pantalla indicaba «Salida prevista, diecisiete minutos después de añadir el archivo». En la misma línea figuraba el nombre de Amaia. Ella recordó que había dejado abierta su sesión para que el equipo revisara las pistas. El registro de actividad mostraba que el extracto entró a las 00:01 y salió a las 00:18. El campo «Persona que pulsó añadir» ni siquiera existía.',
    transfer:
      'La impresora de la oficina atribuye un pedido a la cuenta de Lucía. Tres compañeros usaron su ordenador sin cerrar la sesión. El archivo salió a las cuatro.',
    tasks: [
      {
        skill: 'sequence',
        ask: '¿Qué intervalo del registro encaja con la previsión del programa?',
        options: [
          'Desde la incorporación del archivo hasta su salida',
          'Desde el inicio de sesión hasta el ensayo',
          'Desde el aviso hasta la revisión del equipo',
        ],
        why: 'La cola recibió el extracto a las 00:01 y lo emitió a las 00:18. Los diecisiete minutos se cuentan desde la incorporación.',
      },
      {
        skill: 'inference',
        ask: '¿Qué valor tiene el nombre de Amaia en pantalla?',
        options: [
          'Identifica la sesión que se utilizó',
          'Identifica a quien recortó la pista',
          'Identifica a quien pulsó el botón',
        ],
        why: 'La sesión seguía abierta para todo el equipo. El sistema registraba la cuenta, sin distinguir a las personas que la usaban.',
      },
      {
        skill: 'main',
        ask: '¿Qué cuestión aclara mejor el registro de actividad?',
        options: [
          'Por qué el aviso llegó con retraso',
          'Qué pretendía quien eligió el archivo',
          'Cómo se decidió la duración del recorte',
        ],
        why: 'La programación de la cola encaja con las horas de entrada y salida. Las intenciones y el montaje quedan fuera del registro.',
      },
      {
        skill: 'inference',
        ask: '¿Qué puedes comunicar con precisión sobre la impresión?',
        options: [
          'Se usó la cuenta de Lucía',
          'Lucía solicitó la impresión',
          'Un compañero creó el archivo',
        ],
        why: 'La cuenta era accesible a varias personas. El registro atribuye el pedido a esa cuenta, sin identificar al autor material.',
      },
    ],
  },
  {
    title: 'La prueba de la pera',
    story:
      'Antes de cambiar la configuración, Leire aisló los altavoces del público y conectó unos cascos a la salida. A la una añadió una grabación que decía «pera» a la cola escolar. A la una y cinco, Amaia dijo «manzana» por el canal directo. Oyeron «manzana» en el acto y «pera» a la una y diecisiete. El técnico propuso repetir la prueba dejando vacía la cola y manteniendo el directo. Leire apuntó qué esperaba oír en ese caso.',
    transfer:
      'Tu calendario envía un aviso al crear una cita y otro una hora antes de la reunión. Desactivas el segundo y creas una nueva cita para mañana.',
    tasks: [
      {
        skill: 'sequence',
        ask: '¿Qué orden de escucha anotó el equipo en la primera prueba?',
        options: ['Manzana y después pera', 'Pera y después manzana', 'Las dos palabras a la vez'],
        why: 'La pera entró primero en la cola, pero se oyó a la una y diecisiete. La manzana llegó en directo a la una y cinco.',
      },
      {
        skill: 'inference',
        ask: '¿Qué debería ocurrir al repetir la prueba con la cola vacía?',
        options: [
          'Se oiría la manzana al hablar Amaia',
          'Se oiría la pera a los diecisiete minutos',
          'La manzana saldría con el retraso de la pera',
        ],
        why: 'El directo se mantiene y la cola deja de recibir la grabación. Se espera escuchar la intervención de Amaia al instante.',
      },
      {
        skill: 'main',
        ask: '¿Para qué sirve mantener el directo en la segunda prueba?',
        options: [
          'Para observar el efecto de quitar la cola',
          'Para medir cuánto tarda Amaia en hablar',
          'Para averiguar quién inició la sesión anterior',
        ],
        why: 'Al conservar un canal y retirar el otro se puede relacionar el cambio de sonido con la cola.',
      },
      {
        skill: 'sequence',
        ask: 'Con el nuevo ajuste, ¿cuándo debería llegar el aviso de la cita?',
        options: [
          'Al crearla hoy',
          'Una hora antes de la reunión',
          'Al comenzar la reunión de mañana',
        ],
        why: 'Desactivaste el aviso previo a la reunión. El que se envía al crear la cita sigue activo.',
      },
    ],
  },
  {
    title: 'La hora prestada',
    story:
      'Con la cola vacía, la voz de Amaia llegó al instante y después hubo silencio. Leire separó el canal de las visitas del de los avisos y dejó una tarjeta junto a la mesa. Cada turno debía anotar la hora de grabación, la de emisión y el nombre de quien enviaba el corte. Al amanecer, una guía estrenó el sistema. «La cúpula está cerrada», decía su grabación de las seis. Antes de emitirla a las siete, se acercó a la ventana. Ya estaban abriendo.',
    transfer:
      'El boletín del barrio recibe a las ocho una foto del puente cortado, tomada a las seis. La edición sale a las nueve. Hay un corresponsal junto al puente.',
    tasks: [
      {
        skill: 'main',
        ask: '¿Qué peligro ilustra la última escena del observatorio?',
        options: [
          'Un dato cierto puede quedar desactualizado',
          'Una separación de canales cambia la voz',
          'Un aviso breve puede ocultar la identidad del guía',
        ],
        why: 'La grabación describe las seis. A las siete, al ir a emitirla, la guía encuentra una situación distinta.',
      },
      {
        skill: 'detail',
        ask: 'Además de las dos horas, ¿qué debía quedar en la tarjeta?',
        options: [
          'El nombre de quien enviaba el corte',
          'La duración de la pista original',
          'La firma de quien recibía el turno',
        ],
        why: 'La tarjeta pide identificar a la persona que envía el fragmento, un dato que antes faltaba en el registro.',
      },
      {
        skill: 'sequence',
        ask: '¿Qué ocurrió entre la grabación de la guía y la emisión prevista?',
        options: [
          'La guía comprobó la situación desde la ventana',
          'Leire separó los canales de la mesa',
          'Amaia probó el directo con la cola vacía',
        ],
        why: 'Leire ya había separado los canales al amanecer. La guía grabó a las seis y se asomó antes de la emisión de las siete.',
      },
      {
        skill: 'inference',
        ask: '¿Cómo prepararías un titular sobre el estado actual del puente?',
        options: [
          'Pedir una comprobación al cierre de la edición',
          'Tomar la hora de recepción como hora de la foto',
          'Atribuir a las nueve la situación de las seis',
        ],
        why: 'La foto documenta el estado a las seis. El corresponsal puede comprobarlo de nuevo justo antes de publicar.',
      },
    ],
  },
];
