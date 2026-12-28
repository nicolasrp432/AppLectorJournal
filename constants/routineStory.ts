// "La llave del 4B", the serial behind the daily routine. A session reads one or
// more scenes in a row, so every scene has to work as a first and as a last one:
// `ask` closes the previous session and opens the next, and its scene answers it.
import { laterProbes, lostProperty } from './routineStory2';

export type Quiz = readonly [prompt: string, right: string, wrong: string, wrong: string];
export type Scene = { ask: string; text: string; quiz: Quiz };

const firstStory: readonly Scene[] = [
  {
    ask: '¿Qué no encaja en ese edificio?',
    text: `Marta llevaba tres días en el piso cuando encontró la llave. Estaba pegada con cinta adhesiva debajo del cajón de los cubiertos, y de la cinta colgaba una etiqueta escrita a mano: «4B. No antes del domingo».

Su piso era el 3B. El edificio, según los buzones de la entrada, solo tenía tres plantas.

Pensó en llamar a la casera, pero eran las once de la noche. Además, la casera había sido muy clara al darle el contrato: el piso llevaba dos años vacío y nadie había dejado nada dentro.`,
    quiz: [
      '¿Por qué era raro que la etiqueta dijera «4B»?',
      'El edificio solo tenía tres plantas',
      'Su piso era el 4A',
      'La casera vivía en el 4B',
    ],
  },
  {
    ask: '¿Adónde lleva la llave?',
    text: `Marta miró el móvil. Era sábado.

Subió de todos modos. La escalera terminaba en el tercero, delante de su propia puerta, pero en el techo del rellano había una trampilla pintada del mismo blanco que la pared.

Cogió una silla de la cocina. La pintura de los bordes estaba agrietada, como si alguien la hubiera abierto hacía poco. Y la llave, después de dos años bajo un cajón, no tenía ni una mota de polvo.

La metió en la cerradura. Giró sin hacer ruido.

Entonces, al otro lado, alguien dijo su nombre.`,
    quiz: [
      '¿Qué hacía pensar que alguien había estado allí hacía poco?',
      'La llave no tenía polvo',
      'Había luz en la escalera',
      'La silla estaba en el rellano',
    ],
  },
  {
    ask: '¿Quién sabe cómo se llama Marta?',
    text: `—Marta —repitió la voz—. Todavía es sábado.

Era un hombre mayor. No sonaba enfadado. Sonaba como quien abre la puerta a una visita que se ha adelantado.

Ella se quedó inmóvil encima de la silla, con la mano en la trampilla.

—¿Quién es usted?

—Tomás. Vivo aquí. —Hubo un silencio corto—. Vuelva mañana, por favor. No he recogido.

La trampilla bajó con suavidad y alguien echó un pestillo por dentro.

Marta volvió a su cocina, cerró con dos vueltas y apoyó la silla contra la puerta. Tardó un rato en darse cuenta de lo más extraño: aquel hombre le había pedido disculpas por el desorden.`,
    quiz: [
      '¿Qué le pidió Tomás a Marta?',
      'Que volviera al día siguiente',
      'Que llamara a la casera',
      'Que le devolviera la llave',
    ],
  },
  {
    ask: '¿Cuánto tardará Marta en volver a subir?',
    text: `No llamó a la policía. Lo pensó tres veces, con el teléfono en la mano, y las tres veces imaginó la conversación. Un señor muy educado vive en un piso que no existe. Me ha pedido que vuelva mañana.

A las doce menos cinco seguía despierta. A las doce en punto miró la etiqueta otra vez. «No antes del domingo».

A las doce y un minuto ya era domingo.

Cogió la sartén más pesada que tenía, por si acaso, y subió a la silla. Esta vez no hizo falta usar la llave. La trampilla estaba abierta y de arriba bajaba una luz amarilla.`,
    quiz: [
      '¿Por qué subió Marta a las doce y un minuto?',
      'Porque ya era domingo',
      'Porque oyó un golpe',
      'Porque Tomás la llamó otra vez',
    ],
  },
  {
    ask: '¿Qué hay al otro lado de la trampilla?',
    text: `Esperaba un trastero. Encontró una casa.

El techo era bajo, pero había una cama hecha, una estantería y una cocina del tamaño de un armario. Olía a café y a tinta. Al fondo, bajo una lona, asomaban las patas de hierro de una máquina enorme.

Tomás tendría cerca de ochenta años. Llevaba corbata. Había puesto la mesa para dos.

—Pensé que aguantaría hasta el desayuno —dijo, mirando la sartén—. Ella dijo que no. Dijo que subiría a las doce y un minuto.

—¿Quién es ella?

Tomás sirvió el café sin derramar una gota.

—Siéntese, Marta. Es largo de contar.`,
    quiz: [
      '¿Qué había dicho «ella» sobre Marta?',
      'Que subiría nada más pasar las doce',
      'Que nunca encontraría la llave',
      'Que llegaría a la hora del desayuno',
    ],
  },
  {
    ask: '¿Cómo sabía Tomás su nombre?',
    text: `Tomás abrió un cajón y sacó un sobre. Dentro había una sola hoja, escrita con la misma letra que la etiqueta.

«Marta llegará al 3B un jueves. Déjale la llave donde ella guarde los cubiertos. No le abras antes del domingo: el sábado tendrá miedo y el domingo tendrá curiosidad».

Marta la leyó dos veces. Ella había entrado en el piso un jueves. Luego miró la fecha, arriba, a la derecha.

La carta era de agosto. Estaban en noviembre, y Marta había visto el anuncio del piso hacía solo tres semanas.

Alguien sabía que viviría allí antes de que lo supiera ella.`,
    quiz: [
      '¿Qué tenía de extraño la fecha de la carta?',
      'Era anterior al anuncio del piso',
      'Era del día siguiente',
      'Era de hacía veinte años',
    ],
  },
  {
    ask: '¿Quién escribió la carta?',
    text: `Abajo solo había una inicial: una I alta, con un rabito al final.

—¿Quién es I.?

—Prometí no decírselo todavía. —Tomás parecía avergonzado—. Prometí darle esto primero.

Puso sobre la mesa un paquete de cuatro hojas atadas con hilo. El papel era grueso y las letras se notaban con el dedo, como si estuvieran hundidas.

—Cuando las haya leído, vuelva y cuénteme qué ha entendido. Entonces podré darle las siguientes.

—¿Y si no las leo?

—Entonces nos tomamos el café, que está bueno —dijo Tomás—, y usted se queda sin saber por qué el alquiler le sale tan barato.`,
    quiz: [
      '¿Qué tenía que hacer Marta para recibir más hojas?',
      'Leer las primeras y contar lo que entendió',
      'Pagar una parte del alquiler',
      'Adivinar el nombre completo de I.',
    ],
  },
  {
    ask: '¿Por qué a Marta le cuesta aceptar cuatro hojas?',
    text: `Marta no tocó el paquete.

—No leo —dijo—. O sea, sé leer. Leo correos. Pero hace seis años que no termino un libro. Empiezo, miro el móvil y cuando vuelvo ya no sé quién es quién.

Le sorprendió haberlo dicho en voz alta. Ni sus amigos lo sabían. Seguía comprando novelas y las ponía en la estantería con el marcapáginas en la página veinte.

Tomás no pareció escandalizado.

—Esto no es un libro —dijo—. Son cuatro hojas. Si se pierde, vuelva al párrafo anterior. Yo lo hago siempre, y me he ganado la vida leyendo.`,
    quiz: [
      '¿Qué confesó Marta?',
      'Que llevaba seis años sin terminar un libro',
      'Que nunca había comprado una novela',
      'Que ya había leído aquellas hojas',
    ],
  },
  {
    ask: '¿Qué reconocerá Marta en las hojas?',
    text: `Las leyó en la cama, con el móvil en la cocina.

Contaban la historia de una niña que visitaba una casa con una escalera interminable. La niña contaba los peldaños en voz alta y siempre le salían sesenta y uno. Llevaba un impermeable azul con cinco botones: cuatro azules y uno rojo.

Marta dejó de leer.

Se levantó, encendió la luz y buscó la caja de fotos que aún no había desempaquetado. Allí estaba: ella, con seis años, muy seria bajo la lluvia. El impermeable era azul.

El tercer botón, contando desde arriba, era rojo.`,
    quiz: [
      '¿Qué detalle unía a la niña del texto con Marta?',
      'Un botón rojo en un impermeable azul',
      'Una caja de fotos mojada',
      'Una llave colgada del cuello',
    ],
  },
  {
    ask: '¿Quién cosió el botón rojo?',
    text: `Recordaba el botón, pero no la tienda ni a su madre cosiéndolo. Recordaba unas manos con anillos y una voz que decía: «Así, si te pierdes, sabré cuál eres tú».

La tía Inés.

Era hermana de su abuela y le leía por las noches. Siempre cerraba el libro en el peor momento, justo cuando alguien iba a abrir una puerta. «Mañana», decía, y apagaba la luz.

Un verano dejó de venir. Marta tenía nueve años. Preguntó un par de veces y en casa cambiaron de tema. Después dejó de preguntar.

La I de la carta tenía un rabito al final. Inés.`,
    quiz: [
      '¿Qué hacía la tía Inés cuando le leía?',
      'Paraba en el momento de más intriga',
      'Le contaba el final antes de empezar',
      'Le pedía que leyera ella',
    ],
  },
  {
    ask: '¿Qué dirá la casera sobre el cuarto piso?',
    text: `El lunes se cruzó con la casera en el portal. Elvira barría un suelo que ya estaba limpio.

—Una pregunta tonta —dijo Marta—. ¿Hay algo encima de mi piso?

—El tejado.

—¿Y un cuarto?

Elvira dejó de barrer.

—Este edificio tiene tres plantas. Lo pone en los buzones.

Lo dijo con calma, pero las llaves que llevaba en la mano empezaron a tintinear. Se las guardó en el bolsillo.

—Si oye ruidos, son palomas —añadió—. No suba a mirar, que el techo está mal.

Marta no había hablado de ruidos.`,
    quiz: [
      '¿Qué delató a Elvira?',
      'Habló de ruidos que Marta no había mencionado',
      'Dijo que había cuatro plantas',
      'Le enseñó la llave de la trampilla',
    ],
  },
  {
    ask: '¿Quién sube por la escalera de noche?',
    text: `Esa noche Marta apagó las luces y se sentó en el suelo, detrás de la puerta. Se sentía ridícula. A las once y media oyó pasos.

Alguien subía despacio, parándose en cada rellano. Marta acercó el ojo a la mirilla.

Era Elvira. Llevaba una bolsa de tela y una escalera plegable de aluminio. La abrió sin hacer ruido, con la soltura de quien lo ha hecho muchas veces, y dio tres golpes en la trampilla.

La trampilla se abrió. Unas manos cogieron la bolsa.

—Se le va a enfriar —susurró la casera.

Para ser palomas, comían caliente.`,
    quiz: [
      '¿Qué descubrió Marta por la mirilla?',
      'Que Elvira le llevaba comida a Tomás',
      'Que Tomás salía a la calle',
      'Que Elvira cambiaba la cerradura',
    ],
  },
  {
    ask: '¿Qué más había en la bolsa?',
    text: `—Sopa, pan, las pastillas de la tensión —enumeró Tomás al día siguiente—. Y el sobre. Lo trae a principios de mes.

—¿Qué sobre?

Él señaló una lata de galletas. Dentro había decenas de sobres vacíos, ordenados por meses.

—Con el dinero del mes. Inés me lo manda desde que se fue. Yo pago con eso a Elvira, y Elvira hace como que no sabe de dónde sale.

—Entonces, ¿Inés está viva?

Tomás abrió la boca y la volvió a cerrar. Miró la ventana, que era del tamaño de un libro.

—Lea lo siguiente —dijo—. Se lo pido por favor.`,
    quiz: [
      '¿Qué recibía Tomás cada mes?',
      'Un sobre con dinero',
      'Una carta de Marta',
      'Una hoja de la novela',
    ],
  },
  {
    ask: '¿Qué tienen de raro los sobres?',
    text: `Antes de irse, Marta pidió ver un sobre. Llevaba una inicial en la esquina: una I.

Sacó del bolsillo la etiqueta de la llave y la puso al lado.

La I de la etiqueta era alta y terminaba en un rabito. La del sobre era recta y apretada, como un clavo. Miró otro sobre, y otro más. En los más antiguos la I tenía rabito. En los últimos, no.

—Tomás, ¿desde cuándo guarda estos?

—Desde que ella se marchó. Dos años.

Marta los colocó en fila sobre la mesa. El cambio estaba en febrero.

Alguien llevaba meses haciéndose pasar por Inés.`,
    quiz: [
      '¿Qué demostraban los sobres?',
      'Que los últimos los escribía otra persona',
      'Que faltaba dinero cada mes',
      'Que Tomás los había escrito todos',
    ],
  },
  {
    ask: '¿Por qué alguien pagaría en nombre de otra persona?',
    text: `Tomás se puso las gafas y miró los sobres mucho rato. Primero uno. Después el siguiente. Pasó el pulgar por la última I como si quisiera borrarla.

—He sido corrector cuarenta años —dijo al fin—. Encontraba una coma mal puesta en mil páginas. Y esto no lo he visto.

—Quizá no quería verlo.

Él no contestó.

Marta pensó en las posibilidades. Alguien quería que Tomás siguiera arriba. O alguien quería que siguiera creyendo que Inés estaba bien. Las dos cosas podían ser cariño. También podían ser lo contrario.

—¿Quién le entrega el sobre? —preguntó.

Los dos sabían la respuesta. Lo traía Elvira.`,
    quiz: [
      '¿En qué había trabajado Tomás?',
      'Era corrector de textos',
      'Era cartero',
      'Era administrador de fincas',
    ],
  },
  {
    ask: '¿Qué cuenta el segundo paquete de hojas?',
    text: `—Cuénteme lo que entendió del primero —pidió Tomás, con el segundo paquete en la mano.

—Que la niña soy yo. Que la escalera es larga. Que la tía Inés se acordaba del botón.

—Muy bien. ¿Y lo que no entendió?

Marta dudó.

—Por qué cuenta los peldaños.

Tomás sonrió por primera vez y le dio las hojas.

En ellas, la niña ya era mayor y vivía de alquiler en una casa donde todos mentían un poco: el portero, la lluvia, los buzones. «Sobre todo los buzones», decía el texto. «Eran más hondos por fuera que por dentro».`,
    quiz: [
      '¿Qué decía el texto sobre los buzones?',
      'Que eran más hondos por fuera que por dentro',
      'Que tenían un número equivocado',
      'Que nadie los abría nunca',
    ],
  },
  {
    ask: '¿Qué esconde el buzón?',
    text: `Bajó en zapatillas. El buzón del 3B era de madera, como los demás. Lo abrió, sacó la publicidad y metió la mano. Le cabía hasta la muñeca.

Después apoyó el brazo por fuera. Le llegaba casi hasta el codo.

Golpeó el fondo con los nudillos. Sonó a hueco. Tardó diez minutos en encontrar el truco: no había que tirar ni empujar, sino levantar.

Detrás de la tabla había una tarjeta de visita con las esquinas dobladas.

«Residencia Los Olmos. Habitación 12».

Le dio la vuelta. Con la letra del rabito, alguien había escrito: «Sin prisa, pero no tardes».`,
    quiz: [
      '¿Qué encontró Marta en el doble fondo?',
      'La tarjeta de una residencia',
      'Otra llave',
      'Una foto del impermeable',
    ],
  },
  {
    ask: '¿Quién contestará en la habitación 12?',
    text: `Llamó a primera hora, desde el trabajo, encerrada en la sala de las fotocopias.

—Quería hablar con Inés Vidal. Habitación 12.

Oyó un teclado. Luego dejó de oírlo.

—¿Es usted familiar?

—Su sobrina nieta.

La mujer del teléfono bajó la voz, y Marta supo lo que venía antes de que lo dijera.

—Lo siento mucho. Inés falleció el nueve de septiembre. Avisamos al número que teníamos.

—¿Qué número?

La mujer se lo leyó despacio. Marta lo apuntó en la mano, aunque no hacía falta. Era el de su madre.`,
    quiz: [
      '¿A quién había avisado la residencia?',
      'A la madre de Marta',
      'A Tomás',
      'A la casera',
    ],
  },
  {
    ask: '¿Qué recuerda Marta de la última vez que vio a Inés?',
    text: `No lloró hasta el autobús, y fue por una tontería: una niña llevaba un impermeable.

Se acordó de la última noche. Tenía nueve años y la tía Inés le leía la historia de una mujer que encuentra una puerta donde no debería haber ninguna. La mujer ponía la mano en el pomo.

—Mañana —dijo Inés, y cerró el libro.

Pero esa vez no apagó la luz enseguida. Se quedó sentada en el borde de la cama y le abrochó el pijama, aunque ya estaba abrochado.

A la mañana siguiente su habitación estaba vacía. Marta nunca supo qué había detrás de la puerta.`,
    quiz: [
      '¿Qué fue distinto aquella última noche?',
      'Inés tardó en apagar la luz',
      'Inés terminó la historia',
      'Marta se durmió antes de tiempo',
    ],
  },
  {
    ask: '¿Sabía su madre lo que había pasado?',
    text: `Su madre descolgó al segundo tono.

—¿Sabías que la tía Inés había muerto?

Se oyó una televisión. Luego, nada. La había apagado.

—¿Quién te ha dado ese nombre?

—Mamá. No es una contraseña. Es una persona.

—Era —dijo su madre, y se le quebró la voz en esa única palabra—. Me llamaron en septiembre. Iba a decírtelo. Todos los domingos iba a decírtelo.

Estaban en noviembre. Marta hizo la cuenta sin querer: ocho o nueve domingos.

—Pues dímelo ahora —respondió—. Tengo toda la tarde.`,
    quiz: [
      '¿Cómo reaccionó su madre?',
      'Reconoció que lo sabía y no se lo había dicho',
      'Negó conocer a Inés',
      'Colgó sin contestar',
    ],
  },
  {
    ask: '¿Por qué dejó de venir la tía Inés?',
    text: `Fue por dinero, claro. Casi siempre es por dinero, aunque luego se cuente de otra manera.

El abuelo enfermó y hacía falta pagar cuidados. Inés tenía un piso y un desván en el centro. La familia le pidió que los vendiera. Ella dijo que no, y no quiso explicar por qué.

—Le dije cosas horribles —contó su madre—. Que prefería unas paredes a su cuñado. Ella se fue esa noche. Después escribió. Muchas cartas.

—¿Qué decían?

Su madre tardó en contestar.

—No lo sé. Se las devolví todas sin abrir.`,
    quiz: [
      '¿Por qué discutieron Inés y la familia?',
      'Se negó a vender y no dijo el motivo',
      'Vendió el piso sin avisar',
      'Se quedó con el dinero del abuelo',
    ],
  },
  {
    ask: '¿Por qué no quiso vender el desván?',
    text: `Marta colgó y miró al techo.

Una casa pequeña en un desván. Una cama hecha, una estantería, un hombre con corbata que ponía la mesa para dos.

Si Inés hubiera vendido, habría tenido que explicar quién vivía allí. Y si lo explicaba, Tomás se quedaba en la calle. Por eso se calló. Dejó que la llamaran egoísta durante más de veinte años y no se defendió ni una vez.

Marta pensó en todas las veces que ella misma había dejado un mensaje sin contestar por no dar explicaciones.

No era lo mismo. Pero ahora entendía cuánto pesaba el silencio.`,
    quiz: ['¿A quién protegía Inés con su silencio?', 'A Tomás', 'A Elvira', 'A la madre de Marta'],
  },
  {
    ask: '¿Quién visitaba a Inés en la residencia?',
    text: `El sábado cogió el tren hasta Los Olmos. Una enfermera llamada Nuria la llevó a un banco del jardín.

—Hablaba mucho de usted. Decía que era la única de la familia que preguntaba el final.

—¿Venía alguien a verla?

—Un señor. Todos los domingos, a las once. Muy elegante. Le leía en voz alta y ella lo interrumpía para corregirlo. —Nuria sonrió—. Tenía siempre los dedos manchados de tinta.

Marta se miró las manos.

Tomás le había hablado de Inés como si llevara dos años sin verla. Y había estado allí cada domingo.`,
    quiz: [
      '¿Qué descubrió Marta en la residencia?',
      'Que Tomás visitaba a Inés cada domingo',
      'Que Inés nunca hablaba de ella',
      'Que Elvira había trabajado allí',
    ],
  },
  {
    ask: '¿Por qué mintió Tomás?',
    text: `—Usted sabía que había muerto —dijo Marta desde la trampilla, sin saludar.

Tomás estaba planchando una camisa. Desenchufó la plancha antes de contestar.

—Estaba con ella —dijo—. Le leía. Me corrigió un acento y después ya no me corrigió más.

Marta terminó de subir y se sentó en el suelo.

—¿Y los sobres? Si sabía que había muerto, sabía que no eran suyos.

—Quería que lo fueran. —Dobló la camisa con mucho cuidado—. Mientras llegaba un sobre, todavía me escribía alguien. Usted ya se había dado cuenta. Yo tardé un poco más en querer darme cuenta.`,
    quiz: [
      '¿Por qué fingía Tomás creer en los sobres?',
      'Le hacían sentir que Inés seguía escribiéndole',
      'Tenía miedo de que Marta se los quitara',
      'Quería cobrar más dinero',
    ],
  },
  {
    ask: '¿Qué le pidió Inés antes de morir?',
    text: `—Se marchó de aquí porque ya no podía con la escalera —contó Tomás—. Yo tampoco puedo mucho, pero bajar una vez por semana aún me sale.

Debajo de la lona estaba la imprenta. Inés escribía, él componía las páginas letra a letra. Así llevaban cuarenta años: una historia que no habían enseñado a nadie.

—En agosto me dictó la carta de la llave. Y me hizo prometer tres cosas. Que no le contaría a usted quién era ella hasta que lo descubriera sola. Que le daría las hojas en orden.

—Ha dicho tres.

—Que no corregiría las erratas —dijo Tomás, como si aún le doliera.`,
    quiz: [
      '¿Qué promesa le costaba más a Tomás?',
      'Dejar las erratas sin corregir',
      'Vender la imprenta',
      'No volver a la residencia',
    ],
  },
  {
    ask: '¿Quién está midiendo el rellano?',
    text: `El lunes, al volver del trabajo, Marta encontró a un hombre delante de su puerta. Apuntaba a las paredes con un medidor láser y dictaba números al teléfono.

—Bruno Salas —se presentó, sin dejar de medir—. Soy el sobrino de Elvira. Le llevo los papeles del edificio.

—¿Pasa algo?

—Al contrario. Lo vendemos. Un hotel pequeño, con encanto. —Le dio una tarjeta—. A usted le buscaremos otra cosa. Su contrato permite rescindir con un mes de aviso. Página seis.

Marta no había leído la página seis.

—Firmamos este viernes —dijo Bruno—. Las buenas noticias, cuanto antes.`,
    quiz: [
      '¿Qué quería hacer Bruno?',
      'Vender el edificio el viernes',
      'Subirle el alquiler a Marta',
      'Arreglar la escalera',
    ],
  },
  {
    ask: '¿Verá Bruno la trampilla?',
    text: `El punto rojo del láser subió por la pared, llegó al techo y se detuvo.

—¿Y eso?

La pintura blanca disimulaba la trampilla, pero no del todo. Marta notó que el corazón le iba muy deprisa.

—El hueco del aislante —dijo—. Está lleno de palomas muertas. Vinieron a mirarlo la semana pasada. Yo no abriría.

Bruno retiró el láser como si quemara.

—En los planos no aparece nada ahí arriba.

—Será que no hay nada.

Él apuntó algo y bajó las escaleras. Marta esperó hasta oír el portal.

Acababa de usar la mentira de Elvira. Le había salido mejor que a ella.`,
    quiz: [
      '¿Cómo evitó Marta que Bruno abriera?',
      'Le dijo que estaba lleno de palomas muertas',
      'Le escondió el medidor',
      'Le pidió una orden por escrito',
    ],
  },
  {
    ask: '¿Qué puede salvar el 4B?',
    text: `—Si compran el edificio, lo primero que harán será abrir el techo —dijo Marta.

Tomás asintió. No parecía asustado, solo cansado.

—El 3B y el desván eran de Inés. El resto, de Elvira. Pero si nadie enseña un papel, el 3B se queda sin dueña y el 4B no ha existido nunca.

—¿Hay un papel?

—Hizo testamento a mano. Me dijo que lo había guardado en el edificio. Le pregunté dónde. —Tomás se quitó las gafas—. Me contestó: «Donde Marta sepa leerlo».

Quedaban cuatro días.`,
    quiz: [
      '¿Qué necesitaban encontrar?',
      'El testamento de Inés',
      'El contrato de Marta',
      'Los planos del hotel',
    ],
  },
  {
    ask: '¿De qué lado está Elvira?',
    text: `Marta la esperó sentada en la escalera, a las once y media. Elvira llegó con la bolsa y la escalera plegable. Al verla, no intentó esconder nada.

—Las palomas ya han cenado —dijo Marta—. Les he subido tortilla.

Elvira se sentó a su lado. Olía a jabón y a caldo.

—¿Desde cuándo lo sabe?

—Desde el lunes de la primera semana. Lo que no sé es quién paga los sobres.

La casera abrió el monedero y sacó un bolígrafo y un sobre en blanco. Delante de Marta, en la esquina, dibujó una I recta y apretada, como un clavo.`,
    quiz: ['¿Quién escribía los últimos sobres?', 'Elvira', 'Bruno', 'Nuria, la enfermera'],
  },
  {
    ask: '¿Por qué pagaba Elvira los sobres?',
    text: `—En febrero se le acabó el dinero a Inés —explicó Elvira—. La residencia era cara. Me llamó llorando, y no lloraba nunca. Le dije que no se preocupara, que yo me apañaba.

—Pero usted le cobraba el alquiler a Tomás.

—Claro. Si no, habría sospechado.

Marta tardó un segundo en entenderlo. Elvira metía su propio dinero en un sobre, se lo subía a Tomás y a los dos días Tomás se lo devolvía como alquiler.

—El mismo billete lleva diez meses subiendo y bajando la escalera —dijo Elvira—. Le he cogido cariño.`,
    quiz: [
      '¿Qué pasaba con el dinero de los sobres?',
      'Volvía a Elvira como alquiler',
      'Lo guardaba Bruno',
      'Lo cobraba la residencia',
    ],
  },
  {
    ask: '¿Sabe Elvira lo que va a firmar su sobrino?',
    text: `—Su sobrino vende el edificio este viernes —dijo Marta.

Elvira se rio. Después vio que Marta no se reía.

—Bruno me lleva los recibos. Firmé un papel para que pudiera ir al banco por mí, cuando lo de la cadera.

—¿Lo leyó?

—Me dijo que era lo normal.

Marta pensó en su página seis. Buscó en el móvil las palabras exactas y se las explicó como pudo. Aquel papel, un poder general, dejaba a Bruno hacer mucho más que ir al banco.

Elvira se quedó mirando la bolsa de la cena.

—Entonces —dijo despacio— vamos a necesitar a Tomás. Lee mejor que nosotras.`,
    quiz: [
      '¿Qué había firmado Elvira?',
      'Un poder que no había leído bien',
      'La venta de su casa',
      'El testamento de Inés',
    ],
  },
  {
    ask: '¿Dónde está la pista de Inés?',
    text: `Se reunieron en el desván los tres. Elvira subió por la trampilla protestando y se sentó en la única silla buena.

Tomás sacó el tercer paquete.

—Es el último que imprimimos. Lo he leído cien veces y aquí no hay ningún escondite.

Marta lo leyó en voz alta. La mujer del cuento, ya mayor, dejaba migas para que alguien volviera a casa. No eran migas de pan. «Las aves se comen el pan», decía. «Los errores, en cambio, se quedan».

Marta levantó la vista.

—Tomás, ¿cuántas erratas le prohibió corregir?

Él ni siquiera tuvo que mirar.

—Cinco.`,
    quiz: [
      '¿Qué comprendió Marta al leer?',
      'Que las erratas eran la pista',
      'Que faltaba un paquete',
      'Que el pan escondía la llave',
    ],
  },
  {
    ask: '¿Qué palabra forman las erratas?',
    text: `Extendieron las hojas por el suelo. Tomás las fue señalando con un lápiz, y a cada una se le escapaba un suspiro.

En el primer paquete ponía «escarera», con una erre donde iba una ele. Después, «peldeños», con una e donde iba una a. En el segundo, «buzoles»: una ele. Más abajo, «pasilloo», con dos oes. En el tercero, la palabra «viajje» llevaba dos jotas.

Marta apuntó las letras en orden en la palma de la mano.

R. E. L. O. J.

Los tres miraron alrededor. En el desván no había ninguno.

—Es que ella se llevaba mal con el tiempo —dijo Tomás.`,
    quiz: ['¿Qué palabra escondían las erratas?', 'Reloj', 'Regla', 'Rejas'],
  },
  {
    ask: '¿Dónde está el reloj?',
    text: `—En el portal había uno —dijo Elvira—, pero lo vendí en los noventa.

Marta cerró los ojos y recorrió su piso de memoria. La entrada. El pasillo. La cocina, con sus azulejos verdes y su cajón de los cubiertos. Encima de la puerta, un reloj redondo que venía con la casa.

No funcionaba. El primer día pensó en cambiarle la pila y luego se le olvidó. Llevaba semanas cenando debajo.

Bajaron en fila: Marta, Tomás agarrado a la barandilla y Elvira con una linterna, aunque había luz.

El reloj seguía en su sitio. Marcaba las cuatro y diez.`,
    quiz: [
      '¿Qué hora marcaba el reloj?',
      'Las cuatro y diez',
      'Las doce y un minuto',
      'Las once y media',
    ],
  },
  {
    ask: '¿Qué hay detrás del reloj?',
    text: `Marta subió a la silla, la misma de la primera noche, y descolgó el reloj. Pesaba más de lo que parecía. Detrás solo había un clavo y un círculo de pared más limpia.

Le dio la vuelta. En la tapa, sujeta con cinta adhesiva, encontró una nota doblada en cuatro.

La abrió con los dedos temblando. Tomás y Elvira contuvieron la respiración.

Decía: «Casi».

Elvira soltó una palabra que no solía decir. Tomás, en cambio, empezó a reírse, primero bajito y luego hasta las lágrimas.

—Es ella —decía—. Es que es ella.

Debajo, en letra más pequeña, había otra línea: «¿Has mirado la hora?».`,
    quiz: [
      '¿Qué decía la nota?',
      '«Casi», y que mirara la hora',
      'Dónde estaba el testamento',
      'Que ya era demasiado tarde',
    ],
  },
  {
    ask: '¿Qué significan las cuatro y diez?',
    text: `Era miércoles por la noche. Probaron de todo. Cuatro pasos y diez baldosas. El azulejo cuarto de la fila diez. Elvira propuso esperar a las cuatro y diez de la madrugada, por si entraba la luna, y nadie se atrevió a decirle que no.

A las cuatro y diez no entró nada.

El jueves, al volver del trabajo, Marta cogió otra vez las hojas. Pensó en Inés y en cómo pensaba Inés. No le habría dejado una pista para un detective. Se la habría dejado a alguien que leyera.

—La hora no es una hora —dijo—. Es una página. Página cuatro, línea diez.`,
    quiz: [
      '¿Cómo interpretó Marta la hora?',
      'Página cuatro, línea diez',
      'Cuatro pasos y diez baldosas',
      'Cuatro de la madrugada',
    ],
  },
  {
    ask: '¿Qué pone en la línea diez?',
    text: `Tomás contó las líneas con la punta del lápiz. Era el primer paquete, la última hoja, la que Marta había leído en la cama el primer domingo.

«La niña contaba sesenta y uno, y nadie la corregía. Solo la mujer sabía que eran sesenta, y que había uno que la niña contaba siempre dos veces, porque sonaba distinto».

Marta se quedó muy quieta.

No era un cuento. Era un recuerdo. Una escalera enorme, un pasamanos frío, una voz que contaba con ella. Había estado en esa casa de pequeña. Había subido esos peldaños en impermeable.

—El que suena distinto —dijo, y salió al rellano.`,
    quiz: [
      '¿Por qué contaba la niña un peldaño de más?',
      'Contaba dos veces el que sonaba distinto',
      'Empezaba a contar desde la calle',
      'Se saltaba el último',
    ],
  },
  {
    ask: '¿Cuál es el peldaño?',
    text: `Bajó hasta el portal y empezó a subir despacio, contando en voz alta. Elvira iba detrás con la linterna. Tomás escuchaba desde arriba, con la cabeza inclinada, como si corrigiera un texto.

Quince. Dieciséis. Diecisiete.

Toc.

Los demás peldaños sonaban a piedra. Aquel sonaba a caja. Marta volvió a pisarlo, y sin querer dijo en voz alta:

—Diecisiete.

Dos veces. Igual que entonces.

Elvira se arrodilló con esfuerzo y metió la hoja de un cuchillo de cocina por la ranura. La tapa cedió un dedo.

En ese momento se encendió la luz del portal. Alguien acababa de entrar.`,
    quiz: [
      '¿Qué tenía de especial el peldaño diecisiete?',
      'Sonaba a hueco',
      'Era de otro color',
      'Estaba roto',
    ],
  },
  {
    ask: '¿Quién acaba de entrar?',
    text: `—¿Tía?

Bruno las miraba desde abajo con el abrigo puesto y una carpeta bajo el brazo. Era tarde hasta para él.

—Me ha llamado un vecino por los ruidos —dijo—. ¿Qué hacéis con un cuchillo?

—Untar —respondió Elvira.

Bruno subió hasta ellas. Vio la tabla levantada y, dentro del hueco, el borde de una caja de lata.

—Lo que haya en el edificio va con el edificio. Mañana a primera hora tengo que entregarlo tal como está. —Alargó la mano—. Dame eso, tía.

Marta puso el pie encima de la caja.`,
    quiz: [
      '¿Qué quería Bruno?',
      'Quedarse con la caja',
      'Ayudarlas a cerrar el hueco',
      'Avisar a la policía',
    ],
  },
  {
    ask: '¿Quién parará a Bruno?',
    text: `—No —dijo una voz.

Tomás bajaba la escalera con una mano en la pared. Llevaba corbata. Bruno lo miró como se mira a un fantasma.

—¿Y este quién es?

—El vecino de arriba —dijo Elvira, levantándose—. Vive en el cuarto.

—No hay cuarto.

—Eso decía yo. —Se sacudió la falda—. Bruno, la firma que tienes es la mía. Mañana, cuando abra la notaría, voy a ir a retirarla. Hasta entonces, sal de mi escalera.

Él tardó en encontrar las palabras.

—La cita es mañana a las diez. Llevad lo que queráis. Sin papeles, no hay nada que hablar.`,
    quiz: [
      '¿Qué decidió Elvira?',
      'Retirarle a Bruno su firma',
      'Venderle el edificio a Marta',
      'Cancelar el alquiler de Tomás',
    ],
  },
  {
    ask: '¿Qué hay dentro de la caja?',
    text: `La abrieron en la cocina de Marta, bajo el reloj parado.

Había una escritura antigua, con sellos, donde se leía «planta cuarta, letra B». Tomás pasó el dedo por esas palabras.

—Existo —dijo.

Debajo había un sobre cerrado: «Mi testamento. Inés Vidal». Estaba escrito a mano de principio a fin, con fecha y con firma. La I tenía su rabito.

Y en el fondo, atadas con una cinta, treinta o cuarenta cartas. Todas llevaban la misma dirección, la de la casa donde Marta había crecido. Todas tenían el mismo sello rojo: «Devuelto».

Marta cerró la caja. Esas no eran solo suyas.`,
    quiz: [
      '¿Qué demostraba la escritura?',
      'Que el 4B existía',
      'Que Bruno era el dueño',
      'Que el edificio ya estaba vendido',
    ],
  },
  {
    ask: '¿Servirá el papel ante la notaria?',
    text: `La notaria era una mujer joven con unas gafas enormes. Leyó el testamento sin prisa mientras Bruno movía el pie debajo de la mesa y dos compradores consultaban el teléfono.

—Está escrito a mano, fechado y firmado —dijo—. Hay que comprobar que la letra es suya, y eso lleva un tiempo.

—Entonces firmamos hoy y ya se verá —propuso Bruno.

—No. —La notaria juntó las hojas—. Si esto es auténtico, ustedes están vendiendo dos viviendas que no son suyas. Y una de ellas, según sus planos, ni siquiera existe.

Los compradores guardaron los teléfonos y se levantaron.`,
    quiz: [
      '¿Qué decidió la notaria?',
      'Parar la venta hasta comprobar el testamento',
      'Aprobar la venta ese mismo día',
      'Romper el testamento por no ser válido',
    ],
  },
  {
    ask: '¿Qué dejó escrito Inés?',
    text: `La comprobación tardó varias semanas. Cuando terminó, la notaria leyó el testamento en voz alta. Era corto.

«Dejo el 3B y el 4B a mi sobrina nieta Marta. No le pongo condiciones, porque a ella nunca le gustaron. Le pido un favor, que es distinto: que Tomás se quede arriba mientras quiera, y que alguien le lleve la contraria de vez en cuando».

Tomás miraba por la ventana con mucho interés, aunque daba a una pared.

«A Elvira le dejo el reloj de la cocina», terminaba. «Que le ponga una pila».

Elvira dijo que se le había metido algo en el ojo. En los dos.`,
    quiz: [
      '¿Qué favor pedía Inés?',
      'Que Tomás pudiera quedarse',
      'Que vendieran la imprenta',
      'Que Marta publicara la historia',
    ],
  },
  {
    ask: '¿Vendrá su madre?',
    text: `Su madre llegó un sábado con una planta que no pegaba con nada. Se paró en el peldaño diecisiete sin saber por qué.

—Aquí suena raro —dijo.

Marta le dio la caja en la cocina. Su madre reconoció los sobres antes de tocarlos. Los contó. Eran treinta y ocho.

—No sé si puedo.

—No hay que leerlas todas hoy —dijo Marta—. Abre una. Si te pierdes, vuelve al párrafo anterior.

Se quedaron allí hasta que se hizo de noche. No hablaron mucho. De vez en cuando su madre se reía y, un poco después, dejaba de reírse.

Leyó cuatro.`,
    quiz: [
      '¿Qué hizo su madre con las cartas?',
      'Empezó a leerlas',
      'Las tiró sin abrirlas',
      'Se las devolvió a Tomás',
    ],
  },
  {
    ask: '¿Por qué no se lo contó todo desde el principio?',
    text: `La última carta era distinta. No tenía sello y llevaba el nombre de Marta.

«Si te hubiera dejado la casa sin más, habrías firmado un papel y la habrías vendido. Haces bien: una casa sin historia son paredes. Por eso te dejé primero la historia.

Me han contado que ya no lees. No me lo creo. Creo que nadie te ha dejado a medias en el momento adecuado.

Perdóname por no volver a terminar aquel cuento. Detrás de la puerta estaba esto».

Marta miró la trampilla abierta, la luz amarilla, a Tomás, que discutía con Elvira sobre una coma.`,
    quiz: [
      '¿Por qué le dejó Inés una historia antes que la casa?',
      'Para que la casa significara algo para ella',
      'Para retrasar la venta del hotel',
      'Para poner a prueba a Tomás',
    ],
  },
  {
    ask: '¿Cómo termina la novela de Inés?',
    text: `—Queda un paquete —dijo Tomás una tarde—. No se lo di porque no está terminado.

Eran las hojas finales. La mujer del cuento encontraba la llave, subía a la silla y ponía la mano en la trampilla. Después había un espacio en blanco. Y luego otra hoja en blanco, y otra más.

—Se quedó sin tiempo —dijo él—. Me dictó hasta ahí. Le pregunté qué había al otro lado y me dijo que esa parte no le tocaba a ella.

Destapó la imprenta. Las letras estaban limpias y ordenadas en sus cajones, esperando.

—Yo compongo —dijo Tomás—. Pero alguien tiene que dictar.`,
    quiz: [
      '¿Qué faltaba en la novela?',
      'El final',
      'El primer capítulo',
      'El nombre de la autora',
    ],
  },
  {
    ask: '¿Se atreverá Marta a leerla entera?',
    text: `Antes de escribir nada, Marta quiso leerla completa, en voz alta y sin parar. Tomás se sentó en la cama y Elvira en la silla buena. Su madre se apoyó en la pared.

Leyó la escalera, los botones, los buzones que mentían. En una frase se perdió y volvió al párrafo anterior. Nadie dijo nada.

Cuando levantó la vista, la ventana estaba oscura y el café se había enfriado. Buscó el móvil para saber la hora. Lo había dejado en la cocina, un piso más abajo, y no se había acordado de él.

—Una hora y veinte —dijo Elvira, que ahora tenía reloj.`,
    quiz: [
      '¿Qué le sorprendió a Marta al terminar?',
      'Había leído más de una hora sin pensar en el móvil',
      'Tomás se había quedado dormido',
      'Faltaba una de las hojas',
    ],
  },
  {
    ask: '¿Qué escribirá en la hoja en blanco?',
    text: `En primavera alquilaron el 2A a un chico que hablaba poco y miraba mucho el teléfono. El día que le dio las llaves, Marta le preguntó dónde pensaba guardar los cubiertos.

—En el cajón, supongo —dijo él, extrañado.

Esa noche subió al desván. Tomás tenía la primera línea de letras preparada, vacía. La caja de tinta estaba abierta.

—¿Por dónde empezamos? —preguntó.

Marta pensó en una silla, en un sábado, en una trampilla blanca. Pensó en alguien que diría «mañana» y apagaría la luz.

—Por el principio —respondió, y dictó—: «Marta llevaba tres días en el piso cuando encontró la llave».`,
    quiz: [
      '¿Cómo empieza la parte que dicta Marta?',
      'Con la misma frase que abre esta historia',
      'Con una carta de la tía Inés',
      'Con la llegada del chico del 2A',
    ],
  },
];

