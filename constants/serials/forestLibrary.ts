import type { Episode } from '../../lib/serials';

export const forest: Episode[] = [
  {
    title: 'La tarde del agua alta',
    story:
      'Después de tres días de lluvia, Leire volvió al mirador. La piedra de la cascada estaba bajo el agua. A las seis oyó el golpe del puente. Cinco segundos después seguía oyendo el río. Abrió la libreta para anotar el silencio y entonces, desde los abetos, llegaron dos palmadas.',
    transfer:
      'La taquilla abre a las diez. El vestíbulo se puede visitar media hora antes y la primera sesión empieza a las once.',
    tasks: [
      {
        skill: 'detail',
        ask: '¿Qué estaba sumergido cuando llegó Leire?',
        options: ['La piedra', 'La placa', 'El puente'],
        why: 'Desde el mirador vio el agua por encima de la piedra de la cascada.',
      },
      {
        skill: 'sequence',
        ask: '¿Cuándo llegaron las palmadas?',
        options: [
          'Tras abrir la libreta',
          'Antes del golpe del puente',
          'Durante los cinco segundos de espera',
        ],
        why: 'Primero dejó pasar los cinco segundos. Ya había abierto la libreta cuando oyó las palmadas.',
      },
      {
        skill: 'inference',
        ask: '¿Qué apoya la inscripción que anunciaba silencio con la piedra cubierta?',
        options: [
          'Faltó el golpe esperado de la cascada',
          'Se oyeron dos palmadas entre los árboles',
          'El golpe del puente sonó a las seis',
        ],
        why: 'La inscripción hablaba del segundo golpe. El primero sí sonó y las palmadas llegaron después desde otro lugar.',
      },
      {
        skill: 'sequence',
        ask: 'Si llegas a las diez menos cuarto, ¿qué puedes hacer ya?',
        options: ['Visitar el vestíbulo', 'Comprar en taquilla', 'Ver la primera sesión'],
        why: 'El vestíbulo abre a las nueve y media, un cuarto de hora antes de tu llegada.',
      },
    ],
  },
  {
    title: 'El hombre del termo',
    story:
      'Junto a los abetos, un hombre guardaba un termo. Era Iker, que grababa los sonidos del valle. Había dado las palmadas delante de una cámara para poder alinear después la imagen con el sonido de su grabadora. Al ver la libreta de Leire, le ofreció los archivos de toda la semana, salvo los del martes. Aquel día había olvidado la tarjeta de memoria.',
    transfer:
      'El extracto de gastos incluye las compras con tarjeta del lunes al viernes. El miércoles pagaste la comida en efectivo. No aparece ningún cargo de restaurante.',
    tasks: [
      {
        skill: 'main',
        ask: '¿Para qué le servirían a Iker las palmadas al editar?',
        options: [
          'Para sincronizar la imagen y el audio',
          'Para medir el caudal de la cascada',
          'Para comprobar la distancia al puente',
        ],
        why: 'El contacto de las manos se ve en la imagen y se oye en la grabación. Es una referencia común.',
      },
      {
        skill: 'detail',
        ask: '¿Qué día faltaba en los archivos?',
        options: ['El martes', 'El jueves', 'El miércoles'],
        why: 'Iker ofreció la semana con una excepción expresa, el martes.',
      },
      {
        skill: 'inference',
        ask: '¿Qué impide saber cómo sonó el bosque el día sin archivos?',
        options: [
          'Faltaba la tarjeta para grabar',
          'El río había tapado ambos golpes',
          'La cámara no captó las palmas',
        ],
        why: 'Iker olvidó la tarjeta. Que falte la grabación no indica qué sonidos hubo ese día.',
      },
      {
        skill: 'inference',
        ask: '¿Por qué falta en el extracto la comida del miércoles?',
        options: [
          'Se pagó por otro medio',
          'El extracto termina el martes',
          'El restaurante devolvió el cobro',
        ],
        why: 'La comida fue en efectivo y el extracto solo recoge pagos con tarjeta.',
      },
    ],
  },
  {
    title: 'Dos nombres casi iguales',
    story:
      'En la mesa de la caseta había dos carpetas. BA-12 contenía los vídeos del puente y AB-21, los de la cascada. Leire abrió primero la del puente. Al pasar a la otra encontró una toma del viernes con la piedra cubierta. En la pantalla giraba la rueda de madera. En el audio se oía un chasquido justo cuando una rama cruzaba el encuadre.',
    transfer:
      'El billete dice «Coche 12, asiento 21». En el andén, el coche 21 queda delante del 12. Ambos tienen un asiento con el número 12.',
    tasks: [
      {
        skill: 'detail',
        ask: '¿Qué carpeta guardaba la toma de la cascada?',
        options: ['AB-21', 'BA-12', 'AB-12'],
        why: 'AB-21 era la carpeta de la cascada. La inversión de las letras y las cifras identifica el puente.',
      },
      {
        skill: 'sequence',
        ask: '¿Qué coincidió con el chasquido del viernes?',
        options: [
          'Una rama cruzó la imagen',
          'Leire abrió la carpeta del puente',
          'La piedra asomó del agua',
        ],
        why: 'La rama pasó por delante de la cámara justo cuando sonó el chasquido en esa toma.',
      },
      {
        skill: 'inference',
        ask: '¿Qué explicación descarta el vídeo para ese viernes?',
        options: [
          'El agua alta dejó inmóvil la rueda',
          'Una rama pudo producir el chasquido',
          'El golpe pudo quedar ahogado por el agua',
        ],
        why: 'La rueda gira en pantalla pese a la crecida. La imagen no permite atribuir el chasquido a una causa segura.',
      },
      {
        skill: 'detail',
        ask: '¿Qué combinación corresponde a tu billete?',
        options: ['Coche 12, asiento 21', 'Coche 21, asiento 12', 'Coche 12, asiento 12'],
        why: 'Cada cifra tiene una función. El 12 indica dónde subir y el 21, dónde sentarse.',
      },
    ],
  },
  {
    title: 'El reloj del viernes',
    story:
      'El vídeo del puente marcaba las 18:00:00 cuando el martillo tocó la placa. En el de la cascada, el chasquido figuraba a las 18:00:05. Parecía el intervalo de siempre. Iker retrocedió hasta una palmada que ambas cámaras habían captado a la vez. El reloj de la cascada marcaba tres segundos de más. Leire tachó un cinco y escribió un dos.',
    transfer:
      'Tu reloj de cocina adelanta cuatro minutos. Según ese reloj, metiste el pan a las ocho y diez. El reloj del salón da la hora correcta.',
    tasks: [
      {
        skill: 'sequence',
        ask: '¿Qué revisó Iker antes de que Leire corrigiera el intervalo?',
        options: [
          'Una palmada común a las dos cámaras',
          'El último giro de la rueda',
          'Una toma del cauce al amanecer',
        ],
        why: 'La misma palmada proporcionó el punto de comparación antes de cambiar la cifra.',
      },
      {
        skill: 'detail',
        ask: '¿Qué reloj iba adelantado?',
        options: ['El de la cascada', 'El del puente', 'El de la caseta'],
        why: 'En el instante compartido, la cámara de la cascada marcaba tres segundos de más.',
      },
      {
        skill: 'inference',
        ask: '¿Cuánto tardó en llegar el chasquido tras corregir los relojes?',
        options: ['Dos segundos', 'Cinco segundos', 'Ocho segundos'],
        why: 'El desfase añadía tres segundos a los cinco que se leían en pantalla. El intervalo real era de dos.',
      },
      {
        skill: 'inference',
        ask: '¿Qué hora marcaba el reloj del salón al meter el pan?',
        options: ['Las ocho y seis', 'Las ocho y catorce', 'Las ocho y diez'],
        why: 'La cocina va por delante. A la lectura de las ocho y diez se le restan cuatro minutos.',
      },
    ],
  },
  {
    title: 'La cinta de los domingos',
    story:
      'Los domingos Iker dejaba la grabadora dentro de la caseta y sacaba el micrófono por la ventana. El resto de la semana lo sujetaba al poste del mirador. Leire quería comparar dos tardes con distinto nivel de agua y el micrófono en el mismo sitio. El jueves el cauce estaba bajo. Tanto el viernes como el domingo estaba alto. En la funda del domingo, alguien había dibujado una oreja.',
    transfer:
      'Quieres comparar dos cafés cambiando solo la molienda. El primero lleva quince gramos de grano fino y cien mililitros de agua. Tienes grano fino y grueso del mismo lote.',
    tasks: [
      {
        skill: 'main',
        ask: '¿Qué quería mantener fijo Leire en su comparación?',
        options: ['La posición del micrófono', 'El nivel del agua', 'El día de la semana'],
        why: 'Buscaba dos niveles de agua distintos grabados desde el mismo lugar.',
      },
      {
        skill: 'inference',
        ask: '¿Qué pareja de tardes cumple las dos condiciones?',
        options: ['Jueves y viernes', 'Jueves y domingo', 'Viernes y domingo'],
        why: 'El jueves y el viernes el micrófono estuvo en el poste. El agua pasó de baja a alta entre ambas tardes.',
      },
      {
        skill: 'detail',
        ask: 'En la grabación del domingo, ¿qué quedaba dentro de la caseta?',
        options: ['La grabadora', 'El micrófono', 'El poste'],
        why: 'Iker dejaba dentro el aparato de grabación y sacaba el micrófono por la ventana.',
      },
      {
        skill: 'inference',
        ask: 'Con los mismos cien mililitros de agua, ¿qué usarías para el segundo café?',
        options: [
          'Quince gramos de grano grueso',
          'Diez gramos de grano grueso',
          'Veinte gramos de grano fino',
        ],
        why: 'La cantidad de café debe seguir en quince gramos para que cambie únicamente la molienda.',
      },
    ],
  },
  {
    title: 'La oreja dibujada',
    story:
      'La oreja significaba «escuchar con auriculares». Leire probó con la toma del domingo. Bajo el rugido del agua distinguió una voz que decía «ya está». Iker recordaba haber cerrado la ventana justo después de pronunciar esas palabras. Entonces sonó un chasquido idéntico al del viernes. El viernes, sin embargo, la caseta había permanecido cerrada y vacía. Leire pegó una etiqueta distinta en cada archivo.',
    transfer:
      'La alarma del horno y el timbre del portal suenan igual. A mediodía oíste un pitido mientras el horno estaba desenchufado. Por la tarde ambos aparatos estaban conectados.',
    tasks: [
      {
        skill: 'sequence',
        ask: '¿Qué hizo Iker tras decir «ya está» y antes del chasquido?',
        options: ['Cerró la ventana', 'Se puso los auriculares', 'Etiquetó la grabación'],
        why: 'Iker recordó el cierre justo después de hablar. A continuación se oyó el chasquido.',
      },
      {
        skill: 'detail',
        ask: '¿Qué dato se conocía de la caseta el viernes?',
        options: ['Estuvo cerrada y vacía', 'Tenía la ventana abierta', 'Iker trabajó dentro'],
        why: 'La descripción del viernes descarta la presencia de alguien que cerrase la ventana desde dentro.',
      },
      {
        skill: 'main',
        ask: '¿Qué precaución reflejan las dos etiquetas de Leire?',
        options: [
          'Separar los sonidos parecidos hasta aclarar su origen',
          'Agrupar las grabaciones por el volumen de la voz',
          'Clasificar las tomas según la duración de la lluvia',
        ],
        why: 'El parecido acústico no basta para atribuir los dos chasquidos al cierre de la ventana.',
      },
      {
        skill: 'inference',
        ask: 'Si el pitido salió de uno de esos aparatos, ¿qué puedes afirmar?',
        options: [
          'Al mediodía sonó el timbre',
          'Por la tarde sonó el horno',
          'Al mediodía sonó el horno',
        ],
        why: 'Al mediodía se puede descartar el horno desenchufado. Que ambos estén conectados por la tarde no demuestra que sonaran.',
      },
    ],
  },
  {
    title: 'El minuto prestado',
    story:
      'Iker preparó cuatro cortes de audio. Los dos primeros correspondían a tardes de agua baja. Los dos últimos, a tardes de agua alta. Leire anotó un segundo golpe a los cinco segundos en los dos primeros y en el cuarto. Antes de guardar la lista, advirtió que en el cuarto se repetían hasta la tos y el arrastre de una silla del primero. Iker comprobó el archivo original. Había pegado dos veces el mismo minuto y dejado fuera el del sábado.',
    transfer:
      'En un informe aparecen tres quejas por retraso. Dos llevan el mismo número de incidencia y son copias del mismo correo. La tercera procede de otro cliente.',
    tasks: [
      {
        skill: 'detail',
        ask: '¿Qué pareja de ruidos delató la copia?',
        options: [
          'Una tos y una silla al arrastrarse',
          'Una tos y una palmada lejana',
          'Una silla al arrastrarse y una voz',
        ],
        why: 'Leire reconoció dos ruidos secundarios que se repetían junto con el golpe.',
      },
      {
        skill: 'inference',
        ask: 'Al apartar la copia, ¿cuántas tomas distintas de agua alta quedaban en la selección?',
        options: ['Una', 'Dos', 'Tres'],
        why: 'Solo la tercera era válida para agua alta. La cuarta repetía la primera, grabada con agua baja.',
      },
      {
        skill: 'sequence',
        ask: '¿Qué ocurrió después de anotar los golpes y antes de revisar el original?',
        options: [
          'Leire reconoció dos ruidos repetidos',
          'Iker montó la selección de cuatro cortes',
          'Iker dejó fuera la toma del sábado',
        ],
        why: 'El montaje ya estaba hecho cuando Leire escuchó los cortes. La coincidencia de fondo motivó la revisión.',
      },
      {
        skill: 'inference',
        ask: '¿Cuántas incidencias distintas documentan los tres correos?',
        options: ['Dos', 'Tres', 'Una'],
        why: 'Las dos copias corresponden a una misma incidencia. La queja del otro cliente aporta la segunda.',
      },
    ],
  },
  {
    title: 'La última línea del parte',
    story:
      'Recuperado el minuto del sábado, Leire terminó el parte para el centro de visitantes. En dos tardes con la piedra al aire se oyó el segundo golpe. En dos con la piedra cubierta se vio girar la rueda, pero el micrófono del mirador no registró un golpe a los cinco segundos. Iker quiso titular la pieza «El agua detiene la rueda». Leire le enseñó el vídeo. Juntos dejaron en blanco la casilla reservada al origen del chasquido del viernes y pusieron las cuatro tomas a disposición del público.',
    transfer:
      'Has probado una videollamada en dos habitaciones. La imagen se congeló dos veces en el despacho y ninguna en el salón. No mediste la señal de internet.',
    tasks: [
      {
        skill: 'inference',
        ask: '¿Qué observación obliga a cambiar el título de Iker?',
        options: [
          'La rueda giraba con la piedra cubierta',
          'Se oía un golpe con la piedra al aire',
          'El micrófono estaba en el mirador',
        ],
        why: 'El título atribuye al agua una parada que contradicen las imágenes de las dos tardes de crecida.',
      },
      {
        skill: 'main',
        ask: '¿Qué conclusión recoge con precisión el resultado de esas cuatro tardes?',
        options: [
          'Con la piedra cubierta no se registró el segundo golpe esperado',
          'La piedra cubierta impidió que llegara agua a la rueda',
          'El segundo golpe se retrasó en las dos tardes de crecida',
        ],
        why: 'El parte documenta lo que captó el micrófono a los cinco segundos. Ni una interrupción del agua ni un retraso quedaron probados.',
      },
      {
        skill: 'detail',
        ask: '¿Qué dato quedó pendiente en el parte que se hizo público?',
        options: [
          'La causa del chasquido del viernes',
          'El número de tomas recuperadas',
          'La ubicación del micrófono',
        ],
        why: 'Dejaron en blanco la casilla del origen del chasquido. El sonido estaba registrado, su causa seguía abierta.',
      },
      {
        skill: 'main',
        ask: '¿Qué le contarías al servicio técnico sin convertir una sospecha en un hecho?',
        options: [
          'La imagen se congeló dos veces en el despacho',
          'La señal llegó más débil al despacho',
          'El router perdió la conexión en el salón',
        ],
        why: 'Puedes informar del lugar y la frecuencia de los cortes de imagen. Aún falta medir la señal o comprobar el router.',
      },
    ],
  },
];

