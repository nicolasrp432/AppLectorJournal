import React from 'react';
import { type Quest } from '../../constants/quests';
import { AIChatbot } from '../ui/AIChatbot';

interface TutorProps {
  quest: Quest;
  step: string;
  onClose: () => void;
  guest: boolean;
}

// Las pistas solo describen estrategias. El relato, la solución y el borrador
// nunca se pasan al chat, ni siquiera cuando ya se ha respondido.
const examples: Record<string, string> = {
  panaderia: 'En una estación hay un atasco. Antes de proponer una mejora, observa en qué punto dejan de avanzar los viajeros.',
  audio: 'Una postal lleva dos fechas. ¿Qué indica el sello de correos y qué indica la anotación que hizo quien la recibió?',
  butacas: 'En una encuesta sobre bicis solo participan ciclistas. ¿Qué otras voces te ayudarían a diseñar un carril?',
  tazas: 'Un equipo acierta 4 de 10 tiros y otro 6 de 20. Si ambos hicieran 20 tiros al mismo ritmo de aciertos, ¿cómo cambiaría la comparación?',
  terraza: 'Una convocatoria exige experiencia y hay dos plazas. ¿Qué permite hacer el requisito? ¿Qué queda por decidir?',
  zumbido: 'Para saber si una planta necesita más luz, ¿qué harías con la cantidad de agua mientras comparas dos macetas?',
  maleta: 'Buscas un tren directo con espacio para bicis. Anota qué trenes cumplen cada requisito y busca los que se repiten.',
};

const steps: Record<string, [string, string]> = {
  read: ['Lectura', 'Al terminar cada párrafo, piensa qué dato nuevo conoces y cómo cambia lo que creías al principio.'],
  recall: ['Recuerdo', 'Empieza por la escena que mejor recuerdas. Añade qué cambió y por qué. Si algo se te escapa, deja ese detalle en blanco.'],
  compare: ['Contraste', 'Lee tu explicación y busca en ella cada idea. Marca solo las que ya habías expresado, aunque usaras otras palabras.'],
  apply: ['Caso nuevo', 'Identifica qué tienes que decidir. Piensa qué dato respalda cada paso y qué ocurriría si lo quitaras.'],
  explain: ['Corrección', 'Compara tu razonamiento con la explicación. ¿Qué pista te ayudó o cuál se te había pasado?'],
  lab: ['Laboratorio', 'Prueba primero una idea. Después revisa qué cambia si modificas una sola decisión y explica el motivo.'],
  done: ['Cierre', 'Intenta contar la idea a otra persona en una sola frase. Después piensa en una situación en la que podrías usarla.'],
};

export function Tutor({ quest, step, onClose, guest }: TutorProps) {
  const [stage, hint] = steps[step] ?? steps.read;
  return (
    <AIChatbot
      key={quest.id + step}
      mode="modal"
      guest={guest}
      onClose={onClose}
      mission={{ id: quest.id, step, skill: quest.skill, stage, hint, example: examples[quest.id] }}
    />
  );
}
