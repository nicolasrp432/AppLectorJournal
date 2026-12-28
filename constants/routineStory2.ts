import type { Probe, Quiz, Scene } from './routineStory';

const s = (ask: string, text: string, ...quiz: Quiz): Scene => ({ ask, text, quiz });

// "Objetos perdidos", the second serial. Same rules as the first one: a scene
// answers its own `ask` and has to work as the first or the last of a session.
export const lostProperty: readonly Scene[] = [
  s(
    '¿Qué regla no tiene explicación?',
    `La oficina de objetos perdidos de la Estación del Norte abría toda la noche porque nadie se había acordado nunca de cambiarle el horario.

Vera empezó un viernes. Ramón, que se jubilaba, le enseñó las estanterías, el libro de registro y la cafetera. Después le dio una hoja con tres reglas.

La primera decía: «Pregunta siempre qué hay dentro». La segunda: «Quien trabaja aquí también ha perdido algo». La tercera estaba subrayada: «La maleta verde no se entrega a quien la pida».

—¿Y a quién se entrega, entonces? —preguntó Vera.

Ramón se puso el abrigo.

—Eso llevo pensándolo muchos años.`,
    '¿Qué dice la tercera regla?',
    'Que la maleta verde no se da a quien la pida',
    'Que la oficina cierra durante la noche',
    'Que la maleta verde no se puede tocar',
  ),
  s(
    '¿Desde cuándo está ahí la maleta?',
    `Estaba en el estante más alto, sola. Era pequeña, de cartón duro, con las esquinas gastadas y un cierre de latón sin llave.

Vera subió a la escalera para leer la etiqueta. «14 de marzo de 1987. Vía 4. Banco del fondo». Nada más. Ni un nombre, ni una descripción.

El resto de los objetos se guardaba dos años. Después se donaban o se tiraban. Aquella maleta llevaba treinta y nueve.

Le pasó un dedo por la tapa, esperando encontrar polvo. Salió limpio. Alguien la limpiaba a menudo.

Vera bajó, miró el reloj y luego el calendario de la pared. Acababan de dar las doce. Ya era 14 de marzo.`,
    '¿Qué coincidencia descubre Vera?',
    'Es el mismo día del año que marca la etiqueta',
    'La maleta tiene los mismos años que ella',
    'La maleta era de Ramón',
  ),
  s(
    '¿Quién llama a esas horas?',
    `La estación se fue vaciando. A la una salió el último tren. A las dos solo se oía la máquina de fregar de Samir, el limpiador, dando vueltas por el vestíbulo.

A las dos y diez sonó el teléfono.

Era un aparato viejo, de los de disco. Vera ni siquiera sabía que funcionara.

—Objetos perdidos, buenas noches.

Oyó una respiración. Después, una voz baja, casi tapada por algo, como si hablara a través de un pañuelo.

—¿Sigue ahí la maleta?

Vera miró el estante.

—Sí. ¿Es suya?

La respiración se detuvo un momento.

—Gracias —dijo la voz, y colgó.`,
    '¿Qué quería saber quien llamó?',
    'Si la maleta seguía en la oficina',
    'A qué hora cerraba la oficina',
    'Quién había sustituido a Ramón',
  ),
  s(
    '¿Se sorprenderá Ramón?',
    `Ramón pasó por la mañana a recoger una planta que se había dejado. Vera le contó la llamada mientras él envolvía la maceta en un periódico.

No levantó la vista.

—A las dos y diez —dijo.

—No le he dicho la hora.

—No hace falta. Cada 14 de marzo, desde hace treinta y nueve años. Pregunta si sigue ahí, da las gracias y cuelga.

—¿Y nunca le ha preguntado quién es?

—Una vez. Colgó sin dar las gracias, y pasé un año entero pensando que no volvería a llamar. —Ramón ató el periódico con un cordel—. Hay gente que no quiere recuperar las cosas, Vera. Solo quiere saber que no se han perdido del todo.`,
    '¿Por qué no volvió Ramón a preguntar quién era?',
    'Temía que dejara de llamar',
    'La voz le amenazó',
    'Ya sabía la respuesta',
  ),
  s(
    '¿Por qué no se puede entregar?',
    `—¿Y la tercera regla? —insistió Vera.

—Han venido dos personas a por ella. Las dos en el mismo año, en el ochenta y siete. Primero un señor mayor, con sombrero, muy enfadado. Dijo que era de su hija y que se la diera sin discutir.

—¿Y usted qué hizo?

—Preguntarle qué había dentro. «Ropa, qué va a haber», me contestó. —Ramón sonrió—. Un mes después vino un chico joven. Muy pálido, muy educado. Le pregunté lo mismo. Lo pensó mucho y dijo: «Ropa, supongo».

—A lo mejor era verdad.

—No. Esa maleta no lleva ropa. Cójala y lo verá.`,
    '¿Qué contestaron las dos personas que la pidieron?',
    'Que dentro había ropa',
    'Que no sabían lo que había',
    'Que la maleta estaba vacía',
  ),
  s(
    '¿Qué suena ahí dentro?',
    `Vera esperó a quedarse sola. Bajó la maleta con las dos manos y casi se le escapa hacia arriba: pesaba menos que un abrigo.

La inclinó un poco. Dentro, algo pequeño echó a rodar. Cruzó la maleta de lado a lado y chocó contra el cartón con un golpecito seco. Toc.

La inclinó hacia el otro lado. Toc.

Había también un roce, como de papel, y algo que ocupaba casi todo el espacio y no se movía.

El cierre era sencillo. Con una horquilla lo habría abierto en un minuto. Vera se quedó mirándolo un rato y volvió a dejar la maleta en su sitio.`,
    '¿Qué hace Vera con el cierre?',
    'Lo deja como está',
    'Lo abre con una horquilla',
    'Lo rompe sin querer',
  ),
  s(
    '¿Qué trae la directora en la mano?',
    `La directora de la estación se llamaba Julia Olmedo y caminaba como si siempre llegara tarde a otra reunión. El martes dejó un papel sobre el mostrador.

—Lo siento —dijo—. Sé que acaba de empezar.

La oficina cerraba en diez días. En su lugar pondrían taquillas automáticas. Lo que nadie reclamara antes del 27 se tiraría.

—¿Todo? —preguntó Vera.

—Todo.

Olmedo levantó los ojos hacia el estante más alto. Fue apenas un segundo. Después miró el reloj, se ajustó la chaqueta y se marchó.

Vera contó los estantes. Había cuatrocientos doce objetos, diez días y una sola persona para devolverlos.`,
    '¿Qué pasará con lo que nadie reclame?',
    'Se tirará a la basura',
    'Se guardará en las taquillas',
    'Se venderá en una subasta',
  ),
  s(
    '¿Se puede encontrar a alguien por un guante?',
    `Empezó por lo más pequeño: un guante de lana gris, de la mano derecha, recogido en enero.

Lo volvió del revés. En el dedo índice había un zurcido hecho con hilo azul, muy cuidadoso. Alguien lo había arreglado en vez de comprar otro par. Dentro, arrugado, encontró medio billete del autobús 12, sellado a las siete y cuarto de la mañana.

—Un guante no tiene nombre —dijo Samir, apoyado en la fregona.

—No, pero tiene costumbres.

Al día siguiente, a las siete, Vera estaba en la parada del 12 con el guante en la mano, mirando las manos de la gente.`,
    '¿Qué pista la lleva hasta la parada?',
    'Un trozo de billete de autobús',
    'Un nombre bordado en azul',
    'Una dirección escrita dentro',
  ),
  s(
    '¿Quién lleva una sola mano abrigada?',
    `A las siete y diez apareció un hombre mayor con una mano en el bolsillo y la otra cubierta por un guante gris. El dedo índice estaba zurcido con hilo azul.

Vera no dijo nada. Le enseñó el otro.

El hombre lo cogió despacio, se lo puso y movió los dedos.

—Lo arregló mi mujer —dijo—. El invierno pasado. Fue lo último que cosió.

—¿Por qué no vino a buscarlo?

—Pensé que por un guante no me harían caso.

El autobús llegó y se fue sin él. Se quedó en la parada un rato más, con las dos manos juntas, como si se las estuviera presentando.`,
    '¿Por qué no lo había reclamado?',
    'Creía que nadie le haría caso',
    'No sabía dónde lo había perdido',
    'Ya se había comprado otro par',
  ),
  s(
    '¿Qué ha perdido Vera?',
    `Esa noche volvió a leer la segunda regla. «Quien trabaja aquí también ha perdido algo».

Vera sabía muy bien qué. Un cuaderno de tapas negras. Su padre anotaba en él todo lo que le hacía gracia: conversaciones del mercado, carteles mal escritos, frases de ella cuando era pequeña. Se lo dio en el hospital.

Vera tenía diecinueve años. Dos semanas después lo olvidó en un tren.

Nunca lo reclamó. Durante quince años se había dicho que era inútil, que ya no estaría. La verdad era más fea: le daba vergüenza contar en voz alta lo que había perdido y cómo.

El teléfono sonó. Eran las dos y diez.`,
    '¿Por qué no reclamó el cuaderno?',
    'Le daba vergüenza contarlo',
    'Sabía que lo habían tirado',
    'Su padre le pidió que lo olvidara',
  ),
  s(
    '¿Qué hay en la maleta?',
    `—Objetos perdidos.

—¿Sigue ahí la maleta? —La misma voz, el mismo pañuelo.

No era 14 de marzo. En treinta y nueve años no había llamado dos veces.

Vera recordó la primera regla y apretó el auricular.

—Sigue aquí. Pero la oficina cierra el 27 y lo van a tirar todo. Si es suya, dígame qué hay dentro y se la guardo.

El silencio duró tanto que pensó que habían colgado.

—Un sitio —dijo la voz por fin.

—¿Cómo que un sitio?

—Un sitio que no existe.

Se oyó un clic. Vera apuntó las palabras en el libro de registro. Era la primera respuesta que no decía «ropa».`,
    '¿Qué responde la voz esta vez?',
    'Que dentro hay un sitio',
    'Que dentro hay ropa',
    'Que la maleta no es suya',
  ),
  s(
    '¿Desde dónde llaman?',
    `—Qué raro —dijo Samir al día siguiente, señalando el teléfono—. Creía que ese solo servía para hablar entre nosotros.

—¿Entre quiénes?

—Entre las oficinas de la estación. —Giró el aparato y le enseñó una fila de lucecitas en la parte de atrás—. Cuando llaman desde la calle se enciende la blanca. Las otras son de dentro.

Vera cerró los ojos. Volvió a verse con el auricular en la mano, a oscuras, y un puntito rojo reflejado en el cristal.

—Era roja —dijo—. La última de la fila.

Samir contó con el dedo.

—La diecisiete. —Frunció el ceño—. Pero la diecisiete lleva cerrada desde antes de que yo llegara.`,
    '¿Qué demuestra la luz roja?',
    'Que la llamada venía de la propia estación',
    'Que el teléfono estaba estropeado',
    'Que la llamada venía de otro país',
  ),
  s(
    '¿Quién usa una cabina cerrada?',
    `La diecisiete era la antigua cabina del jefe de andén, al fondo de la vía 4. Tenía los cristales pintados de blanco y un cartel de «Fuera de servicio» que se había quedado sin color.

La puerta estaba cerrada, pero no hizo falta forzarla. Samir tenía todas las llaves menos paciencia, y a la quinta acertó.

Había una silla, una mesa estrecha y un teléfono negro. En el suelo, una capa de polvo lisa como la nieve. Y sobre el polvo, un camino de huellas que iba de la puerta a la silla.

Vera tocó el asiento. Estaba limpio.

—Huellas pequeñas —dijo Samir—. Zapato de tacón bajo.`,
    '¿Qué prueba que alguien entra allí?',
    'Las huellas marcadas en el polvo',
    'La puerta que estaba abierta',
    'Una taza de café caliente',
  ),
  s(
    '¿Qué tren salía a las dos y diez?',
    `En la pared de la cabina quedaba un horario amarillento. Alguien había rodeado una línea con lápiz, tantas veces que el papel estaba casi roto.

«Nocturno a Lisboa. 2:10. Vía 4».

—Ese tren ya no existe —dijo Samir—. Lo quitaron en los noventa.

Debajo, en la madera, había rayitas grabadas con la punta de una llave. Estaban agrupadas de cinco en cinco, como las cuentas de un preso. Vera las contó en voz baja.

Treinta y nueve. Y al lado, una más, muy reciente, con la madera todavía clara.

—Hoy no llamará —calculó Vera—. Pero antes de que cierren, volverá. Y yo voy a estar aquí.`,
    '¿Qué significan las rayitas de la madera?',
    'Las veces que ha llamado',
    'Los días que faltan para el cierre',
    'Los trenes que salían cada noche',
  ),
  s(
    '¿De quién son los pasos?',
    `Esperó tres noches, sentada en el suelo, detrás de la mesa. La primera se durmió. La segunda solo pasó un gato.

La tercera, a las dos y cinco, oyó tacones. Venían despacio por el andén vacío. Se detuvieron ante la puerta. Una llave giró.

La persona que entró no encendió la luz. Se sentó, sacó un pañuelo del bolsillo y lo puso sobre el auricular con un gesto que había repetido muchas veces.

—No hace falta que marque —dijo Vera desde el suelo—. Estoy aquí.

El pañuelo cayó sobre la mesa. A la luz de los andenes, Vera reconoció la chaqueta antes que la cara.

Era la directora Olmedo.`,
    '¿Para qué servía el pañuelo?',
    'Para que no reconocieran su voz',
    'Para limpiar el teléfono',
    'Para no dejar huellas',
  ),
  s(
    '¿Qué pasó en 1987?',
    `Julia Olmedo no se enfadó. Se quitó los zapatos, como quien por fin llega a casa, y los dejó junto a la silla.

—Yo tenía veinte años —dijo— y un padre que ya había decidido con quién me casaba, dónde vivía y qué estudiaba. Nada, en concreto.

Miró el horario de la pared.

—Había un chico. Gabriel. Íbamos a coger el nocturno a Lisboa. Él compró los billetes, uno para cada uno, por si teníamos que entrar por separado. Yo solo llevé esa maleta.

—¿Y qué pasó?

—Que esperé en el banco del fondo hasta que vi las luces del tren alejarse. —Se encogió de hombros—. No vino.`,
    '¿Por qué quería marcharse Julia?',
    'Su padre decidía toda su vida por ella',
    'Le habían ofrecido un trabajo en Lisboa',
    'Quería estudiar lejos de Gabriel',
  ),
  s(
    '¿Por qué no recogió la maleta?',
    `—Me fui corriendo y la dejé en el banco —siguió Julia—. A la mañana siguiente ya estaba en su estante.

—Podía haberla pedido.

—¿Con qué cara? Tenía que decir qué había dentro. Y lo que había dentro era lo que iba a ser mi vida.

Vera pensó en un cuaderno negro y no dijo nada.

—Mi padre vino a buscarla. Menos mal que Ramón hacía preguntas. —Julia sonrió un poco—. Dos años después entré a trabajar aquí, en taquillas. Luego fui subiendo. La gente cree que me gustan los trenes.

—¿Y no le gustan?

—Me gusta saber que sigue ahí.`,
    '¿Por qué entró Julia a trabajar en la estación?',
    'Para estar cerca de la maleta',
    'Porque le gustaban los trenes',
    'Porque se lo pidió su padre',
  ),
  s(
    '¿Por qué quiere cerrar la oficina, entonces?',
    `—No lo entiendo —dijo Vera—. Lleva treinta y nueve años cuidando esa maleta y ahora va a tirarla.

Julia tardó en responder. En la vía, un vagón vacío crujió por el frío.

—En junio me jubilo. ¿Sabe qué pensé? Que volvería cada 14 de marzo, con setenta, con ochenta años, a preguntar por una maleta. —Recogió el pañuelo y lo dobló en cuatro—. No soy capaz de abrirla ni de olvidarla. Así que decidí que lo hiciera un camión.

—Podría abrirla yo.

—No. Y tampoco puedo pedírselo. —Se puso los zapatos—. Es la tercera regla, ¿no? A quien la pida, no.`,
    '¿Qué esperaba Julia del cierre?',
    'Que la obligara a olvidarse de la maleta',
    'Que le diera dinero para jubilarse',
    'Que Gabriel se enterara y volviera',
  ),
  s(
    '¿Qué más se perdió aquella noche?',
    `Vera volvió a la oficina con sueño y con una pregunta que no la dejaba tranquila. Había algo en la historia que no encajaba. Un chico compra dos billetes, los reparte y luego no aparece.

Sacó el libro de registro de 1987. Buscó marzo. Buscó el día 14.

«Número 41. Maleta verde, vía 4, 2:40 de la madrugada».

Iba a cerrar el libro. Pero su padre siempre decía que lo interesante suele estar en la línea de al lado, así que leyó la siguiente.

«Número 42. Abrigo gris de hombre. Vía 14. 2:45 de la madrugada».

Vera apoyó el dedo en el papel y dejó de tener sueño.`,
    '¿Qué encuentra Vera en la línea siguiente?',
    'Un abrigo de hombre recogido en otra vía',
    'La firma del padre de Julia',
    'Otra maleta verde, casi igual',
  ),
  s(
    '¿Dónde está el abrigo?',
    `—Un abrigo del ochenta y siete —repitió Ramón por teléfono—. Eso se donó hace siglos, mujer.

—Ya. Era por si acaso.

Hubo una pausa.

—Mire en el armario de la caldera —dijo él, más bajo—. Detrás de los paraguas.

Lo encontró dentro de una funda. Gris, largo, con los codos gastados. Ramón no había tirado aquel abrigo, y tampoco había sabido explicar por qué.

Vera metió la mano en el bolsillo izquierdo: nada. En el derecho, un pañuelo planchado. En el interior, junto al forro, tocó un cartón fino.

Era un billete sin usar. Nocturno a Lisboa, 14 de marzo de 1987, 2:10.`,
    '¿Qué había en el bolsillo interior?',
    'Un billete para el tren de Lisboa',
    'Una carta dirigida a Julia',
    'La llave de la maleta verde',
  ),
  s(
    '¿Cómo se puede esperar en dos sitios a la vez?',
    `Puso las dos cosas sobre el mostrador: la maleta a un lado, el billete al otro.

El mismo tren. La misma noche. Cinco minutos entre un hallazgo y otro.

—Él vino —le dijo a Samir—. Vino, y la esperó. Pero en la vía 14.

—¿Y ella en la 4? —Samir silbó—. Están una en cada punta. Con el edificio en medio, ni se ven.

—El horario decía vía 4.

—Pues uno de los dos se equivocó.

Vera miró el libro. Podía ser un simple error. O podía ser que alguien, aquella noche, le hubiera dicho a uno de los dos algo que el otro no oyó.`,
    '¿Por qué no se encontraron?',
    'Esperaban en vías distintas',
    'Llegaron a horas distintas',
    'Uno de los dos subió al tren',
  ),
  s(
    '¿Quién se equivocó de vía?',
    `En el sótano estaban los partes de servicio, atados por años. Samir sujetó la linterna. Vera fue pasando hojas que olían a humedad.

Marzo. Día 14. Turno de noche. La letra era mala y la tinta, peor.

«1:50. Avería en el cambio de agujas. El nocturno a Lisboa saldrá por la vía 14. Se avisa a los viajeros por megafonía».

—O sea, que él oyó el aviso —dijo Samir— y ella no.

Vera siguió leyendo. Debajo había una nota añadida a lápiz, con otra letra, como quien confiesa algo pequeño.

«El altavoz de la vía 4 lleva roto desde el martes».`,
    '¿Por qué no se enteró Julia del cambio?',
    'El altavoz de su andén estaba roto',
    'Llegó cuando el tren ya había salido',
    'Estaba hablando con el jefe de andén',
  ),
  s(
    '¿Se lo contará a Julia?',
    `Un altavoz. Treinta y nueve años por un altavoz.

Vera subió las escaleras de dos en dos, con el parte en la mano, y se paró delante del despacho de la directora. Dentro se oía un teclado.

Levantó el puño para llamar. Lo bajó.

Si se lo contaba ahora, le daba una pena nueva. Que él sí había ido. Que alguien había esperado su cara entre la gente y no la había visto llegar. ¿Y si Gabriel había muerto? ¿Y si no quería saber nada?

Primero había que encontrarlo.

Miró la fecha en el reloj del pasillo. Quedaban cuatro días.`,
    '¿Por qué decide Vera callarse de momento?',
    'No quiere darle más dolor sin encontrarlo antes',
    'No se fía de lo que dice el parte',
    'La directora le ha prohibido subir',
  ),
  s(
    '¿Qué sabe el abrigo de su dueño?',
    `«Un guante no tiene nombre, pero tiene costumbres». Un abrigo, con más razón.

Vera lo extendió sobre el mostrador y lo leyó como un texto. Los codos gastados: alguien que se apoyaba mucho. Una mancha oscura en el puño que no era tinta, porque olía todavía, muy al fondo, a barniz. Y en el pliegue del bajo, cuando pasó los dedos, un polvo amarillo y fino.

—Serrín —dijo Samir.

En el cuello, cosida al revés, había una etiqueta de tela: «Tintorería Rius. 218».

—Carpintero —dijo Vera—, o hijo de carpintero. Y cliente de los Rius.

Cogió su chaqueta. Eran las siete de la mañana y ya no pensaba dormir.`,
    '¿Qué oficio sugiere el abrigo?',
    'Carpintero, por el barniz y el serrín',
    'Pintor, por las manchas de tinta',
    'Sastre, por la etiqueta cosida',
  ),
  s(
    '¿Queda alguien en la tintorería?',
    `La tintorería Rius era ahora una tienda de móviles. El dependiente no había oído ese apellido en su vida.

—Pregunte en el bar —le aconsejó—. Ahí son todos viejos.

En el bar, una mujer con delantal cogió la etiqueta y la acercó a la ventana.

—El 200 y pico eran los de la calle del Pozo —dijo—. Mi madre planchaba allí. Cada familia tenía su número. —Cerró un ojo, haciendo memoria—. El 218... Los Ferrer. Los de las sillas.

—¿Tenían un hijo?

—Gabriel. Un chico muy guapo y muy triste. —Le devolvió la etiqueta—. Bueno, chico. Ahora hace juguetes de madera, dos calles más abajo.`,
    '¿Cómo reconoce la mujer a la familia?',
    'Por el número de la etiqueta',
    'Por el color del abrigo',
    'Por una foto que lleva Vera',
  ),
  s(
    '¿Será él?',
    `El taller olía a barniz. Un hombre de pelo blanco lijaba la rueda de un camión diminuto, con los codos apoyados en la mesa.

—Está cerrado —dijo sin mirar.

—Trabajo en objetos perdidos. En la Estación del Norte.

La lija se detuvo.

—Creo que tengo un abrigo suyo. Es gris.

El hombre dejó el camión con mucho cuidado, como si pudiera asustarse.

—¿Qué había en el bolsillo de dentro? —preguntó.

Vera casi sonrió. Era la primera vez que le hacían a ella la pregunta.

—Un billete a Lisboa —dijo—. Sin usar.

Gabriel Ferrer se sentó. Tardó un buen rato en volver a hablar.`,
    '¿Cómo comprueba Gabriel que ella dice la verdad?',
    'Le pregunta qué había en el bolsillo',
    'Le pide que le enseñe el abrigo',
    'Llama por teléfono a la estación',
  ),
  s(
    '¿Qué recuerda Gabriel de aquella noche?',
    `—Llegué pronto —contó—. Dijeron por el altavoz que el tren salía por la 14, y fui a la 14. Pensé que ella lo oiría también. Miré a todo el mundo. A las dos y diez cerraron las puertas y no subí.

—¿Y el abrigo?

—Hacía frío y yo tenía calor. Me lo quité y me fui sin él. —Se frotó las manos—. Creí que se había arrepentido. Tenía derecho.

Miró por la ventana.

—Un mes después supe que había aparecido una maleta verde. Fui a pedirla. El señor me preguntó qué había dentro, y yo no lo sabía. Dije que ropa.

Vera lo entendió de golpe. El chico pálido.`,
    '¿Quién era el chico pálido del que habló Ramón?',
    'El propio Gabriel',
    'Un hermano de Julia',
    'Un empleado de la tintorería',
  ),
  s(
    '¿Cómo se cuenta algo así?',
    `Vera había ensayado la frase por el camino. No le salió ninguna de las que había preparado.

—Ella también fue —dijo.

Gabriel no se movió.

—Estuvo en la vía 4 hasta que se fue el tren. El altavoz de ese andén estaba roto. —Puso el parte sobre la mesa, entre las virutas—. Creyó que no había ido usted.

Él leyó la hoja una vez. Luego se quitó las gafas, las limpió y la leyó otra vez, hasta la nota a lápiz.

Cogió de nuevo la rueda y se puso a lijar. Lijó muy despacio, durante mucho rato, una pieza que ya estaba perfectamente lisa.`,
    '¿Qué hace Gabriel después de leer el parte?',
    'Vuelve a lijar una pieza ya terminada',
    'Rompe la hoja y echa a Vera',
    'Sale corriendo hacia la estación',
  ),
  s(
    '¿Querrá verla?',
    `—Trabaja en la estación —dijo Vera—. La oficina cierra pasado mañana. Si usted quisiera...

—No.

Lo dijo sin dureza.

—Tengo sesenta años, señorita. Estuve casado, soy viudo, tengo una hija que me riñe por comer mal. A ese chico del abrigo no lo conozco. —Dejó la rueda—. ¿Qué iba a decirle yo? ¿Que perdimos media vida por una avería?

—Podría preguntarle qué hay en la maleta.

Por primera vez, Gabriel la miró de frente. Abrió la boca y la cerró.

—Dele el abrigo a alguien que tenga frío —dijo.

Vera dejó su tarjeta debajo del camión de madera y salió a la calle.`,
    '¿Qué motivo da Gabriel para no ir?',
    'Que ya no es aquel chico',
    'Que su hija no se lo permite',
    'Que sigue enfadado con Julia',
  ),
  s(
    '¿Qué queda en las estanterías?',
    `El último día, la oficina parecía otra. Vera, Samir y Ramón, que había vuelto «solo a mirar», habían devuelto ciento noventa y tres objetos. Una dentadura. Un trombón. Una urna que nadie quiso explicar.

Lo demás esperaba en cajas junto a la puerta. El camión llegaba a las seis.

En el estante más alto seguía la maleta.

A las dos menos cuarto entró Julia. Venía sin chaqueta, con una rebeca vieja.

—He pensado que alguien debería estar con ella —dijo.

Ramón le acercó una silla. Samir hizo café. Nadie habló de vías ni de altavoces. Vera tenía el parte doblado en el bolsillo y le pesaba como una piedra.`,
    '¿Por qué va Julia esa noche a la oficina?',
    'Para acompañar a la maleta hasta el final',
    'Para comprobar que las cajas están llenas',
    'Para despedir a Ramón y a Samir',
  ),
  s(
    '¿Quién puede llamar ahora?',
    `—Julia —empezó Vera—, tengo que contarle una cosa.

Sonó el teléfono.

Los cuatro miraron el reloj. Las dos y diez.

Vera miró a Julia. Julia miró el teléfono. Tenía las dos manos alrededor de la taza y se había puesto muy blanca.

—No soy yo —dijo, y habría tenido gracia en cualquier otro momento.

El aparato sonó otra vez. En la parte de atrás, reflejada en el cristal, parpadeaba una luz roja. La última de la fila.

—La diecisiete —murmuró Samir—. He dejado la cabina abierta esta tarde. Un señor me preguntó si se podía ver.

Vera descolgó y, sin decir nada, le tendió el auricular a Julia.`,
    '¿Por qué se sorprenden todos con la llamada?',
    'Quien llamaba siempre está con ellos',
    'El teléfono estaba desconectado',
    'El camión ha llegado antes de hora',
  ),
  s(
    '¿Qué se dice después de treinta y nueve años?',
    `Julia se lo acercó a la oreja como si quemara.

—Objetos perdidos —dijo en voz muy baja.

Los demás no oyeron la pregunta. Solo la vieron cerrar los ojos.

—Sigue aquí —contestó Julia.

Pasó un tren de mercancías. Las cajas temblaron junto a la puerta.

—No —dijo ella después—. Yo estaba en la 4. —Y al cabo de un momento—: ¿Qué altavoz?

Vera sacó el parte del bolsillo y lo puso sobre el mostrador. Julia lo leyó con el auricular en la mano. Llegó a la nota a lápiz y soltó una risa corta, que a mitad de camino dejó de ser una risa.

—Gabriel —dijo—. Ven, anda. Que se enfría el café.`,
    '¿De qué se entera Julia en ese momento?',
    'De que Gabriel la esperó en otra vía',
    'De que Gabriel se fue solo a Lisboa',
    'De que Vera había abierto la maleta',
  ),
  s(
    '¿Qué había en la maleta?',
    `Gabriel entró con el camión de madera en la mano. No sabía muy bien por qué lo había traído. Se miraron como se mira una casa en la que se vivió de niño, buscando qué ventanas seguían en su sitio.

—¿Qué hay dentro? —preguntó él.

Era la pregunta de la primera regla. Julia abrió el cierre.

Dentro había una maqueta de cartón: un café con su barra, su toldo pintado a rayas y un cartel que decía «Lisboa». Alrededor, recetas escritas a mano.

En una esquina, suelta, rodaba una mesita redonda de madera, no más grande que un botón.

—Esa la hice yo —dijo Gabriel.`,
    '¿Qué era «el sitio que no existe»?',
    'La maqueta de un café que querían abrir',
    'El plano de una casa en Lisboa',
    'La fotografía de una vieja estación',
  ),
  s(
    '¿Llegará el camión?',
    `A las seis en punto, el conductor del camión encontró a cinco personas desayunando entre cajas.

—¿Es aquí lo de tirar trastos? —preguntó.

Miraron a la directora. Julia tenía una mancha de café en la rebeca y el pelo revuelto. Pidió el papel del cierre, lo leyó como si lo hubiera escrito otra persona y le dio la vuelta para apoyar la taza.

—Ha habido un error —dijo—. Firmé yo, así que me toca corregirlo. La oficina se queda.

—¿Y las taquillas?

—Que las pongan en otro sitio. —Señaló la pared del fondo—. Ahí detrás hay una cantina cerrada desde el noventa y dos. ¿Usted sabe si se le puede poner un toldo?`,
    '¿Qué decide Julia sobre la oficina?',
    'Que no se cierre',
    'Que se convierta en un almacén',
    'Que la lleve otra persona',
  ),
  s(
    '¿Qué escondía Ramón en el cajón?',
    `Ramón esperó a que los demás salieran a ver la cantina.

—La segunda regla no la escribí por adorno —dijo.

Abrió el último cajón, el que siempre decía que estaba atascado, y sacó un cuaderno de tapas negras.

Vera dejó de respirar.

—Lo trajo un revisor hace quince años. Lo leí un poco, para buscar un nombre. Solo venía el de una niña que decía cosas graciosas. —Se lo tendió—. El día de la entrevista se presentó usted y contó que de pequeña llamaba «sala de despertar» a la sala de espera. Eso está en la página tres.

—¿Por qué no me lo dijo?

—Porque no me lo pidió.`,
    '¿Cómo supo Ramón que el cuaderno era suyo?',
    'Por una frase que ella contó en la entrevista',
    'Porque llevaba escrito su apellido',
    'Porque el revisor la reconoció',
  ),
  s(
    '¿Quién será el próximo?',
    `El café Lisboa abrió en junio, con mesas redondas de verdad. Julia se jubiló un viernes y el sábado ya estaba detrás de la barra, discutiendo con Gabriel por una receta.

Vera seguía en el turno de noche. Aquella madrugada abrió el cuaderno por la primera página. La letra de su padre decía: «Para cuando lo encuentres, que lo encontrarás».

Leyó hasta que se le enfrió el té. A las dos y diez sonó el teléfono. Se encendió la luz blanca, la de la calle.

—Perdone que llame tan tarde —dijo alguien—. Es que he perdido una cosa, y me da un poco de vergüenza.

Vera sonrió y cogió el lápiz.

—Cuénteme qué hay dentro.`,
    '¿Qué indica la luz blanca del final?',
    'Que llama alguien de fuera de la estación',
    'Que Julia vuelve a llamar desde la cabina',
    'Que el teléfono se ha estropeado',
  ),
];

