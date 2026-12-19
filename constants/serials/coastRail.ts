import type { Episode } from '../../lib/serials';

type Question = Episode['tasks'][number];
const q = (
  skill: Question['skill'],
  ask: string,
  options: Question['options'],
  why: string,
): Question => ({ skill, ask, options, why });

// El despertar · El correo del agua
export const coast: Episode[] = [
  {
    title: 'Una dirección imposible',
    story:
      'En la inauguración de la exposición del faro, una mujer le entregó a Leire una postal de Bermeo. En el anverso brillaban dos faroles. Al dorso, bajo el sello, se leía «Para las hijas de la farera. Casa del Agua, sin número». La mujer había buscado aquella dirección en el plano actual del puerto. Ni rastro.',
    transfer:
      'Te llega una caja con el dibujo de un cerezo en la tapa. La etiqueta de entrega, pegada en la base, indica «Patio interior».',
    tasks: [
      q(
        'detail',
        '¿Qué había en el anverso de la postal?',
        ['Dos faroles', 'Un plano del puerto', 'Un sello de correos'],
        'El anverso es la cara con la imagen. La dirección y el sello estaban al dorso.',
      ),
      q(
        'main',
        '¿Qué misterio abre la visita?',
        [
          'Dónde estaba la Casa del Agua',
          'Quién encendió los faroles',
          'Cómo llegó la farera a Bermeo',
        ],
        'La visitante traía una dirección que no encontraba en el plano de hoy.',
      ),
      q(
        'inference',
        '¿Qué podemos afirmar de la casa?',
        [
          'Su nombre figura en una postal',
          'El puerto cambió su número',
          'Derribaron la casa hace años',
        ],
        'Que un nombre falte en un plano reciente no explica qué ocurrió con el lugar. La postal sí documenta el nombre.',
      ),
      q(
        'detail',
        '¿Dónde debes dejar la caja?',
        ['En el patio interior', 'Junto al cerezo', 'En la entrada principal'],
        'La etiqueta da la instrucción. El árbol forma parte del dibujo de la tapa.',
      ),
    ],
  },
  {
    title: 'El cajón de los jueves',
    story:
      'Al día siguiente, Iker sacó del museo un mueble de reparto. Cada cajón llevaba escrito un día de la semana. Leire abrió el del jueves, levantó una pila de sobres y encontró una tira de cartón. Tres nombres a tinta, en orden de reparto. La lonja, la Casa del Agua y, al final, el horno de sal.',
    transfer:
      'El repartidor de tu calle empieza por la floristería. Después te trae el pedido y termina en la farmacia. Acaba de salir de la floristería.',
    tasks: [
      q(
        'sequence',
        '¿Qué hizo Leire justo antes de encontrar el cartón?',
        ['Levantó unos sobres', 'Abrió el mueble del lunes', 'Retiró una caja de sal'],
        'Abrió el cajón del jueves y levantó los sobres que tapaban la tira.',
      ),
      q(
        'detail',
        '¿Qué parada cerraba el reparto?',
        ['El horno de sal', 'La Casa del Agua', 'La lonja'],
        '«Al final» sitúa el horno tras las otras dos paradas.',
      ),
      q(
        'inference',
        'Si siguieras la lista desde la lonja, ¿cuándo buscarías la casa?',
        ['Antes de llegar al horno', 'Tras pasar por el horno', 'Al terminar el recorrido'],
        'La casa ocupa el segundo lugar de tres. La lista orienta la búsqueda, aunque no indique distancias.',
      ),
      q(
        'sequence',
        'Si sigue su ronda habitual, ¿qué hará ahora?',
        ['Entregarte el pedido', 'Ir a la farmacia', 'Entrar en la floristería'],
        'Tu entrega va entre la floristería y la farmacia. Ya ha salido de la primera.',
      ),
    ],
  },
  {
    title: 'La cuesta de vuelta',
    story:
      'Entre la lonja y el horno había una cuesta con once portales. Leire se disponía a llamar al primero cuando una cartera jubilada la detuvo. «Por ahí volvíamos. A la ida bajábamos al muelle por una escalera de hierro. Con el carro vacío, subir la cuesta era un paseo». La escalera seguía en pie, detrás de la lonja.',
    transfer:
      'El folleto de la ruta indica que se entra por el pinar y se regresa por la playa. Tu grupo todavía está de camino al refugio.',
    tasks: [
      q(
        'main',
        '¿Qué corrige la cartera?',
        [
          'La elección del camino de ida',
          'La numeración de los portales',
          'El orden de los días de reparto',
        ],
        'Leire buscaba en la cuesta. La cartera distingue por dónde salían y por dónde volvían.',
      ),
      q(
        'detail',
        '¿Dónde se conservaba la escalera?',
        ['Detrás de la lonja', 'Dentro del horno', 'Al final de la cuesta'],
        'Al final del relato, la escalera de hierro aún se conserva detrás de la lonja.',
      ),
      q(
        'sequence',
        '¿En qué momento subían la cuesta con el carro?',
        ['A la vuelta, ya sin carga', 'A la ida, con los sobres', 'Antes de bajar al muelle'],
        'La cartera enlaza el regreso con el carro vacío. La escalera correspondía a la ida.',
      ),
      q(
        'inference',
        '¿Dónde buscarías al grupo en este tramo?',
        ['Entre los pinos', 'En la orilla del mar', 'Dentro del refugio'],
        'El grupo aún va hacia el refugio. El tramo por la playa corresponde al regreso.',
      ),
    ],
  },
  {
    title: 'La sombra del tendedero',
    story:
      'Desde el último peldaño se veía una pared lisa. Iker extendió una foto del muelle sobre la barandilla. En ella, un toldo a rayas cubría la pared. Por debajo asomaban tres pares de sábanas, cada uno con sus iniciales bordadas. A un lado, una muchacha sujetaba una cesta. «Una lavandería», aventuró Iker. Leire escribió esa palabra a lápiz y añadió una interrogación.',
    transfer:
      'Encuentras un cuaderno lleno de recetas, con manchas de harina y precios a lápiz. En la primera página figura el nombre de tu abuelo.',
    tasks: [
      q(
        'detail',
        '¿Qué distinguía a los pares de sábanas?',
        ['Las iniciales bordadas', 'El color de las rayas', 'El tamaño de las cestas'],
        'Las letras estaban bordadas en la ropa. Las rayas pertenecían al toldo.',
      ),
      q(
        'inference',
        '¿Qué expresa la interrogación de Leire?',
        [
          'La lavandería es una posibilidad',
          'La foto se tomó en otro muelle',
          'Iker se equivocó de muchacha',
        ],
        'Las prendas marcadas sugieren que se lavaba ropa para varias personas. Falta confirmar el uso del lugar.',
      ),
      q(
        'main',
        '¿Qué recoge mejor el hallazgo de la pareja?',
        [
          'Una foto da pistas sobre un oficio',
          'Una carta identifica a una familia',
          'Un letrero revela el nombre de la casa',
        ],
        'Una cesta y varias sábanas dan pie a una conjetura. No aparece un nombre del establecimiento.',
      ),
      q(
        'inference',
        '¿Qué dato puedes registrar sin investigar más?',
        [
          'El cuaderno lleva su nombre',
          'Tu abuelo vendía pan a diario',
          'Tu abuelo inventó las recetas',
        ],
        'El nombre se lee en la portada interior. Los precios y la harina dejan abiertas varias explicaciones.',
      ),
    ],
  },
  {
    title: 'Dos columnas de tinta',
    story:
      'De vuelta en el archivo, Leire pidió el libro de cuentas del muelle. En la columna de gastos leyó «Casa del Agua, arreglo del toldo». En la de ingresos, a la misma altura, aparecía «Lavandería Sol, alquiler del local de la cuesta». Iker siguió el renglón con la uña. Al pasar la página encontraron la clave del libro. Cada columna seguía su propio calendario.',
    transfer:
      'En la cartelera hay dos listas independientes. A la izquierda se ordenan las películas por título. A la derecha, las charlas por fecha. Coinciden en altura dos entradas.',
    tasks: [
      q(
        'inference',
        '¿Por qué sería arriesgado unir los dos pagos?',
        [
          'Cada columna ordenaba sus propias fechas',
          'Las dos columnas usaban la misma tinta',
          'La hoja carecía de títulos y conceptos',
        ],
        'Dos apuntes a la misma altura podían corresponder a días distintos. La posición por sí sola no los vincula.',
      ),
      q(
        'detail',
        '¿Qué pago mencionaba expresamente la Casa del Agua?',
        ['La reparación del toldo', 'El alquiler de la cuesta', 'El lavado de las sábanas'],
        'El gasto por arreglar el toldo llevaba ese nombre. El alquiler aparecía en la columna de ingresos.',
      ),
      q(
        'sequence',
        '¿Cuándo dieron con la explicación de las columnas?',
        [
          'Tras seguir el renglón y pasar la hoja',
          'Antes de consultar el libro de cuentas',
          'Mientras buscaban el local en la cuesta',
        ],
        'Iker siguió el renglón y la clave apareció en la página siguiente.',
      ),
      q(
        'main',
        '¿Qué advertencia convendría añadir a la cartelera?',
        [
          'Lee cada lista de arriba abajo',
          'Cada charla comenta la película de al lado',
          'Busca las películas según su fecha',
        ],
        'Las listas tienen criterios distintos. La coincidencia de altura no forma parejas.',
      ),
    ],
  },
  {
    title: 'La tercera copia',
    story:
      'En la trastienda de una imprenta, Iker encontró tres copias de un anuncio. Las dos primeras ofrecían «agua dulce para barcos» y daban como referencia la escalera de hierro. La tercera llevaba una corrección en tinta violeta. Donde antes decía «junto a la escalera», alguien había escrito «bajo el toldo de la Casa del Agua». Ninguna copia llevaba fecha. La imprenta conservaba también los encargos que jamás llegaron a publicarse.',
    transfer:
      'Un compañero comparte el borrador de una oferta de trabajo. El documento indica el sueldo y la jornada, pero el anuncio aún espera la aprobación de dirección.',
    tasks: [
      q(
        'sequence',
        '¿Qué indicación sustituyó a «junto a la escalera»?',
        [
          'Bajo el toldo de la Casa del Agua',
          'En la trastienda de la imprenta',
          'A bordo de los barcos del puerto',
        ],
        'La enmienda violeta reemplaza la referencia a la escalera por otra más concreta.',
      ),
      q(
        'main',
        '¿Qué aporta el anuncio a la investigación?',
        [
          'Relaciona la casa con el suministro de agua',
          'Fija la fecha en que cerró la imprenta',
          'Confirma la venta de sábanas a los barcos',
        ],
        'El anuncio ofrece agua dulce y sitúa el servicio bajo el toldo de la casa.',
      ),
      q(
        'inference',
        '¿Qué duda quedaría incluso si identificaran la letra violeta?',
        [
          'Si el anuncio llegó a publicarse',
          'Qué producto ofrecía el anuncio',
          'Qué color tenía la corrección',
        ],
        'Conocer al autor del cambio no demuestra que la imprenta difundiera el anuncio. También guardaba trabajos inéditos.',
      ),
      q(
        'inference',
        '¿Cómo contarías la noticia con precisión?',
        [
          'Hay una propuesta con sueldo definido',
          'La empresa acaba de abrir la selección',
          'Dirección ya ha aprobado la jornada',
        ],
        'El borrador recoge las condiciones. La decisión que permitiría publicarlas sigue pendiente.',
      ),
    ],
  },
  {
    title: 'El recibo del Miren',
    story:
      'Leire dejó de buscar anuncios y pidió a las familias del barrio que revisaran los papeles de sus barcos. Una tarde llegó el cuaderno del pesquero Miren. Entre dos hojas apareció un recibo por cuatro barriles de agua dulce, pagados en la Casa del Agua. Al margen, el patrón había dibujado un grifo bajo un toldo a rayas. La fecha coincidía con la de la postal, salvo por el año. El recibo era tres años anterior.',
    transfer:
      'El programa del teatro anuncia una función el 6 de mayo. Tu entrada lleva ese día y el mismo título, pero es de la temporada pasada.',
    tasks: [
      q(
        'inference',
        '¿Por qué el recibo aporta algo que faltaba en los anuncios?',
        [
          'Deja constancia de una compra concreta',
          'Muestra cómo se imprimían los anuncios',
          'Identifica a quien reparó el toldo',
        ],
        'Un anuncio ofrece un servicio. El recibo documenta que el Miren pagó por cuatro barriles.',
      ),
      q(
        'sequence',
        '¿Qué documento es más antiguo y por cuánto?',
        ['El recibo, por tres años', 'La postal, por tres años', 'El recibo, por cuatro años'],
        'Coinciden el día y el mes. La frase final sitúa el pago tres años antes de la postal.',
      ),
      q(
        'detail',
        '¿Qué dibujó el patrón en el margen?',
        [
          'Un grifo protegido por un toldo',
          'Una escalera junto a un pesquero',
          'Cuatro barriles al pie de una lona',
        ],
        'Los barriles se mencionan en el recibo. El dibujo muestra el grifo y las rayas del toldo.',
      ),
      q(
        'inference',
        '¿Qué impide dar por válida tu entrada para esta función?',
        ['Pertenece a otra temporada', 'Lleva un título diferente', 'Indica otro día de mayo'],
        'El título y el día coinciden. El año de la función también importa.',
      ),
    ],
  },
  {
    title: 'Una placa a ras de suelo',
    story:
      'El museo propuso poner una placa donde empezaba la cuesta. Leire llevó al comité el dibujo del grifo y una fotografía más amplia. En ella se distinguía la última grada de la escalera de hierro tocando el toldo a rayas. El comité trasladó la placa al pie de la escalera. Allí se puede leer cómo se abastecía el Miren. Debajo queda una pregunta que la visitante de la postal pidió conservar. «¿Por qué recibían aquí el correo las hijas de la farera?»',
    transfer:
      'Editas una historia familiar. Una factura demuestra que tu tía compró el piano en 1983. Un primo cree que fue para celebrar una boda, pero desconoce cuál.',
    tasks: [
      q(
        'main',
        '¿Qué consigue la placa al combinar un relato y una pregunta?',
        [
          'Distinguir un uso probado de un vínculo pendiente',
          'Explicar dos oficios de las hijas de la farera',
          'Reunir los nombres de las antiguas carteras',
        ],
        'El abastecimiento del barco está documentado. La razón de que las hijas recibieran allí su correo sigue abierta.',
      ),
      q(
        'inference',
        '¿Qué pista decide el emplazamiento frente a la propuesta inicial?',
        [
          'La foto sitúa el toldo al pie de la escalera',
          'El dibujo muestra el grifo al inicio de la cuesta',
          'La postal incluye el número exacto del portal',
        ],
        'El encuadre amplio reúne en una sola imagen el toldo y el último peldaño. Así se puede localizar la escena.',
      ),
      q(
        'detail',
        '¿Quién pidió conservar la pregunta final?',
        [
          'La mujer que había llevado la postal',
          'La cartera que recordaba el reparto',
          'La fotógrafa que vivía en el faro',
        ],
        'Fue la visitante del museo quien quiso dejar abierta la pregunta sobre el correo.',
      ),
      q(
        'main',
        '¿Qué pie de foto respeta las pruebas disponibles?',
        [
          'Comprado en 1983. El motivo sigue por confirmar.',
          'Regalo de boda de 1983. Se desconoce la pareja.',
          'Piano familiar. La fecha de compra es incierta.',
        ],
        'La factura fija la compra y el año. La boda sigue siendo una hipótesis del primo.',
      ),
    ],
  },
];

