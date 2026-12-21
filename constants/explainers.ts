// Cada vídeo se publica cuando hay una URL HTTPS definitiva y una transcripción.
export const videos:Partial<Record<string,{url:string;transcript:string}>>={};

export const whyPractice:Record<string,string> = {
  center:'Al responder por separado puedes descubrir si te cuesta más recordar la figura central o situar un detalle en el borde.',
  shapes:'Comparar un rasgo cada vez te ayuda a descartar opciones parecidas sin elegir por impulso.',
  baseline:'Comparar tus respuestas con el tiempo de lectura te permite valorar qué ritmo te deja entender el texto.',
  rhythm:'Leer por grupos te permite ajustar las pausas al sentido de la frase. Comprueba qué recuerdas antes de acelerar.',
  panaderia:'Localizar dónde empieza la espera te ayuda a distinguir una causa de algo que solo ocurre al mismo tiempo.',
  audio:'Ordenar los hechos te obliga a reconstruir la historia aunque el narrador la cuente en otro orden.',
  butacas:'Al imaginar quién falta en la encuesta, compruebas hasta dónde puedes generalizar el resultado.',
  tazas:'Usar el mismo total hace visibles diferencias que los números sueltos pueden ocultar.',
  terraza:'Separar los requisitos de la decisión final te permite detectar una promesa que el texto nunca hizo.',
  zumbido:'Cuando solo varías un factor, puedes comparar los resultados y descartar otras explicaciones.',
  maleta:'Cruzar las pistas te ayuda a eliminar las opciones que cumplen solo una parte de la pregunta.',
  reading_test:'Combinar el tiempo con preguntas te deja comprobar qué información conservas a ese ritmo.',
  focus_circle:'El punto fijo sirve de referencia para volver a la tarea si te distraes. Puedes parar en cualquier momento.',
  schulte:'El orden te da un objetivo concreto de búsqueda visual. Mejorar aquí solo indica que resuelves mejor esta tabla.',
  reading:'Agrupar palabras permite probar dónde haces las pausas. Si pierdes el sentido, baja el ritmo o vuelve al texto libre.',
  wordspan:'Al enlazar las palabras en una escena, cada una puede darte una pista para recuperar la siguiente.',
  loci:'Un lugar conocido te da una pista de búsqueda. Volver a recorrerlo en el mismo orden te ayuda a recuperar cada asociación.',
  comprehension:'Buscar la frase que respalda tu respuesta ayuda a distinguir lo escrito de lo que has supuesto.',
  boss:'Cambiar de tarea te obliga a elegir una estrategia en cada ronda. Revisa cada resultado por separado.',
  freereading:'Responder con el texto oculto te muestra qué puedes recuperar por tu cuenta. Después, contrasta tu recuerdo con el original.',
};
