export interface TutorTurn {
  question: string;
  reply: string;
}

export const questionLimit = 600;

// Pistas independientes del texto concreto. Aptas para practicar sin red.
export const strategies: Record<string, [string, string]> = {
  reading_test: ['Lee a un ritmo que te permita explicar el texto. Marca el final cuando acabes la última frase.', 'Si mañana lees más rápido, ¿qué tendrías que comprobar antes de concluir que te fue mejor?'],
  focus_circle: ['Relaja la mirada y vuelve al centro cuando te distraigas. Haz una pausa si te incomoda.', '¿Puedes notar una distracción y volver a mirar el centro sin apresurarte?'],
  schulte: ['Antes de empezar, comprueba si el orden sube o baja. Busca solo el siguiente número.', '¿Qué parte de la tabla te queda por recorrer?'],
  reading: ['Lee los grupos como una frase continua. Si pierdes el hilo, reduce el ritmo en la siguiente ronda.', '¿Qué palabra conecta las dos últimas ideas?'],
  wordspan: ['Agrupa las palabras en parejas y conviértelas en una escena. Recorre esa escena en el mismo orden.', '¿Qué imagen enlaza el final de una pareja con el inicio de la siguiente?'],
  loci: ['Elige lugares conocidos y asigna una imagen llamativa a cada uno. Mantén el mismo sentido del recorrido.', 'Si olvidas un objeto, ¿qué lugar viene después del último que recuerdas bien?'],
  comprehension: ['Distingue lo que afirma el texto de lo que tú deduces. Busca un detalle concreto que apoye tu interpretación.', '¿En qué frase apoyarías tu decisión si tuvieras que defenderla ante otro lector?'],
  freereading: ['Antes de empezar, elige una pregunta. Detente al final de la sección para intentar responderla sin mirar.', '¿Qué dato recordarías mañana y para qué te serviría?'],
  boss: ['Identifica qué pide esta ronda antes de responder. Elige una estrategia para esa tarea concreta.', '¿Necesitas recordar una secuencia, relacionar dos ideas o localizar un detalle?'],
  panaderia: ['Localiza el momento preciso en el que algo deja de avanzar. Distingue el síntoma de la posible causa.', 'Si solo pudieras cambiar una cosa, ¿qué observarías después para saber si funcionó?'],
  audio: ['Asigna una hora a cada hecho y otra al momento en que alguien se entera.', '¿Colocaste cada hecho según cuándo ocurrió o según cuándo se contó?'],
  butacas: ['Imagina a todas las personas afectadas. Ahora identifica a las que tuvieron ocasión de responder.', '¿Qué grupo podría aportar una versión distinta?'],
  tazas: ['Identifica qué se cuenta y de cuántas oportunidades se disponía. Compara los casos sobre una misma base.', '¿Cambiaría tu conclusión si todas las muestras tuvieran el mismo tamaño?'],
  terraza: ['Separa los requisitos para participar de las condiciones que deciden el resultado.', '¿Hay algún caso en que se cumpla el requisito y aun así falte algo?'],
  zumbido: ['Piensa en dos situaciones comparables y elige una única diferencia que poner a prueba.', 'Si cambias dos cosas a la vez, ¿cómo sabrías cuál influyó?'],
  maleta: ['Anota cada requisito por separado. Revisa cuáles cumple cada alternativa antes de elegir.', '¿Hay alguna condición que todavía no hayas comprobado?'],
  general: ['Antes de releer, intenta explicar la idea principal con tus palabras.', '¿Qué parte del texto te ayudaría a comprobar tu explicación?'],
};

export function tutorRequest(id: string, step: string, title: string, stage: string, turns: TutorTurn[], question: string) {
  // La versión anterior de ai-chat lee los campos descriptivos. El servidor
  // actualizado ignora esas etiquetas y usa su propio catálogo por identificador.
  const messages = turns.slice(-3).flatMap(turn => [
    { role: 'user', text: turn.question },
    { role: 'assistant', text: turn.reply.slice(0, 1200) },
  ]);
  messages.push({ role: 'user', text: question.trim().slice(0, questionLimit) });
  return {
    messages,
    context: {
      exerciseId: id, step, exerciseTitle: title, exerciseCategory: stage,
      exerciseImproves: title, exerciseDifficulty: 'Adaptable',
    },
  };
}

export function tutorError(error: unknown) {
  const message = error instanceof Error ? error.message : '';
  if (/estado 402\b/.test(message)) return 'La conversación requiere Premium. Puedes seguir con las pistas gratuitas.';
  if (/estado 429.*diario/.test(message)) return 'Has usado las 10 consultas de hoy. Se renuevan a las 00:00 UTC. Puedes seguir con la guía local.';
  if (/estado 429.*cupo/.test(message)) return 'El cupo de IA de hoy se ha agotado. Se renueva a las 00:00 UTC. Puedes seguir con la guía local.';
  if (/estado 429\b/.test(message)) return 'Llegaste al límite de consultas de esta hora. Puedes seguir con la guía local.';
  if (/estado (401|403)\b|iniciar sesión|sesión expirada/.test(message)) return 'Vuelve a iniciar sesión para consultar al tutor. La guía local sigue disponible.';
  if (/estado 503\b/.test(message)) return 'El tutor con IA está temporalmente fuera de servicio. Usa la guía local mientras tanto.';
  if (/timeout|network|fetch|offline/i.test(message)) return 'No se pudo conectar con el tutor. Revisa la conexión o usa la guía local.';
  return 'El tutor no pudo responder. Puedes usar la guía local o intentarlo más tarde.';
}
