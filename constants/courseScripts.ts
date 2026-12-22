// The script is the single source for a lesson. The film, its captions, the transcript and
// the narration all read these lines, so they can't drift apart.
// A third value opens a chapter. Run `node scripts/clases/render.cjs` after editing a line.
export type Line = readonly [text: string, chapter?: string];

export const courseScripts = {
  'cuando-leer-sonaba': [
    ['Cuando leer sonaba. Un viaje corto al origen de la página que tienes delante.', 'El origen'],
    ['En la Antigüedad era habitual leer en voz alta. Un texto era casi una partitura.'],
    ['Y muchos textos latinos se escribían así: sin espacios entre las palabras.', 'Sin espacios'],
    ['Inténtalo tú. ¿Qué dice esta línea?'],
    ['El tren cruzaba el puente al amanecer. Al pronunciarla, las palabras aparecen.'],
    ['Entre los siglos VII y VIII, copistas irlandeses empezaron a separar las palabras.', 'El hueco'],
    ['Según el historiador Paul Saenger, ese hueco ayudó a extender la lectura en silencio.'],
    ['Sin tener que pronunciar, era más fácil detenerse, volver atrás y pensar a solas.'],
    ['Quédate con esto: leer es una técnica. Se inventó, ha cambiado y se puede entrenar.', 'La idea'],
  ],
  'la-promesa': [
    ['La promesa de leer rápido. De dónde sale y qué parte es verdad.', 'La promesa'],
    ['A finales del siglo XIX se observó que los ojos no se deslizan por el texto: avanzan a saltos.', 'La historia'],
    ['Si leer era moverse, parecía lógico entrenar los ojos para correr más.'],
    ['En 1959, Evelyn Wood abrió sus cursos de lectura dinámica. Se extendieron por decenas de ciudades.'],
    ['En 2016, un equipo de psicólogos revisó décadas de estudios sobre la lectura rápida.', 'La evidencia'],
    ['Su conclusión: si aceleras mucho, entiendes menos. No encontraron un atajo.'],
    ['Pero hay buenas noticias. Leer mejor sí se aprende, con lectura, vocabulario y método.', 'Qué sí funciona'],
    ['Aquí no te prometeremos mil palabras por minuto. Te ayudaremos a elegir bien tu ritmo.'],
  ],
  'ojo-a-saltos': [
    ['Tu ojo lee a saltos. Vamos a verlo a cámara lenta.', 'Los saltos'],
    ['Parece que tu mirada se desliza por la línea. En realidad salta y se detiene.'],
    ['Cada parada dura alrededor de un cuarto de segundo. Ahí es donde ves las letras.', 'Las paradas'],
    ['En cada parada solo una zona pequeña es nítida. Alrededor, las letras se difuminan.', 'La zona nítida'],
    ['Por eso nadie ve una página entera de un vistazo, aunque lo parezca.'],
    ['También hay saltos hacia atrás. Son normales, incluso en lectores expertos.'],
    ['Y mover los ojos ocupa poco: como mucho, un diez por ciento del tiempo de lectura.', 'Qué entrenar'],
    ['El resto es reconocer palabras y entenderlas. Ahí es donde merece la pena practicar.'],
  ],
  'de-la-palabra-a-la-idea': [
    ['De la palabra a la idea. Qué ocurre mientras lees.', 'Dos trabajos'],
    ['Leer son dos trabajos a la vez. El primero, reconocer cada palabra.'],
    ['El segundo, unirlas para construir una escena en tu cabeza.'],
    ['Lee esto: Marta miró el cielo, cerró la ventana y buscó el paraguas.', 'Una escena'],
    ['Nadie ha dicho que vaya a llover. Lo has puesto tú, con lo que ya sabías.'],
    ['Cuantas más palabras conoces, menos esfuerzo gastas en reconocerlas.', 'Vocabulario'],
    ['Y ese esfuerzo queda libre para lo importante: entender.'],
    ['Prueba ahora: al terminar una frase, pregúntate qué ha cambiado en la escena.', 'Tu turno'],
  ],
  'que-es-leer-rapido': [
    ['¿Qué significa leer rápido? Pongamos números, con cuidado.', 'Los números'],
    ['Un análisis de 190 estudios estimó una media de 238 palabras por minuto, en inglés y en silencio.'],
    ['En voz alta, la media baja a 183. Y la ficción se lee algo más deprisa que el ensayo.'],
    ['Es una media, no una nota. Cambia con el idioma, el texto y la persona.', 'Una media'],
    ['Imagina una balanza. En un lado, la velocidad. En el otro, la comprensión.', 'La balanza'],
    ['Con un texto fácil puedes acelerar un poco. Con uno difícil, conviene frenar.'],
    ['Si terminas deprisa y no sabes contarlo, no has leído rápido: has pasado páginas.'],
    ['Leer bien es ir tan rápido como puedas sin perder lo que buscas.', 'La regla'],
  ],
  'punto-de-partida': [
    ['Mide tu punto de partida. Dos datos bastan.', 'Dos datos'],
    ['El primero es el ritmo: cuántas palabras lees en un minuto.', 'El ritmo'],
    ['Si lees 300 palabras en 90 segundos, tu ritmo es de 200 palabras por minuto.'],
    ['El segundo es la comprensión. Responde preguntas sin volver a mirar el texto.', 'La comprensión'],
    ['Uno sin el otro engaña. Mucha velocidad con pocos aciertos no es progreso.'],
    ['Para comparar, usa textos parecidos, a la misma hora y sin interrupciones.', 'Compara bien'],
    ['Una sola medida dice poco. Fíjate en la tendencia de varias semanas.'],
    ['Haz ahora tu primera medición. No busques un récord, busca un punto de partida.', 'Tu turno'],
  ],
  'para-que-lees': [
    ['Decide para qué lees. La pregunta que casi nadie se hace.', 'La pregunta'],
    ['Un mismo texto se puede leer de tres maneras.'],
    ['Buscar: quieres un dato. Salta hasta encontrarlo y comprueba la frase entera.', 'Buscar'],
    ['Explorar: quieres la idea general. Título, apartados y primera frase de cada párrafo.', 'Explorar'],
    ['Estudiar: quieres recordarlo. Lee despacio, para y cuéntalo con tus palabras.', 'Estudiar'],
    ['Explorar no es leerlo todo más rápido. Es decidir qué merece una lectura completa.'],
    ['Antes de empezar, completa esta frase: al terminar quiero saber…', 'Tu turno'],
    ['Con un propósito claro, ya sabes cuándo acelerar y cuándo detenerte.'],
  ],
  'voz-interior': [
    ['La voz interior ayuda. No hace falta silenciarla.', 'La voz'],
    ['Al leer en silencio, muchas personas oyen las palabras por dentro.'],
    ['Hay métodos que piden eliminar esa voz para ir más deprisa.', 'El mito'],
    ['La investigación apunta a lo contrario: suprimirla suele empeorar la comprensión.'],
    ['Esa voz te da el tono, la pausa y el orden de la frase.', 'Para qué sirve'],
    ['No es lo mismo: vamos a comer, niños, que: vamos a comer niños.'],
    ['Con textos sencillos se vuelve ligera por sí sola. Con los difíciles, úsala a propósito.', 'Cómo usarla'],
    ['Cuando una frase se resista, léela en voz alta una vez. A menudo se aclara.', 'Tu turno'],
  ],
  'vuelve-atras': [
    ['Vuelve atrás con intención. Releer no es fallar.', 'Releer'],
    ['Quienes leen bien también vuelven atrás. Impedirlo perjudica la comprensión.'],
    ['La diferencia está en el motivo.', 'Dos motivos'],
    ['Si te has distraído, vuelve al último punto que recuerdes, no al principio.'],
    ['Si algo no encaja, busca la palabra que cambia el sentido: aunque, salvo, sin embargo.'],
    ['Mira: el museo abre todos los días, aunque en enero cierra los lunes.', 'Un ejemplo'],
    ['Un solo salto hacia atrás, a la palabra justa, vale más que releer la página.'],
    ['Al final de cada párrafo, para un segundo: ¿podrías contarlo? Si no, ya sabes dónde volver.', 'Tu turno'],
  ],
  'repasa-antes': [
    ['Repasa antes de olvidar. Poco, y en varios días.', 'Olvidar'],
    ['Olvidar es normal. Sin repaso, gran parte de lo leído se va en pocos días.'],
    ['Releer da sensación de dominio, porque el texto te resulta familiar.', 'La trampa'],
    ['En un experimento de 2006, quienes intentaron recordar retuvieron más una semana después que quienes releyeron.'],
    ['Así que cierra el libro y pregúntate. El esfuerzo de recordar es el ejercicio.', 'El método'],
    ['Reparte los intentos: mañana, a los tres días y a la semana.', 'El calendario'],
    ['Si te sale fácil, alarga el plazo. Si no, acórtalo.'],
    ['Empieza hoy: escribe tres ideas de lo último que leíste, sin mirar.', 'Tu turno'],
  ],
  'palacio-memoria': [
    ['Construye un palacio. Una técnica antigua que puedes usar hoy.', 'La técnica'],
    ['Oradores griegos y romanos ya recordaban discursos paseando por lugares imaginarios.'],
    ['Primero, elige un recorrido que conozcas bien. Tu casa sirve.', 'El recorrido'],
    ['Entrada, cocina, sofá y ventana. Siempre en el mismo orden.'],
    ['Después, deja una idea en cada lugar. Que la imagen sea exagerada.', 'Las imágenes'],
    ['Un reloj gigante bloquea la entrada. Un barco navega en el fregadero.'],
    ['Para recordar, vuelve a pasear. Cada lugar te devuelve su idea.', 'El paseo'],
    ['Funciona muy bien con listas y esquemas. Para entender un argumento, sigue haciendo falta leer despacio.', 'Sus límites'],
  ],
  'cambia-de-marcha': [
    ['Cambia de marcha. Quien lee bien no va siempre igual.', 'Las marchas'],
    ['Piensa en una bicicleta. No subes una cuesta con la marcha del llano.'],
    ['Primera: textos densos. Lee despacio, para y toma una nota.', 'Primera'],
    ['Segunda: tu ritmo cómodo. Sirve para la mayoría de lecturas.', 'Segunda'],
    ['Tercera: terreno conocido. Explora y frena cuando aparezca algo nuevo.', 'Tercera'],
    ['La señal para cambiar es esta: ¿puedo contar lo que acabo de leer?', 'La señal'],
    ['Si la respuesta es no, baja una marcha. Si es sí y te aburres, sube.'],
    ['Practica el cambio en una misma página. Eso es dominar tu velocidad.', 'Tu turno'],
  ],
  'plan-cuatro-semanas': [
    ['Tu plan de cuatro semanas. Diez minutos al día, sin prisa.', 'El plan'],
    ['Semana uno: mide tu punto de partida y crea el hábito. La misma hora, el mismo sitio.', 'Semana 1'],
    ['Semana dos: lee por bloques y entrena la atención. Sube un nivel solo si aciertas.', 'Semana 2'],
    ['Semana tres: cierra el libro y recuerda. Repasa al día siguiente y a los tres días.', 'Semana 3'],
    ['Semana cuatro: cambia de marcha con textos distintos y prueba los niveles altos.', 'Semana 4'],
    ['Después, mide otra vez con un texto parecido y mira los dos datos juntos.', 'Mide otra vez'],
    ['Si un día fallas, no recuperes el doble. Vuelve al siguiente y ya está.'],
    ['Lo que más enseña a leer es leer. Elige un libro que te apetezca y empieza hoy.', 'Empieza'],
  ],
} as const satisfies Record<string, readonly Line[]>;

export type CourseSlug = keyof typeof courseScripts;
export type Cue = { at: number; text: string };

const wait = (text: string) => (/^¿|qué dice|Inténtalo/.test(text) ? 2.2 : 0);
// Leaves room to read the caption or hear the line at a calm pace.
export const lineSeconds = (text: string) =>
  Math.round(Math.max(3.4, text.length / 14 + 1 + wait(text)) * 10) / 10;

export function timing(slug: CourseSlug) {
  let clock = 0;
  const cues: Cue[] = [];
  const chapters: { at: number; label: string }[] = [];
  for (const [text, chapter] of courseScripts[slug] as readonly Line[]) {
    const at = Math.round(clock * 10) / 10;
    cues.push({ at, text });
    if (chapter) chapters.push({ at, label: chapter });
    clock += lineSeconds(text);
  }
  return { cues, chapters, seconds: Math.ceil(clock + 0.8) };
}
