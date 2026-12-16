export const phrase = 'El jueves por la tarde llevé dos libros y un mapa a la estación.';
export const week = 7 * 86400000;
export const passages = [
  {
    title:'El invernadero',
    text:'En el huerto de Alba, las plantas del fondo se secaban. Antes de regar más, Alba colocó varios vasos iguales a lo largo del tubo. Los del fondo recogieron muy poca agua. Al revisar la tubería encontró un doblez. Enderezó el tubo y repitió la prueba. Esta vez todos los vasos recogieron cantidades parecidas sin alargar el riego.',
    ideas:['Los vasos mostraron que llegaba menos agua al fondo.','Alba enderezó el tubo y comprobó que el reparto se igualaba.'],
    question:'En una sala los altavoces del fondo apenas se oyen. Antes de subir el volumen de todo el sistema, ¿qué harías?',
    choices:['Reproducir la misma señal y comparar el sonido en varias posiciones.','Probar canciones distintas en cada altavoz.','Añadir más altavoces al fondo.'],
    correct:0,
  },
  {
    title:'La ludoteca',
    text:'En la ludoteca de Ivo, los juegos del fondo casi nunca se prestaban. Antes de comprar otros, Ivo intercambió los juegos de los estantes altos con los de abajo. Los mismos juegos que antes nadie pedía empezaron a salir. Ivo puso una copia de cada portada a la altura de los ojos y los préstamos se repartieron entre ambos estantes.',
    ideas:['Al cambiar los juegos de posición también cambió cuáles se pedían.','Con las portadas visibles a la altura de los ojos se repartieron los préstamos.'],
    question:'En una web casi nadie abre las últimas noticias de una lista. ¿Qué prueba ayuda a saber si influye la posición?',
    choices:['Cambiar los títulos y las posiciones a la vez.','Intercambiar las posiciones manteniendo los mismos títulos.','Publicar más noticias sobre el tema más leído.'],
    correct:1,
  },
];
export type Pilot = {
  step:number; order:number[]; active:number; due?:number; started:number;
  times:number[]; voice?:string; answers:string[]; choices:number[]; marks:number[];
};
export function initialPilot(order=Math.random(),method=Math.random()):Pilot{
  return {step:0,order:order<.5?[0,1]:[1,0],active:method<.5?0:1,started:0,times:[],answers:[],choices:[],marks:[]};
}
// Distancia de edición por palabras, sin puntuar mayúsculas ni puntuación.
const words=(s:string)=>s.toLowerCase().normalize('NFC').match(/[a-záéíóúüñ0-9]+/g)??[];
export function dictationDistance(sample:string){
  const ref=words(phrase),other=words(sample);
  let row=Array.from({length:other.length+1},(_,i)=>i);
  for (const word of ref){
    const next=[row[0]+1];
    other.forEach((value,i)=>next.push(Math.min(next[i]+1,row[i+1]+1,row[i]+Number(word!==value))));
    row=next;
  }
  return {edits:row[other.length],total:ref.length};
}
export function readyToRecall(s:Pilot,now:number){
  return s.step===6&&!!s.due&&now>=s.due;
}
export function pilotIndex(s:Pilot){
  if(s.step===2||s.step===3) return s.order[0];
  if(s.step===4||s.step===5) return s.order[1];
  return s.step===8?1:0;
}
export function pilotResult(s:Pilot,id:number){
  return {method:s.active===id?'Recuerdo activo':'Relectura',seconds:s.times[id],
    recalled:s.marks.filter(key=>Math.floor(key/2)===id).length,
    applied:passages[id].correct===s.choices[id]};
}
