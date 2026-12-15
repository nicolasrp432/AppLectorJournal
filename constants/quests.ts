export interface Quest {
  id: string;
  title: string;
  skill: string;
  hook: string;
  story: string;
  prompt: string;
  evidence: string;
  ideas: string[];
  question: string;
  // Los tres elementos se guardan en orden de solución. La práctica libre usa el caso de elección.
  sequence?: { task: string; tiles: [string, string, string]; why: string };
  options: { label: string; feedback: string }[];
  correct: number;
  review: string;
}

export const QUESTS: Quest[] = [
  {
    id: 'panaderia',
    title: 'La cola del sábado',
    skill: 'Identificar la causa',
    hook: 'A Clara le sobraron cuarenta barras. La cola seguía dando la vuelta a la esquina.',
    story: `Los sábados, la cola de la panadería de Clara llegaba hasta la esquina. Pensó que faltaba pan. El viernes, antes de cerrar, dejó preparadas dos bandejas más.

Al día siguiente sobraron cuarenta barras y la cola seguía allí. Clara dejó el horno y miró el mostrador. Los clientes ya tenían el pan en la mano. Todos esperaban para pagar.

El sábado siguiente, Clara volvió a hornear la cantidad habitual. Durante la hora punta, su hermano abrió una segunda caja. Por primera vez en meses, a las diez de la mañana ya no había cola en la acera.`,
    prompt: 'Sin mirar, explica qué vio Clara y por qué funcionó su segundo intento.',
    evidence: 'Los clientes ya tenían el pan en la mano. Todos esperaban para pagar.',
    ideas: [
      'La espera se acumulaba al cobrar, incluso con pan de sobra.',
      'Con otra caja en hora punta bastó la cantidad habitual de pan.',
    ],
    question: 'En un festival quedan mesas libres. Hay gente esperando con la comida en la mano junto al único punto de recogida de cubiertos. ¿Qué prueba harías primero?',
    options: [
      { label: 'Señalar mejor las mesas disponibles.', feedback: 'Serviría si costara encontrar sitio. La cola se forma antes de que la gente pueda sentarse a comer.' },
      { label: 'Repartir cubiertos en dos puntos.', feedback: 'Actúas justo donde se detiene la gente. Si la espera baja con el mismo número de mesas, tendrás una pista útil.' },
      { label: 'Preparar más platos antes de la hora punta.', feedback: 'Quienes esperan ya llevan la comida. Acelerar la cocina podría hacer crecer la cola de los cubiertos.' },
    ],
    correct: 1,
    review: '¿Por qué pudo Clara volver a hornear menos pan y aun así acabar con la cola?',
  },
  {
    id: 'audio',
    title: 'El último ferry',
    skill: 'Ordenar los hechos',
    hook: 'A las nueve llegó un mensaje del muelle. El último barco ya estaba en alta mar.',
    story: `A las nueve en punto, Inés recibió un audio de su padre. «Estoy en el muelle. ¡Guárdame cena!». El último ferry había salido a las ocho y media. Inés ya iba a llamar al hotel del puerto cuando oyó algo detrás de su voz.

Era el pregón de la pescadería. Cada tarde, a las ocho y cuarto, el dueño subastaba la última caja de sardinas. Inés volvió a escuchar el mensaje. Entre las risas se oía la hora de la subasta.

Su padre apareció a cenar. Había grabado el audio en el muelle y el móvil recuperó la cobertura a mitad de la travesía.`,
    prompt: 'Sin mirar, reconstruye el viaje del mensaje. ¿Qué detalle hizo dudar a Inés?',
    evidence: 'Había grabado el audio en el muelle y el móvil recuperó la cobertura a mitad de la travesía.',
    ideas: [
      'El pregón situaba la grabación antes de la salida del ferry.',
      'El audio llegó más tarde porque el móvil estuvo sin cobertura.',
    ],
    sequence: {
      task: 'A mediodía, Alba publica una foto de una plaza mojada. Se hizo diez minutos antes de que abriera el mercado a las nueve. Ordena los hechos del primero al último.',
      tiles: ['Alba toma la foto.', 'Abre el mercado.', 'Alba publica la foto.'],
      why: 'La foto se tomó a las 8:50. El mercado abrió a las 9:00 y la publicación llegó a las 12:00. La foto cuenta cómo estaba la plaza por la mañana.',
    },
    question: 'Un vecino publica a mediodía una foto de tu calle inundada. Quieres saber si la foto muestra lo que ocurría hace unos minutos. ¿Qué dato buscarías?',
    options: [
      { label: 'La hora de captura del archivo original.', feedback: 'Es la hora que interesa para situar la escena. Contrástala con el vecino si el reloj de la cámara puede estar mal.' },
      { label: 'La hora del primer comentario en la foto.', feedback: 'Indica cuándo reaccionó alguien. La imagen podría llevar horas guardada en el teléfono.' },
      { label: 'La hora a la que empezó a llover.', feedback: 'Te da contexto sobre la tormenta, pero la calle pudo inundarse y despejarse antes de la publicación.' },
    ],
    correct: 0,
    review: '¿Qué sonido ayudó a Inés a situar a su padre en el tiempo y por qué recibió el mensaje tan tarde?',
  },
  {
    id: 'butacas',
    title: 'Las butacas vacías',
    skill: 'Detectar qué falta',
    hook: 'El público pidió una segunda función. La mitad de la sala se había ido.',
    story: `Al terminar el estreno, Leo dejó una urna junto a la puerta. Preguntó si debía repetir la obra el domingo. Recogió cuarenta votos a favor y dos en contra. Corrió a reservar el teatro.

La acomodadora lo alcanzó en la escalera. Habían entrado ochenta y cuatro personas. Durante el descanso, cuarenta y dos recogieron el abrigo y salieron por la puerta lateral. La urna seguía guardada en el despacho.

Leo frenó la reserva. A la mañana siguiente escribió a quienes se habían marchado. Quería saber si el problema era la obra, el horario o algo que todavía no se le había ocurrido.`,
    prompt: 'Sin mirar, cuenta por qué Leo dejó de fiarse de una votación tan favorable.',
    evidence: 'Durante el descanso, cuarenta y dos recogieron el abrigo y salieron por la puerta lateral.',
    ideas: [
      'Solo pudo votar la mitad que se quedó hasta el final.',
      'Faltaba conocer la opinión de quienes se marcharon antes.',
    ],
    question: 'Casi todos los que terminan un curso dicen que el primer tema es fácil. Muchos alumnos abandonan precisamente ahí. ¿A quién preguntarías para entenderlo mejor?',
    options: [
      { label: 'A más personas que hayan terminado el curso.', feedback: 'Tendrías más testimonios del mismo grupo. Quienes se atascaron al principio seguirían sin voz.' },
      { label: 'A quienes enseñan el primer tema.', feedback: 'Pueden sugerir posibles obstáculos. Para averiguar qué vivieron quienes se marcharon, aún necesitas oírlos.' },
      { label: 'A quienes dejaron el curso durante ese tema.', feedback: 'Son las voces que faltan. Preguntar qué pasó permite descubrir tanto problemas de dificultad como motivos ajenos al curso.' },
    ],
    correct: 2,
    review: '¿Quién se quedó fuera de la encuesta del teatro y qué decisión cambió Leo al enterarse?',
  },
  {
    id: 'tazas',
    title: 'Doce tazas rotas',
    skill: 'Comparar proporciones',
    hook: 'Doce tazas rotas y todos miran a Bruno. Él pide que le traigan los albaranes.',
    story: `Mara abrió el cuaderno de reclamaciones del taller. Doce tazas rotas en la ruta del norte y seis en la del sur. «Quitadle la furgoneta a Bruno», bromeó alguien. Bruno, el conductor del norte, dejó de sonreír.

Pidió los albaranes de esa misma semana. Él había llevado seiscientas tazas. En la ruta del sur habían viajado cien. Mara dibujó seis cajas de cien en la pizarra y repartió las doce roturas del norte a partes iguales.

Por cada cien tazas habían llegado rotas dos en el norte y seis en el sur. Ahora Mara quería ver cómo embalaban los pedidos.`,
    prompt: 'Sin mirar, explica por qué las doce roturas de Bruno podían dar una impresión equivocada.',
    evidence: 'Por cada cien tazas habían llegado rotas dos en el norte y seis en el sur.',
    ideas: [
      'Bruno transportó seis veces más tazas que la otra ruta.',
      'Por cada cien hubo dos roturas en el norte y seis en el sur.',
    ],
    sequence: {
      task: 'Tres cines han devuelto entradas. Ordénalos de menor a mayor proporción de devoluciones por entrada vendida.',
      tiles: ['Sol · 8 de 400', 'Luna · 6 de 200', 'Mar · 5 de 100'],
      why: 'Imagina cien ventas en cada cine. Sol devuelve dos entradas, Luna tres y Mar cinco. Sol tiene el mayor número de devoluciones y la menor proporción.',
    },
    question: 'Un cine devolvió 8 entradas de 400 vendidas. Otro devolvió 5 de 100. ¿Dónde fue más frecuente la devolución por entrada vendida?',
    options: [
      { label: 'En el primero, que devolvió ocho.', feedback: 'Ocho es el total mayor, pero se reparte entre cuatrocientas entradas. Eso equivale a dos de cada cien.' },
      { label: 'En el segundo, con cinco de cada cien.', feedback: 'Exacto. Sobre cien ventas, el segundo devolvió cinco entradas y el primero dos. Las cifras por sí solas no explican el motivo.' },
      { label: 'Haría falta saber cuánto costó cada entrada.', feedback: 'El precio importaría para comparar el dinero devuelto. Para comparar la frecuencia bastan las ventas y las devoluciones.' },
    ],
    correct: 1,
    review: '¿Qué anotó Mara en la pizarra para comparar las dos rutas y qué descubrió sobre la de Bruno?',
  },
  {
    id: 'terraza',
    title: 'La mesa de la azotea',
    skill: 'Leer condiciones',
    hook: 'Julia llegó a tiempo, enseñó su reserva y vio cómo otra pareja ocupaba la última mesa con vistas.',
    story: `Julia llevaba un mes preparando la sorpresa. Al llegar al restaurante enseñó el correo de confirmación. «Mesa para dos, viernes a las nueve. Acceso a la azotea solo con reserva». Eran las nueve menos diez.

Desde el ascensor vio cómo otra pareja se sentaba en la última mesa de la terraza. El camarero la acompañó al comedor de abajo. Julia abrió el correo para protestar y esta vez leyó también la línea siguiente.

«Las mesas de la azotea se asignan por orden de llegada entre quienes hayan reservado». Su reserva le daba derecho a cenar. Las vistas dependían de llegar antes que los demás.`,
    prompt: 'Sin mirar, explica qué le garantizaba el correo a Julia y qué dependía de otra condición.',
    evidence: 'Las mesas de la azotea se asignan por orden de llegada entre quienes hayan reservado',
    ideas: [
      'La reserva garantizaba una mesa y permitía optar a la azotea.',
      'Las mesas con vistas se repartían por orden de llegada.',
    ],
    question: 'Un cartel dice «Visita al archivo solo para socios. Diez plazas por sorteo entre los inscritos». Eres socio y te inscribes el primero. ¿Qué puedes dar por seguro?',
    options: [
      { label: 'Tienes plaza por estar entre los diez primeros.', feedback: 'El cartel limita las plazas a diez, pero el orden de inscripción no decide quién entra.' },
      { label: 'Tienes plaza por ser socio y haberte inscrito.', feedback: 'Cumples los requisitos para participar. Aún queda la selección por sorteo.' },
      { label: 'Entras en el sorteo de las diez plazas.', feedback: 'Has cumplido las condiciones de participación. Para visitar el archivo todavía necesitas que salga tu nombre.' },
    ],
    correct: 2,
    review: '¿Qué dos reglas del restaurante explican que Julia tuviera reserva y acabara cenando abajo?',
  },
  {
    id: 'zumbido',
    title: 'El invitado invisible',
    skill: 'Poner a prueba una hipótesis',
    hook: 'Cada vez que grababan el final del programa, aparecía un zumbido. Nadie lo oía en la sala.',
    story: `Faltaban diez minutos para entregar el episodio. En los auriculares de Vera volvió a sonar aquel zumbido. Cambió el micrófono y desconectó el portátil de la corriente. La siguiente toma salió limpia.

Su compañero ya estaba guardando el micrófono viejo cuando Vera le pidió una última prueba. Volvieron a conectarlo y dejaron el portátil funcionando con batería. Grabaron diez segundos de silencio. La pista seguía limpia.

Sin tocar el micrófono, Vera enchufó el cargador. El zumbido volvió. Al desenchufarlo desapareció otra vez. Terminaron de grabar con el equipo de siempre y un ojo puesto en el porcentaje de batería.`,
    prompt: 'Sin mirar, explica por qué la primera toma limpia no resolvía el misterio y qué hizo Vera después.',
    evidence: 'Sin tocar el micrófono, Vera enchufó el cargador. El zumbido volvió.',
    ideas: [
      'Al principio cambiaron dos cosas a la vez.',
      'Con el mismo micrófono, el ruido aparecía al conectar el cargador.',
    ],
    question: 'Cambias de café y ajustas la molienda. El espresso sale amargo. ¿Qué prueba aislaría mejor el efecto de la molienda con el café nuevo?',
    options: [
      { label: 'Usar el café nuevo con el ajuste anterior y mantener el resto igual.', feedback: 'Solo varía la molienda respecto a la taza amarga. Así puedes comparar qué cambia con esos mismos granos.' },
      { label: 'Usar el café anterior y mantener el ajuste nuevo.', feedback: 'Aislarías el cambio de granos. La pregunta era qué efecto tiene la molienda sobre el café nuevo.' },
      { label: 'Volver al café y a la molienda de siempre.', feedback: 'Quizá recuperes el sabor que te gusta. Si cambias ambas cosas a la vez, seguirá sin estar claro cuánto influyó la molienda.' },
    ],
    correct: 0,
    review: '¿Qué mantuvo igual Vera en su última prueba y qué hizo aparecer y desaparecer el zumbido?',
  },
  {
    id: 'maleta',
    title: 'El traje de boda',
    skill: 'Combinar pistas',
    hook: 'Tres maletas negras, un traje de boda y seis minutos para que saliera el tren.',
    story: `Quedaban seis minutos para el tren de Nico. En la consigna quedaban tres maletas negras idénticas. Dentro de una viajaba el traje de su boda. La lluvia había borrado casi todo el número del resguardo. Solo se distinguía un seis al final.

La encargada consultó el registro. Las maletas 16 y 26 habían entrado por la mañana. La 36, por la tarde. Nico llegó a la estación después de comer, pero su hermana había dejado la maleta a las ocho de la mañana.

Entonces llegó su mensaje. «Pedí que la guardaran de pie». En el registro, solo la 26 y la 36 llevaban esa indicación.`,
    prompt: 'Sin mirar, deduce qué maleta debe comprobar Nico y explica cómo descartaste las otras dos.',
    evidence: 'En el registro, solo la 26 y la 36 llevaban esa indicación.',
    ideas: [
      'La hermana dejó la maleta por la mañana, lo que descarta la 36.',
      'De las dos de la mañana, solo la 26 debía guardarse de pie.',
    ],
    question: 'Quieres ir al mercado sin cambiar de autobús y llegar antes de las diez. Las líneas 4 y 7 van directas. La 4 llega a las diez y cuarto, la 7 y la 9 a las nueve y media. ¿Cuál tomas?',
    options: [
      { label: 'La 4, que me lleva directamente al mercado.', feedback: 'La 4 evita el transbordo, pero llega quince minutos después de tu límite.' },
      { label: 'La 7, que me deja media hora de margen.', feedback: 'Cumple las dos condiciones. Entre las líneas directas, solo la 7 llega antes de las diez.' },
      { label: 'La 9, que llega a la misma hora que la 7.', feedback: 'El horario encaja, pero la 9 queda fuera de la lista de líneas directas.' },
    ],
    correct: 1,
    review: '¿Qué dos datos del registro permitían encontrar el traje de Nico y qué número coincidía con ambos?',
  },
];