export const library: Episode[] = [
  {
    title: 'Un sobre bajo las glicinias',
    story:
      'Leire volvió al banco donde había dejado el libro. Bajo su pregunta sobre la placa de la biblioteca había una respuesta. «Me faltaría el camino hasta la puerta. Cierra los ojos y sigue el hilo». Dentro de un sobre encontró un retal de lino. Recorrió la costura con el dedo hasta tropezar con tres nudos.',
    transfer:
      'En una visita al museo te entregan una tarjeta en relieve. La nota pide recorrer el borde rugoso hasta encontrar una muesca y girar allí la tarjeta.',
    tasks: [
      {
        skill: 'detail',
        ask: '¿Qué contenía el sobre del libro?',
        options: ['Un retal de lino', 'Una hoja del atlas', 'Una copia de la placa'],
        why: 'El sobre guardaba el trozo de lino que Leire pudo explorar con el dedo.',
      },
      {
        skill: 'inference',
        ask: '¿Qué sentido le proponía usar el mensaje para seguir el camino?',
        options: ['El tacto', 'El oído', 'La vista'],
        why: 'Con los ojos cerrados, la yema del dedo distingue la costura y los nudos.',
      },
      {
        skill: 'sequence',
        ask: '¿Qué encontró Leire al seguir la costura?',
        options: ['Tres nudos', 'Un segundo sobre', 'La pregunta del libro'],
        why: 'Primero leyó la respuesta y abrió el sobre. Los nudos aparecieron al recorrer la tela.',
      },
      {
        skill: 'sequence',
        ask: '¿En qué momento debes girar la tarjeta?',
        options: [
          'Al notar la muesca',
          'Al tocar el inicio del borde',
          'Antes de recorrer el relieve',
        ],
        why: 'La palabra «allí» señala el punto de giro, la muesca del borde.',
      },
    ],
  },
  {
    title: 'La leyenda del costurero',
    story:
      'Ane sacó del archivo un costurero de lata. En la tapa, una ficha traducía las puntadas del plano. El cordón grueso señalaba la cuerda tendida desde el muelle. Los tres nudos representaban los escalones de la biblioteca. La puerta era un cuadrado de fieltro. Leire volvió al retal. Justo después de los nudos encontró cuatro agujeros de aguja y una sombra cuadrada.',
    transfer:
      'En el plano del recinto, los triángulos marcan escenarios, los círculos indican fuentes de agua y los cuadrados señalan las salidas. Buscas dónde rellenar tu botella.',
    tasks: [
      {
        skill: 'inference',
        ask: '¿Qué pieza parece haberse desprendido del retal?',
        options: ['La puerta de fieltro', 'La cuerda del muelle', 'Los escalones de hilo'],
        why: 'La sombra cuadrada y los agujeros coinciden con la pieza que representaba la puerta.',
      },
      {
        skill: 'detail',
        ask: '¿Qué representaban los tres nudos según la ficha?',
        options: ['Los escalones de entrada', 'Las familias del refugio', 'Los amarres del muelle'],
        why: 'Cada nudo correspondía a un escalón de la biblioteca.',
      },
      {
        skill: 'main',
        ask: '¿Qué aportó la ficha a la investigación?',
        options: [
          'La correspondencia entre texturas y lugares',
          'El nombre de quien cosió cada tramo',
          'La fecha en que se abrió el refugio',
        ],
        why: 'La ficha hacía de leyenda. Permitía pasar de una puntada a un elemento del recorrido.',
      },
      {
        skill: 'detail',
        ask: '¿Qué símbolo buscarías en el plano del recinto?',
        options: ['Un círculo', 'Un triángulo', 'Un cuadrado'],
        why: 'El círculo señala las fuentes de agua, que son el destino que necesitas.',
      },
    ],
  },
  {
    title: 'Dos firmas en una ficha',
    story:
      'En el fondo de la lata apareció una etiqueta con las iniciales M. M. Ane consultó el libro de entradas del archivo. En la línea del costurero figuraban dos nombres. Mara Mendiola ocupaba la columna «Entregado por» y Martín Mora, la de «Recibido por». La columna «Autoría» estaba vacía. Leire estuvo a punto de escribir un nombre en su cuaderno y prefirió copiar la línea entera.',
    transfer:
      'El programa del concierto identifica a Lucía como intérprete y a Pablo como responsable de la grabación. La casilla de composición está en blanco.',
    tasks: [
      {
        skill: 'detail',
        ask: '¿Qué papel atribuye el registro a Martín Mora?',
        options: ['Recibió el costurero', 'Entregó el costurero', 'Cosió el plano'],
        why: 'Martín figura en la columna «Recibido por». El registro distingue la recepción de la entrega.',
      },
      {
        skill: 'inference',
        ask: '¿Por qué las iniciales de la etiqueta no resuelven la duda?',
        options: [
          'Encajan con los dos nombres',
          'Falta el apellido de Martín',
          'El nombre de Mara está tachado',
        ],
        why: 'Tanto Mara Mendiola como Martín Mora comparten las iniciales M. M.',
      },
      {
        skill: 'main',
        ask: '¿Qué conserva Leire al copiar la línea completa?',
        options: [
          'Los papeles documentados y la duda sobre la autoría',
          'Una atribución del bordado a la donante',
          'La identidad de la persona que escribió la etiqueta',
        ],
        why: 'La línea separa quién entregó y quién recibió el objeto. Deja abierta la identidad de quien lo hizo.',
      },
      {
        skill: 'inference',
        ask: '¿Qué dato requeriría consultar otra fuente?',
        options: [
          'Quién compuso la música',
          'Quién interpretó la pieza',
          'Quién realizó la grabación',
        ],
        why: 'El programa cubre la interpretación y la grabación. El espacio dedicado a la composición está vacío.',
      },
    ],
  },
  {
    title: 'La voz de Alba',
    story:
      'A través del archivo oral, Ane localizó una entrevista con Alba, la hija de Mara. «Mi madre cortó el lino. Yo la vi hacerlo en la mesa del comedor. Lo de los nudos me lo contó ella años después. Los hizo Tomás, el barquero, que conocía bien la cuerda del muelle». Al final de la cinta, Alba tarareaba una canción mientras buscaba una caja de botones.',
    transfer:
      'Tu compañero vio al repartidor dejar un paquete en recepción. Más tarde, la recepcionista le contó que lo había recogido una vecina del tercero.',
    tasks: [
      {
        skill: 'detail',
        ask: '¿Quién hizo los nudos según el relato de Mara?',
        options: ['Tomás', 'Alba', 'Martín'],
        why: 'Alba atribuye los nudos al barquero Tomás al explicar lo que le contó su madre.',
      },
      {
        skill: 'sequence',
        ask: '¿Qué sucedió años después de que Mara cortase la tela?',
        options: [
          'Mara contó a Alba quién hizo los nudos',
          'Alba vio a Mara trabajar en el comedor',
          'Mara extendió el lino para cortarlo',
        ],
        why: 'Alba separa el recuerdo de la mesa de la conversación que mantuvo años después con su madre.',
      },
      {
        skill: 'inference',
        ask: '¿Qué podría citar Leire como una observación directa de Alba?',
        options: [
          'Su madre cortó el lino',
          'Tomás anudó el hilo',
          'Tomás tendió la cuerda del muelle',
        ],
        why: '«Yo la vi hacerlo» se refiere al corte del lino. La participación de Tomás llegó a Alba por relato de su madre.',
      },
      {
        skill: 'inference',
        ask: '¿Qué presenció tu compañero en persona?',
        options: [
          'La entrega del paquete en recepción',
          'La recogida por parte de la vecina',
          'La llegada del paquete al tercer piso',
        ],
        why: 'Tu compañero vio la entrega. La recepcionista es la fuente del relato sobre la recogida.',
      },
    ],
  },
  {
    title: 'La caja de botones',
    story:
      'Alba llegó el jueves con la caja de la entrevista. Guardaba dos cuadrados de fieltro del mismo tamaño. El verde tenía un ojal en el centro y seis perforaciones en los bordes. El gris conservaba cuatro puntadas en las esquinas. Leire calcó en papel los cuatro agujeros del retal. Al superponer el calco a cada pieza, solo las puntadas de la gris coincidieron con las marcas. Ane pidió que no cosieran nada todavía.',
    transfer:
      'Buscas una tapa de repuesto. Dos tienen el diámetro adecuado. La original lleva dos pestañas opuestas. La tapa azul tiene las pestañas una junto a otra y la blanca las tiene enfrentadas.',
    tasks: [
      {
        skill: 'sequence',
        ask: '¿Qué hizo Leire justo antes de superponer el papel a las piezas?',
        options: [
          'Calcó los agujeros de la tela',
          'Cosió el fieltro a la tela',
          'Abrió un ojal en el centro',
        ],
        why: 'El calco recogió la posición de los agujeros para poder compararla sin alterar el retal.',
      },
      {
        skill: 'detail',
        ask: '¿Dónde estaban las puntadas de la pieza gris?',
        options: ['En las esquinas', 'Alrededor del ojal', 'En una línea central'],
        why: 'El fieltro gris tenía cuatro puntadas, una en cada esquina.',
      },
      {
        skill: 'inference',
        ask: '¿Qué dato resulta decisivo para elegir la pieza que mejor encaja?',
        options: [
          'La posición de las puntadas',
          'El tamaño de los cuadrados',
          'La procedencia de la caja',
        ],
        why: 'Ambas piezas tenían el mismo tamaño y venían de la misma caja. Solo una coincidió con el calco.',
      },
      {
        skill: 'inference',
        ask: '¿Qué tapa probarías primero y por qué?',
        options: [
          'La blanca, por la separación de las pestañas',
          'La azul, por la proximidad de las pestañas',
          'La azul, porque es la única del diámetro correcto',
        ],
        why: 'Las dos encajan por diámetro. La disposición enfrentada de las pestañas blancas reproduce la original.',
      },
    ],
  },
  {
    title: 'Una fecha al dorso',
    story:
      'En la fotografía de una feria, Tomás sostenía un plano de tela con una puerta clara. Al dorso, Mara había escrito «Primera copia para la escuela, mayo». La crecida había ocurrido en febrero de ese mismo año. El costurero entró en el archivo en junio. Leire había supuesto que el retal del banco era el original. Al saber que hubo copias, añadió una pregunta al inventario. ¿De cuál de los planos se había soltado el cuadrado gris?',
    transfer:
      'Una novela se publicó en marzo. En junio apareció la segunda edición y en agosto una librería recibió un ejemplar sin la página de créditos. Ambas ediciones tienen la misma cubierta.',
    tasks: [
      {
        skill: 'main',
        ask: '¿Qué cambia al descubrir la fotografía de la feria?',
        options: [
          'Hay que distinguir el original de sus copias',
          'Se sabe quién cosió la primera puerta',
          'Se conoce la fecha exacta de cada bordado',
        ],
        why: 'La inscripción confirma que el plano se reprodujo. El parecido entre dos piezas ya no basta para identificarlas como originales.',
      },
      {
        skill: 'sequence',
        ask: '¿Qué orden respetan las fechas conocidas?',
        options: [
          'Crecida, copia escolar, entrada del costurero',
          'Copia escolar, crecida, entrada del costurero',
          'Crecida, entrada del costurero, copia escolar',
        ],
        why: 'Febrero corresponde a la crecida, mayo a la copia para la escuela y junio al registro del costurero.',
      },
      {
        skill: 'inference',
        ask: 'Aunque coincidan las puntadas, ¿qué queda por demostrar?',
        options: [
          'Que el cuadrado perteneciera a ese retal concreto',
          'Que existiera una copia para la escuela',
          'Que Tomás apareciera con un plano en la feria',
        ],
        why: 'La coincidencia permite proponer un encaje. Otra copia podría tener las mismas marcas.',
      },
      {
        skill: 'inference',
        ask: '¿Qué se puede deducir de la recepción en agosto?',
        options: [
          'Para entonces ya se habían publicado las dos ediciones',
          'El ejemplar pertenece a la segunda edición',
          'El ejemplar procede de la tirada de marzo',
        ],
        why: 'La fecha de llegada es posterior a las dos publicaciones. Por sí sola no distingue a qué tirada pertenece el ejemplar.',
      },
    ],
  },
  {
    title: 'Con los ojos cerrados',
    story:
      'Ane propuso fabricar una réplica para las visitas y conservar las piezas sueltas en sus fundas. Oier, que leía mapas al tacto, probó el primer modelo. Encontró el muelle y contó los escalones, pero siguió de largo al pasar por la puerta. El fieltro quedaba casi al ras del lino. En el segundo modelo, Alba levantó el contorno de la puerta con una trenza. Sin que nadie le dijera dónde detenerse, Oier paró al tocar el cuadrado.',
    transfer:
      'Dos personas confunden los botones de un mando en la oscuridad. En un prototipo, elevas el botón de encendido sin moverlo ni cambiar el resto de botones.',
    tasks: [
      {
        skill: 'detail',
        ask: '¿Qué añadió Alba en el segundo modelo?',
        options: [
          'Una trenza en el perímetro de la puerta',
          'Un cuarto nudo al pie de la escalera',
          'Un cordón más grueso en el muelle',
        ],
        why: 'Alba levantó con una trenza el contorno del cuadrado que representaba la puerta.',
      },
      {
        skill: 'sequence',
        ask: '¿Qué hizo Oier en la primera prueba tras contar los escalones?',
        options: [
          'Pasó de largo por la puerta',
          'Se detuvo al tocar el cuadrado',
          'Pidió que se cosiera la pieza gris',
        ],
        why: 'Oier encontró el muelle y los escalones, pero pasó de largo. Se detuvo ante la puerta en la segunda versión.',
      },
      {
        skill: 'inference',
        ask: '¿Qué permite afirmar la prueba de las dos réplicas?',
        options: [
          'Oier detectó la puerta en la versión con relieve',
          'La puerta original llevaba una trenza',
          'El color gris ayudó a Oier a localizar la salida',
        ],
        why: 'La prueba documenta cómo leyó Oier la réplica nueva. No revela la forma original de la puerta ni un efecto del color.',
      },
      {
        skill: 'main',
        ask: '¿Qué prueba responde mejor al problema del mando?',
        options: [
          'Comparar si encuentran el encendido a oscuras en ambos mandos',
          'Preguntar qué mando prefieren al verlo sobre la mesa',
          'Medir cuánto tardan en cambiar de canal con luz',
        ],
        why: 'La dificultad aparece al buscar el botón a oscuras. Comparar ambos mandos en esa situación pone a prueba el cambio.',
      },
    ],
  },
  {
    title: 'La puerta al alcance de la mano',
    story:
      'En la inauguración, Leire colocó tres cartelas. La primera, junto a la tela antigua, decía «Plano del acceso al refugio. Ejemplar sin fechar». La segunda acompañaba la voz de Alba y distinguía lo que vio de lo que le contó Mara. La tercera invitaba a tocar la réplica y explicaba la trenza añadida para las visitas. Al cerrar, Ane devolvió el libro al banco bajo las glicinias. Esta vez dejó dentro un sobre vacío con una pregunta. «¿Qué detalle de tu calle podrías dibujar con un hilo?»',
    transfer:
      'Preparas una receta familiar para compartirla. Conservas la libreta de tu abuela, una grabación de tu tío contando cómo la cocinaba y tu adaptación con menos azúcar.',
    tasks: [
      {
        skill: 'main',
        ask: '¿Qué idea organiza las tres cartelas de la exposición?',
        options: [
          'Distinguir la pieza conservada, el testimonio y la adaptación',
          'Atribuir los tres trabajos a una misma persona',
          'Presentar los tres objetos como originales de la crecida',
        ],
        why: 'La tela, la entrevista y la réplica aportan cosas distintas. Cada cartela aclara la procedencia y el alcance de su pieza.',
      },
      {
        skill: 'detail',
        ask: '¿Qué información dejó abierta la cartela del plano antiguo?',
        options: ['La fecha del ejemplar', 'El destino del recorrido', 'La existencia del refugio'],
        why: 'El texto identifica un plano de acceso al refugio y califica el ejemplar de «sin fechar».',
      },
      {
        skill: 'inference',
        ask: '¿Qué pretende la pregunta que Ane deja al cerrar?',
        options: [
          'Invitar a representar un lugar conocido mediante el tacto',
          'Pedir una fecha para el plano que se expone',
          'Pedir que se identifique a quien cosió el retal',
        ],
        why: 'La pregunta traslada el gesto de dibujar con hilo a un detalle de la calle del lector.',
      },
      {
        skill: 'main',
        ask: '¿Qué presentación conserva mejor la procedencia de la receta?',
        options: [
          'Distinguir la receta escrita, el recuerdo oral y tu cambio',
          'Usar el nombre de tu abuela para la versión menos dulce',
          'Añadir la voz de tu tío como si leyera tu adaptación',
        ],
        why: 'La libreta documenta la receta escrita, la grabación aporta un recuerdo y la reducción del azúcar es una decisión tuya.',
      },
    ],
  },
];