export const laterProbes: Probe[] = [
  {
    title: 'La biblioteca sin multas',
    text: `La biblioteca de Vallehondo cobraba veinte céntimos por cada día de retraso. La idea era sencilla: si devolver tarde costaba dinero, la gente devolvería a tiempo. Durante años nadie la discutió.

Cuando Teresa se hizo cargo del mostrador, revisó los préstamos y encontró algo raro. Casi todos los libros llegaban con pocos días de retraso, y eso apenas molestaba. El problema eran ciento ochenta libros que llevaban más de un año fuera. Sus lectores no habían vuelto a pisar la biblioteca.

Teresa llamó a diez de ellos. Ocho le contaron lo mismo. Se habían retrasado un par de semanas, habían imaginado una multa enorme y les había dado apuro aparecer. Cuanto más tiempo pasaba, más difícil les resultaba. Una mujer guardaba un libro de cocina desde hacía seis años y todavía lo escondía cuando tenía visitas.

En otoño, Teresa propuso quitar las multas. El concejal temía que nadie devolviera nada. Acordaron probar seis meses y contar los libros al principio y al final.

La primera semana volvieron cuarenta y uno. Algunos aparecieron de noche, en una bolsa colgada de la puerta. Al terminar la prueba habían regresado ciento doce de los ciento ochenta. Los retrasos cortos aumentaron un poco: de cuatro días de media se pasó a seis.

El concejal preguntó si compensaba. Teresa le enseñó otra cifra. De las personas que habían devuelto un libro perdido, más de la mitad se había llevado uno nuevo.

Las multas no volvieron. En su lugar, la biblioteca envía un mensaje a los quince días. No menciona dinero ni plazos. Dice: «Seguimos aquí. Tráelo cuando puedas y te guardamos el siguiente». La mujer del libro de cocina lo devolvió en marzo. Dentro había dejado, escrita a mano con mucho cuidado, una receta de croquetas con varias correcciones y una disculpa.`,
    quiz: [
      [
        '¿Qué preocupaba a Teresa de verdad?',
        'Los libros que llevaban más de un año fuera',
        'Los retrasos de unos pocos días',
        'El poco dinero que daban las multas',
      ],
      [
        '¿Por qué no volvían muchos lectores?',
        'Les daba apuro y temían una gran multa',
        'Habían perdido los libros',
        'Se habían mudado de pueblo',
      ],
      [
        '¿Qué efecto negativo tuvo la prueba?',
        'Los retrasos cortos crecieron un poco',
        'Se perdieron más libros que antes',
        'Bajó el número de lectores',
      ],
      [
        '¿Con qué dato respondió Teresa al concejal?',
        'Más de la mitad se llevó un libro nuevo',
        'Volvieron todos los libros perdidos',
        'La biblioteca ahorró dinero en correos',
      ],
      [
        '¿Qué envía ahora la biblioteca?',
        'Un mensaje que no habla de dinero',
        'Un aviso con la multa pendiente',
        'Una carta con la fecha límite',
      ],
    ],
  },
  {
    title: 'El cruce de la escuela',
    text: `Delante de la escuela de Las Eras había un paso de peatones que nadie respetaba. Los padres pidieron un semáforo. El ayuntamiento contestó que costaba demasiado y puso una señal más grande. No cambió nada.

Darío, el profesor de matemáticas, propuso medir antes de volver a pedir. Durante dos semanas, sus alumnos se sentaron junto a la valla con un cronómetro y una libreta. Anotaron cuántos coches pasaban, cuántos frenaban y a qué hora.

Esperaban encontrar conductores con prisa a primera hora. Encontraron otra cosa. De ocho a nueve frenaban siete de cada diez coches. A la salida, a las dos, solo frenaban tres. El tráfico era parecido. Los niños también.

Una alumna, Noa, se fijó en las sombras. A mediodía, los árboles de la acera dejaban el paso completamente a oscuras, mientras el resto de la calle brillaba al sol. Quien venía de la luz no distinguía a nadie hasta estar encima.

Para comprobarlo, Darío pidió prestados unos chalecos claros. Durante cinco días, los niños los llevaron a la salida. Los coches que frenaban pasaron de tres a seis de cada diez. Nadie había tocado la señal ni la carretera.

Con esos datos volvieron al ayuntamiento. No pidieron un semáforo. Pidieron que podaran cuatro árboles y pintaran el borde de la acera de blanco. Costaba menos que la señal nueva.

El técnico aceptó, aunque hizo una advertencia. En invierno los árboles pierden las hojas y la sombra cambia, así que una sola medición no bastaba. Había que repetirla en enero.

Lo hicieron, y en enero frenaban ocho de cada diez, por la mañana y por la tarde. Darío colgó las dos gráficas en el pasillo. Debajo, Noa escribió la pregunta con la que empezó todo: «¿Y si no es que no quieran, sino que no nos ven?».`,
    quiz: [
      [
        '¿Qué sorprendió a los alumnos al medir?',
        'Se frenaba mucho menos a la salida',
        'Pasaban más coches por la mañana',
        'Nadie frenaba a primera hora',
      ],
      [
        '¿Cuál era la causa principal?',
        'La sombra ocultaba el paso a mediodía',
        'La señal era demasiado pequeña',
        'Los conductores llegaban tarde al trabajo',
      ],
      [
        '¿Para qué sirvieron los chalecos?',
        'Para comprobar si el problema era la visibilidad',
        'Para sustituir a la señal nueva',
        'Para que los niños cruzaran en grupo',
      ],
      [
        '¿Qué pidieron al final al ayuntamiento?',
        'Podar árboles y pintar el borde de la acera',
        'Un semáforo con temporizador',
        'Más vigilancia a la salida',
      ],
      [
        '¿Por qué quiso el técnico medir otra vez en enero?',
        'La sombra de los árboles cambia en invierno',
        'En enero hay menos alumnos',
        'Las primeras gráficas tenían errores',
      ],
    ],
  },
];
