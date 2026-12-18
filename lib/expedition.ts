import type { Mode } from './trail';

// A diferencia del saldo de la ruta clásica, estos XP son acumulativos.
// Se calculan tras la fusión de intentos sin escribir incrementos en el perfil.
export const xpFor = (mode:Mode) => mode==='new'?50:mode==='review'?25:0;
export const expeditionXP = ({completed,reviewed}:{completed:number;reviewed:number}) =>
  completed*xpFor('new') + reviewed*xpFor('review');
export const milestones:Record<string,number> = {'badge-compass':10,'bg-dawn':30,'theme-lagoon':50,'avatar-swift':100,'theme-berry':200,'theme-indigo':400};

export function challenge(id:string) {
  if(id==='panaderia'||id==='audio') return {level:1,label:'Con guía',goal:id==='audio'?
    'Sigue el viaje del mensaje. Fíjate en cuándo se grabó y cuándo llegó.':
    'Fíjate en qué cambia entre los dos sábados y dónde espera la gente.'};
  if(id==='butacas'||id==='tazas') return {level:2,label:'Sin pistas'};
  return {level:3,label:'Justifica tu decisión'};
}

type Reason = { options:string[]; correct:number; why:string };
export const reasons:Partial<Record<string,Reason>> = {
  terraza:{
    options:['La rapidez decide cualquier reparto de plazas.','El sorteo decide entre quienes cumplen los requisitos.','Ser socio anula el límite de plazas.'],
    correct:1,why:'Inscribirse permite participar. El sorteo determina quién consigue plaza.',
  },
  zumbido:{
    options:['Dos cambios hacen más visible cuál fue la causa.','La taza más agradable identifica la causa.','Para comparar moliendas hay que mantener el mismo café.'],
    correct:2,why:'Si también cambias los granos, queda otra explicación para la diferencia.',
  },
  maleta:{
    options:['Cada opción debe cumplir a la vez el horario y el trayecto.','Basta con elegir la llegada más temprana.','Todas las líneas directas llegan a tiempo.'],
    correct:0,why:'Descarta los transbordos y luego las llegadas tardías. Solo queda una línea.',
  },
};
