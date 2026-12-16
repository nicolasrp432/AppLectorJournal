// Un ejercicio experimental por habilidad. No escribe en el historial evaluado.
export type Lab = {
  title:string;
  context:string;
  task:string;
  hints:string[];
  explanation:string;
  rows:string[];
  // En cada fila el usuario asigna un valor o activa un criterio.
  choices:string[][];
  solution:number[];
  initial:number[];
};
const binary=['No','Sí'];
const verdict=['Fuera','En sorteo','Plaza segura'];
const times=['09:00','09:10','09:20'];
const stations=['Entradas','Abrigos','Control'];
const rates=['2','3','4','5','6'];
export const labs:Record<string,Lab>={
  panaderia:{
    title:'Abre las puertas',
    context:'A un teatro llegan 12 personas por minuto. Todas pasan por tres puestos en orden. Hay dos refuerzos. Cada uno puede atender a 3 personas más por minuto en un puesto.',
    task:'Asigna los dos refuerzos para que deje de crecer la cola.',
    rows:['Primer refuerzo','Segundo refuerzo'], choices:[stations,stations],
    initial:[-1,-1], solution:[1,1],
    hints:['La entrada ya puede recibir a los 12 visitantes de cada minuto.','Fíjate en el puesto con menor capacidad. Puedes enviar a los dos al mismo sitio.'],
    explanation:'El guardarropa pasaba de 6 a 12 personas por minuto con dos refuerzos. Aumentar la capacidad de la entrada no habría acelerado el recorrido.',
  },
  audio:{
    title:'Tres relojes',
    context:'Inés recibe una nota de voz a las 09:20. Su padre la envió diez minutos antes de que llegara. En ella dice que el tren había salido diez minutos antes de enviarla.',
    task:'Pon cada reloj en hora. Distingue la salida, el envío y la recepción.',
    rows:['Envío del audio','Recepción del audio','Salida del tren'], choices:[times,times,times],
    initial:[-1,-1,-1],solution:[1,2,0],
    hints:['Parte de la hora que sí conoces y retrocede diez minutos por cada salto.','La hora de llegada de una noticia solo indica cuándo se recibió.'],
    explanation:'A las 09:00 salió el tren. El padre envió la nota a las 09:10 e Inés la recibió a las 09:20.',
  },
  butacas:{
    title:'La encuesta incompleta',
    context:'De las 100 personas inscritas en un taller, 60 asistieron y 40 faltaron. Quieres saber por qué hubo ausencias. Solo tienes las opiniones de quienes asistieron.',
    task:'Busca dos fuentes que permitan investigar lo ocurrido a quienes faltaron.',
    rows:['Encuesta de salida a los asistentes','Llamada a una muestra al azar de ausentes','Opiniones de quienes dieron la clase','Encuesta anónima a todos los ausentes'],
    choices:[binary,binary,binary,binary],initial:[0,0,0,0],solution:[0,1,0,1],
    hints:['¿Quién vivió en primera persona la dificultad de asistir?','Pregunta a las personas ausentes por dos vías. Una nueva opinión de quien sí fue no resuelve el hueco.'],
    explanation:'Las llamadas y la encuesta preguntan directamente a los ausentes. Si solo responde una parte, todavía puede faltar la perspectiva de los demás.',
  },
  tazas:{
    title:'Por cada cien',
    context:'Dos talleres revisan sus piezas. El taller Norte encuentra 8 defectos en 200 piezas y el Sur encuentra 5 en 100. Cada pieza defectuosa tiene un solo defecto.',
    task:'Coloca las dos tasas en la misma escala. ¿Cuántas piezas fallan de cada 100?',
    rows:['Norte · 8 de 200','Sur · 5 de 100'],choices:[rates,rates],
    initial:[-1,-1],solution:[2,3],
    hints:['Si divides el total de piezas por dos, haz lo mismo con los defectos.','La cifra del Sur ya se refiere a cien piezas.'],
    explanation:'Norte tiene 4 fallos por cada 100. Sur tiene 5. Con el mismo número de piezas, Sur registra una proporción mayor.',
  },
  terraza:{
    title:'El último asiento',
    context:'Para entrar en un taller hay que ser socio y apuntarse antes del viernes. El jueves ya se han inscrito 20 socios para 8 plazas. El sábado se sortearán entre quienes cumplan ambas condiciones.',
    task:'Hoy es viernes. Clasifica cada solicitud con lo que ya sabes.',
    rows:['Eva · socia, inscrita el lunes','Leo · sin carné de socio, inscrito el martes','Sol · socia, inscrita el viernes'],choices:[verdict,verdict,verdict],
    initial:[-1,-1,-1],solution:[1,0,0],
    hints:['Estar en la lista y tener plaza son dos cosas distintas.','Antes del viernes excluye al propio viernes. El sorteo aún no ha ocurrido.'],
    explanation:'Eva entra en el sorteo. Leo no es socio y Sol se apuntó tarde. Nadie tiene todavía una plaza garantizada.',
  },
  zumbido:{
    title:'Dos macetas',
    context:'Una planta de albahaca crece junto a la ventana. Quieres comprobar si influye la cantidad de luz. Tienes otra planta igual, la misma tierra y el mismo tiempo de observación.',
    task:'Configura la segunda maceta para aislar el efecto de la luz.',
    rows:['Luz diaria · referencia de 6 h','Agua semanal · referencia de 100 ml','Temperatura · referencia de 20 °C'],
    choices:[['6 h','3 h'],['50 ml','100 ml'],['20 °C','25 °C']],initial:[0,1,0],solution:[1,1,0],
    hints:['Cambia solo el factor que quieres investigar.','Si las dos reciben seis horas de luz, no podrás observar el efecto de una exposición diferente.'],
    explanation:'Al comparar 3 y 6 horas de luz mantienes constantes el agua y la temperatura. Habría que repetir la prueba con más plantas para ganar confianza.',
  },
  maleta:{
    title:'La conexión imposible',
    context:'Vas con una bici y necesitas llegar antes de las 18:00. El billete debe costar como máximo 15 €. Marca todos los trenes que sirven para el viaje.',
    task:'Aplica las tres condiciones a la vez. Puede haber más de un tren.',
    rows:['A · 17:45 · 15 € · con bici','B · 18:00 · 12 € · con bici','C · 17:40 · 14 € · sin bici','D · 17:55 · 13 € · con bici','E · 17:30 · 16 € · con bici'],
    choices:[binary,binary,binary,binary,binary],initial:[0,0,0,0,0],solution:[1,0,0,1,0],
    hints:['Revisa primero el horario. Llegar a las 18:00 ya sería tarde.','Quince euros entra en el presupuesto. Además de la hora y el precio, comprueba el espacio para la bici.'],
    explanation:'A y D cumplen las tres condiciones. B llega justo a las seis, C no acepta bicis y E supera el presupuesto.',
  },
};
export function capacities(picks:number[]){
  return [12,6,15].map((n,i)=>n+3*picks.filter(p=>p===i).length);
}
export function checkLab(id:string,picks:number[]){
  const lab=labs[id];
  const ready=!!lab&&lab.rows.length===picks.length&&lab.rows.every((_,i)=>Number.isInteger(picks[i])&&!!lab.choices[i][picks[i]]);
  const matches=ready?lab.solution.map((v,i)=>v===picks[i]):[];
  return {ready,matches,correct:ready&&matches.every(Boolean)};
}