// El ritmo · La hora de Ane
export const rail: Episode[] = [
  {
    title: 'Un domingo de vuelta',
    story:
      'Al ver su nombre junto al de su padre en la foto de la estación, Ane llamó a la radio local. Le ofrecieron cinco minutos en directo el domingo. «Tengo una condición», dijo. «Quiero que Leire me entreviste aquí, donde aún puedo tocar la rueda del reloj». Desde el estudio aceptaron llevar los micrófonos al andén.',
    transfer:
      'Un músico acepta participar en el festival si puede tocar al aire libre. La organización dispone de un teatro cubierto y de un patio sin techo.',
    tasks: [
      q(
        'detail',
        '¿Cuánto tiempo ofreció la emisora a Ane?',
        ['Cinco minutos', 'Un cuarto de hora', 'Media hora'],
        'La radio le reservó cinco minutos en la emisión del domingo.',
      ),
      q(
        'main',
        '¿Qué quiere hacer Ane?',
        [
          'Contar su historia desde la estación',
          'Grabar una visita al estudio de radio',
          'Escuchar el programa desde el tren',
        ],
        'Ane pide una entrevista en directo en el lugar donde trabajaba con su padre.',
      ),
      q(
        'sequence',
        '¿Qué hizo Ane al ver los dos nombres en la foto?',
        ['Llamó a la emisora', 'Instaló los micrófonos', 'Ajustó las agujas del reloj'],
        'La llamada viene justo después de mirar la foto. El traslado del equipo se acuerda más tarde.',
      ),
      q(
        'inference',
        '¿Qué propuesta cumple la condición del músico?',
        ['Un concierto en el patio', 'Un recital dentro del teatro', 'Un ensayo en el camerino'],
        'El patio está al aire libre. La condición se refiere al lugar de la actuación.',
      ),
    ],
  },
  {
    title: 'El lado del muro',
    story:
      'El lunes, Leire probó dos sitios para la entrevista. Junto al banco del andén, el micrófono recogía cada aviso por megafonía. Detrás del muro de ladrillo se oía hasta el roce de la manga de Ane al girar la rueda. Leire marcó ese segundo punto con un trocito de cinta verde.',
    transfer:
      'Vas a grabar una receta. En la cocina se cuela el ruido de la lavadora. En el comedor se entiende cada palabra, incluso cuando hablas bajo.',
    tasks: [
      q(
        'inference',
        '¿Qué ventaja tenía el segundo sitio para la entrevista?',
        [
          'Permitía captar sonidos muy suaves',
          'Acercaba el micrófono a los avisos',
          'Dejaba más espacio para el público',
        ],
        'Detrás del muro se distinguía hasta el roce de la ropa. Cerca del banco se colaban los avisos.',
      ),
      q(
        'sequence',
        '¿Qué recorrido siguió Leire durante la prueba?',
        ['Del banco al muro', 'Del muro al banco', 'Del estudio al tren'],
        'El banco aparece en la primera prueba. La cinta señala el segundo lugar, detrás del muro.',
      ),
      q(
        'detail',
        '¿Qué produjo el roce que captó el micrófono?',
        ['La manga de Ane', 'La cinta verde', 'La pata del banco'],
        'El sonido se oyó cuando Ane giró la rueda y rozó la manga.',
      ),
      q(
        'detail',
        '¿Qué aparato interfiere en la grabación de la cocina?',
        ['La lavadora', 'La batidora', 'La campana'],
        'El texto atribuye el ruido a la lavadora. Los otros dos aparatos podrían estar en una cocina, pero no se mencionan.',
      ),
    ],
  },
  {
    title: 'Una coma en el guion',
    story:
      'El martes, Leire leyó en voz alta la primera línea del guion. «Vamos a escuchar a Ane, la relojera del andén». Al oírla, Ane se echó a reír. «Así parece que me he pasado la vida entre relojes. En realidad, fui modista durante cuarenta años. A mi padre le ayudaba antes de abrir el taller». Leire tachó la frase que seguía a la coma.',
    transfer:
      'Presentas a Luis en una reunión. Es jardinero y, los sábados, ayuda a su hermana a vender fruta. Hoy explicará cómo cuida los rosales.',
    tasks: [
      q(
        'main',
        '¿Por qué revisan la presentación de Ane?',
        [
          'Confunde una tarea con su profesión principal',
          'Atribuye a su padre el trabajo de modista',
          'Cambia el horario de apertura del taller',
        ],
        'El guion la presenta como relojera. Ane explica que trabajaba de modista y ayudaba también con el reloj.',
      ),
      q(
        'sequence',
        '¿En qué momento ayudaba Ane a su padre?',
        ['Antes de abrir el taller', 'Al cerrar el taller', 'Durante el descanso del mediodía'],
        '«Antes de abrir» sitúa la tarea del andén al comienzo de su jornada.',
      ),
      q(
        'detail',
        '¿Qué parte del guion desapareció?',
        ['«La relojera del andén»', '«Vamos a escuchar»', '«A mi padre le ayudaba»'],
        'Leire tachó las palabras posteriores a la coma de la presentación. La frase sobre el padre pertenecía a la conversación.',
      ),
      q(
        'main',
        '¿Qué presentación es fiel a Luis y al tema de hoy?',
        [
          'Luis, jardinero, nos hablará de sus rosales',
          'Luis, frutero, explicará cómo vende los sábados',
          'Luis, jardinero, presentará la tienda de su hermana',
        ],
        'La jardinería es su profesión y los rosales son el tema anunciado. La venta de fruta es una actividad secundaria.',
      ),
    ],
  },
  {
    title: 'La pausa de las ocho',
    story:
      'En el primer ensayo, Leire hizo tres preguntas seguidas. Ane respondió a la última y dejó las otras dos en el aire. En el segundo, Leire preguntó qué pasaba a las ocho y esperó. Ane levantó un brazo, como hacía su padre. Luego explicó el gesto. «He tardado un poco porque, para acordarme, he tenido que volver a verle en la escalera».',
    transfer:
      'Tu compañera intenta recordar dónde guardó un contrato. Mientras piensa, le preguntas por la fecha, la carpeta y el cliente. Contesta con el nombre del cliente.',
    tasks: [
      q(
        'sequence',
        '¿Qué ocurrió entre la pregunta sobre las ocho y la explicación de Ane?',
        ['Ane alzó un brazo', 'Leire formuló otra pregunta', 'El padre bajó la escalera'],
        'Ane reprodujo el gesto antes de explicarlo con palabras. La escalera formaba parte de su recuerdo.',
      ),
      q(
        'inference',
        'Según Ane, ¿qué hizo durante la pausa?',
        [
          'Recordó a su padre en la escalera',
          'Calculó el tiempo disponible en la radio',
          'Esperó a que pasara el tren del ensayo',
        ],
        'Ane dice que tuvo que volver a ver mentalmente a su padre en la escalera para recordar.',
      ),
      q(
        'main',
        '¿Qué cambio distingue el segundo ensayo?',
        [
          'Leire dejó espacio tras una pregunta',
          'Ane contestó primero a la tercera pregunta',
          'Leire pidió una respuesta más breve',
        ],
        'En el primer ensayo se acumularon tres preguntas. En el segundo, Leire hizo una y esperó.',
      ),
      q(
        'inference',
        'Si te urge localizar el contrato, ¿qué harías ahora?',
        [
          'Preguntar dónde lo guardó y darle tiempo',
          'Pedir a la vez la fecha y el nombre del cliente',
          'Confirmar el nombre del cliente y seguir con otro tema',
        ],
        'El nombre del cliente ya está claro. Retomar una sola pregunta centra la conversación en el lugar que buscas.',
      ),
    ],
  },
  {
    title: 'Veinte segundos de más',
    story:
      'El miércoles llegó el horario definitivo. El boletín terminaba a las doce y diez. A las doce y quince arrancaba la música. Dentro de ese hueco, la presentadora necesitaba medio minuto para dar paso a la estación y otro medio para despedirse. Leire escuchó su ensayo con Ane, que duraba cuatro minutos y veinte segundos. En el margen del guion rodeó dos preguntas casi idénticas.',
    transfer:
      'Tienes diez minutos para una exposición. El público dispondrá de los dos últimos para preguntas. Tu ensayo, sin preguntas, ha durado nueve minutos.',
    tasks: [
      q(
        'detail',
        '¿Qué empezaba a las doce y cuarto?',
        ['La música', 'El boletín', 'La entrevista'],
        'Las doce y quince marcan el comienzo de la música y el final del espacio disponible.',
      ),
      q(
        'inference',
        '¿En cuánto se pasaba el ensayo del tiempo reservado para la entrevista?',
        ['Veinte segundos', 'Cuarenta segundos', 'Un minuto y veinte segundos'],
        'De los cinco minutos, las dos intervenciones de la presentadora ocupan uno. El ensayo dura veinte segundos más que los cuatro restantes.',
      ),
      q(
        'main',
        '¿Para qué serviría revisar las preguntas que rodeó Leire?',
        [
          'Acortar la entrevista evitando repeticiones',
          'Ampliar la despedida con otro testimonio',
          'Adelantar el boletín a la hora del ensayo',
        ],
        'Dos preguntas casi iguales ofrecen margen para recortar sin perder un tema de la conversación.',
      ),
      q(
        'inference',
        '¿Cuánto tienes que recortar como mínimo para respetar el turno del público?',
        ['Un minuto', 'Dos minutos', 'Tres minutos'],
        'Diez menos dos deja ocho minutos para hablar. El ensayo de nueve se pasa en uno.',
      ),
    ],
  },
  {
    title: 'El brazo y la rueda',
    story:
      'Para ahorrar tiempo, Leire ensayó una frase de enlace. «Su padre levantaba el brazo mientras Ane ajustaba la hora». Ane la interrumpió. «Si dices mientras, parece que ya estaba girando la rueda cuando vi su brazo. Yo esperaba a que me diera la señal. Algún día tardaba tanto que me daba tiempo a enhebrar tres agujas». Leire corrigió el enlace y volvió a leer la frase.',
    transfer:
      'En un taller, primero deben aprobar el presupuesto. Solo entonces pueden pedir las piezas. Un compañero escribe que piden las piezas mientras aprueban el presupuesto.',
    tasks: [
      q(
        'inference',
        '¿Por qué objeta Ane al uso de «mientras»?',
        [
          'Sugiere que los dos movimientos coincidían',
          'Indica que el padre esperaba una respuesta',
          'Da a entender que Ane movía la escalera',
        ],
        '«Mientras» permite imaginar acciones simultáneas. Para Ane, la señal tenía que llegar primero.',
      ),
      q(
        'detail',
        '¿Con qué mide Ane la duración de algunas esperas?',
        [
          'Con las agujas que podía enhebrar',
          'Con los trenes que llegaban al andén',
          'Con las vueltas que daba el engranaje',
        ],
        'Enhebrar tres agujas ilustra cuánto podía tardar su padre en indicar el momento.',
      ),
      q(
        'sequence',
        '¿Qué frase respeta el orden que recuerda Ane?',
        [
          'Él alzaba el brazo y entonces ella giraba la rueda',
          'Ella giraba la rueda y él confirmaba con el brazo',
          'Él empezaba a alzar el brazo a la vez que ella giraba',
        ],
        'La señal del padre ponía en marcha la acción de Ane. «Entonces» conserva la relación entre las dos.',
      ),
      q(
        'sequence',
        '¿Qué versión darías al cliente del taller?',
        [
          'Pedimos las piezas tras la aprobación',
          'Pedimos las piezas durante la revisión',
          'Aprobamos el presupuesto al recibir las piezas',
        ],
        '«Tras» coloca el pedido después de la aprobación. Las otras versiones eliminan ese requisito previo.',
      ),
    ],
  },
  {
    title: 'Voces en la cara B',
    story:
      'El viernes, Iker encontró al final de la cinta una conversación entre Ane y una aprendiz del taller. La radio quería usar diez segundos como entrada. Ane autorizó la difusión de su propia voz. La aprendiz, a quien localizaron el sábado, accedió a que guardaran la charla en el archivo, pero pidió que su voz quedara fuera de antena. Durante los diez segundos elegidos, ambas mujeres hablaban a la vez.',
    transfer:
      'Dos amigos salen en una foto de grupo. Uno permite compartirla en redes. El otro acepta aparecer en el álbum familiar, pero quiere quedar fuera de internet.',
    tasks: [
      q(
        'detail',
        '¿Qué uso de su voz aceptó la aprendiz?',
        [
          'Conservar la charla en el archivo',
          'Emitir diez segundos como entrada',
          'Incluir su saludo en la despedida',
        ],
        'Su permiso se limitó al archivo. Pidió quedar fuera de la emisión.',
      ),
      q(
        'sequence',
        '¿En qué orden se conocieron los límites del montaje?',
        [
          'Hallazgo, permiso de Ane y petición de la aprendiz',
          'Petición de la aprendiz, hallazgo y permiso de Ane',
          'Permiso de Ane, petición de la aprendiz y hallazgo',
        ],
        'Iker descubrió la charla el viernes. Tras la autorización de Ane pudieron consultar a la aprendiz el sábado.',
      ),
      q(
        'inference',
        '¿Qué alternativa respeta ambos permisos sin manipular las voces?',
        [
          'Guardar la charla y abrir con Ane en directo',
          'Emitir el fragmento sin anunciar los nombres',
          'Usar el fragmento a un volumen más bajo',
        ],
        'Las voces coinciden en el fragmento. Omitir los nombres o bajar el volumen seguiría difundiendo la voz de la aprendiz.',
      ),
      q(
        'inference',
        '¿Qué opción cumple las dos preferencias sobre la foto?',
        [
          'Publicar un recorte donde solo salga el primero',
          'Subir la foto entera sin etiquetar a nadie',
          'Compartir el grupo en internet durante un día',
        ],
        'El segundo amigo no quiere aparecer en internet. Un recorte que lo deje fuera respeta ese límite.',
      ),
    ],
  },
  {
    title: 'La última puntada',
    story:
      'El domingo, en plena emisión, Leire preguntó a Ane qué hacía al terminar de ajustar el reloj. Hubo un silencio. En el estudio, la presentadora acercó la mano al mando de la música. Antes de que lo tocara, sonó un chasquido. «Cerraba así mi costurero y me iba al taller», dijo Ane. Esa tarde, al preparar la grabación para la web, Iker propuso cortar la pausa. Leire le pidió que escuchara desde la pregunta hasta el chasquido. Iker retiró la mano del ratón.',
    transfer:
      'Preparas un pódcast. Tras preguntar a una artesana cómo comprueba una taza, se oyen dos golpecitos. Después explica que escucha si la pieza suena a hueco.',
    tasks: [
      q(
        'main',
        '¿Qué logra la respuesta de Ane con el costurero?',
        [
          'Une en un sonido sus dos tareas de la mañana',
          'Resuelve el motivo del retraso de la música',
          'Explica el mecanismo interno del reloj',
        ],
        'Cerrar el costurero marca el paso del ajuste del reloj al trabajo en el taller. El sonido cuenta parte de la historia.',
      ),
      q(
        'sequence',
        '¿Qué sucedió justo antes de que Ane explicara el chasquido?',
        [
          'Se oyó el cierre del costurero',
          'La presentadora puso música',
          'Iker apartó la mano del ratón',
        ],
        'La presentadora aún no había tocado el mando cuando sonó el cierre. La edición tuvo lugar esa tarde.',
      ),
      q(
        'inference',
        '¿Qué sugiere que Iker aparte la mano del ratón?',
        [
          'Se detiene a reconsiderar el corte',
          'Ha terminado de publicar la entrevista',
          'Ha decidido borrar la pregunta inicial',
        ],
        'Iker iba a recortar el silencio. Tras escuchar el pasaje se detiene, aunque el relato no confirma la edición final.',
      ),
      q(
        'main',
        '¿Qué montaje permite entender la demostración completa?',
        [
          'Pregunta, golpes en la taza y explicación',
          'Pregunta, música de fondo y despedida',
          'Golpes aislados y presentación del programa',
        ],
        'La pregunta da sentido a los golpes. La explicación aclara qué buscaba la artesana al escuchar la taza.',
      ),
    ],
  },
];
