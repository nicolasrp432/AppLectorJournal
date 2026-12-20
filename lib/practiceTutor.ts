// Fixed examples use invented material, never a solution from the current round.
type Tip = [hint: string, example: string, check: string];
const tips: Record<string, Tip> = {
  shapes: [
    'Compara primero la silueta. Después revisa el giro, el relleno y los detalles interiores antes de tocar.',
    'Dos flechas pueden apuntar arriba y diferir solo en una muesca. Revisa esa muesca en las candidatas.',
    '¿Coinciden los detalles y la orientación con el modelo?',
  ],
  center: [
    'Recuerda la forma central y el lugar del objetivo en el borde. Cuando desaparezcan, responde en ese orden.',
    'Prueba a unir una figura y una dirección en una frase corta, como «estrella al norte».',
    '¿Recuerdas tanto el centro como la posición exterior?',
  ],
  radar: [
    'Fíjate en dos rasgos de la bandera modelo. Recorre cada fila y marca todas las coincidencias exactas.',
    'Si buscas una franja con punto, descarta primero las banderas sin franja. Luego compara los puntos.',
    '¿Te falta revisar alguna fila o marcaste una bandera parecida?',
  ],
  tray: [
    'Agrupa los objetos de la bandeja en pequeñas escenas. Cuando cambie, reconstruye cada grupo.',
    'Imagina un guante sujetando una rosa. Si al volver solo ves el guante, recuerda qué sujetaba.',
    '¿Qué parte de tu escena ya no aparece?',
  ],
  intruder: [
    'Recupera quién hizo qué y dónde. Al comparar las frases, busca el detalle que cambió.',
    'Si leíste que la carta llegó en bici, «llegó por tren» cambia el medio de transporte.',
    '¿Qué dato concreto recuerdas distinto de lo que afirma la frase?',
  ],
  switch: [
    'Lee la consigna de esta ronda antes de mirar las opciones. Aísla el símbolo, la palabra o la inicial que te pide.',
    'Si la regla dice «inicial», piensa solo en la letra aunque el dibujo llame más la atención.',
    '¿Respondiste a la regla actual o a la anterior?',
  ],
  schulte: [
    'Comprueba el sentido de la serie. Busca el siguiente número y deja que tu mirada se mueva de forma natural.',
    'En una serie descendente, tras el 18 buscas el 17. Si te pierdes, vuelve al último acierto.',
    '¿En qué tramo rompiste el orden? Repítelo despacio antes de intentar ir más rápido.',
  ],
  baseline: [
    'Lee una sola vez a tu ritmo habitual. Marca el final al terminar y responde sin consultar el texto.',
    'Después de leer una noticia, intenta contar qué cambió y por qué.',
    '¿Recuerdas la idea y los detalles? Compara el ritmo solo entre lecturas de comprensión similar.',
  ],
  rhythm: [
    'Ajusta el ritmo para seguir la idea. Si usas la guía, prueba dos palabras por paso antes de ampliar el bloque.',
    'Lee «Al amanecer / abrió la tienda» en dos grupos y cuenta qué ocurrió.',
    '¿Puedes explicar lo leído sin mirar? Si pierdes el hilo, baja el ritmo o acorta el bloque.',
  ],
  reading: [
    'Busca qué fragmento presenta la acción. Usa conectores y puntuación para colocar los demás.',
    'En «aunque llovía / salimos a correr», la primera parte plantea un obstáculo y la segunda cuenta la acción.',
    '¿La frase reconstruida conserva el sentido al leerla seguida?',
  ],
  reading_test: [
    'Identifica el dato que debes recordar y asócialo a la persona o al momento correspondiente.',
    'Si hay dos horarios, distingue «abre a las ocho» de «la cita es a las nueve».',
    '¿Recordaste el dato solicitado o uno cercano que también aparecía?',
  ],
  focus_circle: [
    'Observa el centro con la mirada relajada y responde solo al cambio indicado. Descansa si te incomoda.',
    'Si la señal es un cambio de color, deja pasar un cambio de tamaño.',
    '¿Esperaste a ver el cambio antes de responder?',
  ],
  wordspan: [
    'Enlaza cada palabra con la siguiente mediante una acción. Recorre la escena en el orden original.',
    'Imagina que un pincel pinta una nube que deja caer un botón.',
    '¿Puedes recorrer la escena sin saltos y descartar la palabra intrusa?',
  ],
  loci: [
    'Coloca mentalmente cada objeto en su lugar. Recupera la imagen del lugar que te preguntan aunque el orden cambie.',
    'Una bufanda envuelve el buzón. Al pensar en el buzón, imagina cómo lo rodeaba.',
    '¿Asociaste cada objeto con su lugar o solo recordabas la lista en orden?',
  ],
  comprehension: [
    'Resume la conclusión y busca dos pistas distintas que la apoyen.',
    'El suelo mojado y los paraguas abiertos apoyan la idea de lluvia. El color del suelo aporta poco.',
    '¿Puedes explicar qué aporta cada pista a la misma conclusión?',
  ],
  freereading: [
    'Lee pensando qué le contarías a alguien. Cierra el texto e intenta recuperar la idea y un detalle con tus palabras.',
    'Después de una receta, explica el paso esencial y qué pasaría si lo omitieras.',
    '¿Tu explicación incluye una idea concreta que puedas contrastar al releer?',
  ],
  boss: [
    'Separa el reto en dos. Primero reconstruye la secuencia y después usa las pistas para justificar tu decisión.',
    'Para preparar un viaje recuerda el orden de las paradas. Después explica por qué elegirías una conexión.',
    '¿Has comprobado tanto el orden como el motivo de la decisión?',
  ],
  codes: [
    'Separa letras y cifras. Compara los caracteres en la misma posición y revisa la selección completa.',
    'AB y BA contienen las mismas letras en distinto orden. Comprueba primero la inicial.',
    '¿Coincide cada carácter en su posición?',
  ],
  alternating: [
    'Imagina dos columnas, una que sube y otra que baja. Después de cada toque, cambia de columna.',
    'Con cuatro tarjetas alternarías la menor y la mayor antes de avanzar hacia el centro.',
    '¿Recuerdas de qué extremo salió el último número?',
  ],
  sequence: [
    'Distingue el orden en que se cuentan las cosas del orden en que ocurrieron. Sitúa primero los dos extremos.',
    '«Después de cenar recordó la llamada de la mañana». La llamada se cuenta al final pero ocurrió antes.',
    '¿Encaja cada paso con las expresiones de tiempo?',
  ],
  evidence: [
    'Distingue lo que consta en cada fuente de lo que supones. Busca una explicación alternativa.',
    'Ver un abrigo colgado sugiere que alguien llegó, pero también pudo dejarlo ayer.',
    '¿Qué dato te permitiría distinguir las dos explicaciones?',
  ],
  sources: [
    'Une cada dato con su autor o documento y probablemente recordarás mejor de dónde viene.',
    'Imagina el horario escrito en una postal y el precio en una etiqueta.',
    '¿Puedes nombrar la fuente de cada dato sin mezclarlas?',
  ],
  association: [
    'Une cada pareja con una acción visual. Luego recupera el segundo elemento a partir del primero.',
    'Un reloj que riega una planta enlaza dos objetos sin relación aparente.',
    '¿Puedes reconstruir las parejas aunque cambie su orden?',
  ],
  recall: [
    'Intenta reconstruir la escena sin mirar. Empieza por el lugar y recupera una acción cada vez.',
    'Piensa en una visita reciente. ¿Qué viste justo al abrir la puerta?',
    '¿Qué recuerdas con seguridad y qué estás completando por intuición?',
  ],
  chest: [
    'Abre el cofre para registrar este paso. Aprovecha la pausa para recordar una estrategia útil del tramo.',
    'Puedes recordar cómo resolviste la última duda y repetir ese método en el próximo reto.',
    '¿Qué estrategia te gustaría volver a usar?',
  ],
};
const worlds: Record<number, string[]> = {
  1: [
    'baseline',
    'schulte',
    'shapes',
    'rhythm',
    'chest',
    'center',
    'schulte',
    'rhythm',
    'sequence',
    'evidence',
    'recall',
    'comprehension',
  ],
  2: [
    'rhythm',
    'rhythm',
    'rhythm',
    'rhythm',
    'chest',
    'rhythm',
    'comprehension',
    'comprehension',
    'comprehension',
    'evidence',
    'evidence',
    'evidence',
  ],
  3: [
    'schulte',
    'switch',
    'codes',
    'comprehension',
    'chest',
    'alternating',
    'switch',
    'codes',
    'sources',
    'alternating',
    'switch',
    'evidence',
  ],
  4: [
    'association',
    'loci',
    'sequence',
    'evidence',
    'chest',
    'association',
    'sequence',
    'evidence',
    'sources',
    'recall',
    'comprehension',
    'evidence',
  ],
  6: [
    'sequence',
    'evidence',
    'association',
    'sources',
    'chest',
    'sequence',
    'recall',
    'evidence',
    'evidence',
    'loci',
    'sources',
    'comprehension',
  ],
};
export function practiceTutor(key: string, skill: string, stage: string, goal?: string) {
  const [technique, example, check] = tips[key];
  return {
    id: 'practice_' + key,
    skill,
    stage,
    step: 'practice',
    hint: goal ?? technique,
    technique,
    example,
    check,
  };
}
export function routeTutor(
  world: number,
  step: number,
  item: { title: string; skill: string; goal: string },
) {
  return practiceTutor(worlds[world][step - 1], item.title, item.skill, item.goal);
}