// The scenes of every story in reading order. A reader's place is an index into
// this list, so new stories may only be added at the end.
export const scenes: readonly Scene[] = [...firstStory, ...lostProperty];
export const stories = [
  { title: 'La llave del 4B', from: 0, end: firstStory.length },
  { title: 'Objetos perdidos', from: firstStory.length, end: scenes.length },
];
export const storyAt = (scene: number) =>
  stories.find((s) => scene < s.end) ?? stories[stories.length - 1];

// New texts for the periodic test. Same length and structure, so that two
// results can be compared without pretending they are identical in difficulty.
export type Probe = { title: string; text: string; quiz: readonly Quiz[] };
export const probes: readonly Probe[] = [
  {
    title: 'El faro que se apagaba',
    text: `Durante el invierno, los pescadores de Cala Honda empezaron a quejarse del faro. Decían que algunas noches se apagaba unos minutos y volvía a encenderse. La encargada, Aurora, revisó la bombilla, los cables y el motor que hacía girar la lente. Todo funcionaba. Aun así, anotó cada aviso en un cuaderno: la fecha, la hora y el nombre de quien llamaba.

Al cabo de un mes tenía catorce avisos. Los leyó seguidos y no encontró ninguna relación con la lluvia ni con el viento. Entonces hizo algo que no había hecho hasta ese momento. Colocó sobre un mapa el lugar donde estaba cada barco cuando llamó. Los catorce puntos formaban una línea estrecha al este de la bahía.

El faro no se apagaba. En aquella franja, algo lo tapaba.

Aurora salió al día siguiente con una de las barcas. Al llegar a la zona, miró hacia la costa y vio la explicación. En noviembre habían montado una grúa muy alta para reparar el hotel del paseo. Desde casi toda la bahía quedaba a un lado de la torre. Desde el este, el brazo de la grúa pasaba justo por delante de la luz. Como los obreros lo dejaban suelto por la noche para que el viento lo moviera sin peligro, unas veces tapaba el faro y otras no.

El director de la obra se ofreció a sujetar el brazo, pero el fabricante lo desaconsejó: con viento fuerte, una grúa sujeta puede caer. La solución fue más sencilla. Pusieron una luz roja en la punta de la grúa y avisaron a los barcos de que evitaran la franja del este hasta abril.

Aurora guardó el cuaderno. En la última página escribió una frase para quien la sustituyera algún día: «Cuando varias personas vean el mismo fallo, pregunta también desde dónde miran».`,
    quiz: [
      [
        '¿Qué hizo Aurora que le permitió entender el problema?',
        'Marcó en un mapa la posición de los barcos',
        'Cambió la bombilla del faro',
        'Comparó los avisos con la lluvia',
      ],
      [
        '¿Qué ocurría en realidad?',
        'Una grúa tapaba la luz desde una zona',
        'El motor de la lente se paraba',
        'Los pescadores confundían el faro con el hotel',
      ],
      [
        '¿Por qué el fallo no se repetía siempre?',
        'El viento movía el brazo de la grúa',
        'La grúa solo estaba de día',
        'Aurora apagaba el faro algunas noches',
      ],
      [
        '¿Por qué no sujetaron el brazo?',
        'Con viento fuerte la grúa podía caer',
        'El hotel no quiso pagarlo',
        'La obra terminaba al día siguiente',
      ],
      [
        '¿Qué idea resume la frase del cuaderno?',
        'El punto de vista puede explicar un fallo',
        'Los aparatos viejos fallan más',
        'Hay que desconfiar de quien se queja',
      ],
    ],
  },
  {
    title: 'La panadería de las dos colas',
    text: `La panadería de Rosa tenía siempre cola los sábados. Para que la gente esperara menos, Rosa contrató a otra persona y abrió un segundo mostrador. Desde entonces hubo dos colas en lugar de una. La espera media bajó de nueve minutos a cinco. Sin embargo, las quejas aumentaron.

Rosa no lo entendía. Le enseñó los números a su hermano Julián, que había trabajado en un aeropuerto. Él no miró los números. Se sentó un sábado en la mesa del fondo con un café y observó.

Vio que casi nadie se fijaba en el tiempo que llevaba esperando. Se fijaban en la otra cola. Si avanzaba más deprisa, resoplaban, cambiaban de fila y a veces volvían a la primera. Una mujer que había esperado solo cuatro minutos se marchó enfadada porque un hombre que había llegado después salió antes que ella con su pan.

Julián propuso mantener los dos mostradores, pero formar una sola cola. Quien estuviera el primero iría al mostrador que quedara libre. A Rosa le pareció un error: la fila sería el doble de larga y desde la calle asustaría a los clientes. Lo probaron un mes con una condición: apuntarían también cuántas personas se iban sin comprar.

La cola llegó, en efecto, hasta la puerta. La espera media siguió en cinco minutos. Pero las quejas casi desaparecieron, porque nadie podía adelantarse. Algunas personas, al ver la fila desde fuera, pasaron de largo, tal como Rosa había temido. Fueron menos de las que antes se marchaban a mitad de la espera.

Rosa se quedó con la cola única y añadió un cartel en el escaparate: «Avanza rápido: cinco minutos desde aquí». Julián le pidió que midiera el tiempo de verdad antes de escribirlo. Un cartel falso, le dijo, le devolvería todas las quejas en un solo sábado.`,
    quiz: [
      [
        '¿Qué pasó al abrir el segundo mostrador?',
        'Bajó la espera, pero hubo más quejas',
        'Subió la espera y hubo menos ventas',
        'Desaparecieron las colas',
      ],
      [
        '¿Qué molestaba más a los clientes?',
        'Que alguien que llegó después saliera antes',
        'Que el pan se acabara pronto',
        'Que la tienda fuera pequeña',
      ],
      [
        '¿Qué propuso Julián?',
        'Una sola cola para los dos mostradores',
        'Cerrar uno de los mostradores',
        'Dar números a la entrada',
      ],
      [
        '¿Se cumplió el temor de Rosa?',
        'En parte: algunos pasaron de largo, pero menos que antes',
        'Sí, y perdió más clientes que antes',
        'No, la cola nunca llegó a la puerta',
      ],
      [
        '¿Por qué insistió Julián en medir el tiempo?',
        'Un dato falso haría volver las quejas',
        'Quería contratar a otra persona',
        'La ley obligaba a poner un cartel',
      ],
    ],
  },
  ...laterProbes,
];
