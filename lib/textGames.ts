import { isLevel, maxLevel } from './levels';
import { shuffled } from './warmups';

export type TextGame = 'intruder' | 'switch';
type Scene = { title: string; details: [string, string][] };
// Every alternative changes one concrete fact. Shorter levels omit only the final details.
const scenes: Scene[] = [
  {
    title: 'El último ferry',
    details: [
      ['La salida se adelantó al jueves.', 'La salida se adelantó al martes.'],
      ['El embarque era por el muelle tres.', 'El embarque era por el muelle seis.'],
      ['Nora llevaba dos bicicletas.', 'Nora llevaba dos maletas.'],
      ['Su hermano viajó en tren.', 'Su hermano viajó en autobús.'],
      ['Se reunieron en la plaza del mercado.', 'Se reunieron en la plaza del teatro.'],
      ['El billete costó catorce euros.', 'El billete costó cuarenta euros.'],
      ['Al llegar, llamaron a su tía.', 'Al llegar, llamaron a su abuela.'],
    ],
  },
  {
    title: 'Una tarde en el museo',
    details: [
      ['La visita empezó en el patio.', 'La visita empezó en el jardín.'],
      ['Una pintora hizo de guía.', 'Una escultora hizo de guía.'],
      ['El grupo vio tres retratos.', 'El grupo vio dos retratos.'],
      ['El primero estaba pintado sobre madera.', 'El primero estaba pintado sobre tela.'],
      ['El último era de 1917.', 'El último era de 1971.'],
      ['Un niño dibujó el reloj de la sala.', 'Un niño dibujó la lámpara de la sala.'],
      ['A la salida empezó a nevar.', 'A la salida empezó a llover.'],
    ],
  },
  {
    title: 'El taller del barrio',
    details: [
      ['Leo abrió el taller a las ocho.', 'Leo abrió el taller a las nueve.'],
      ['Dejó las llaves junto a la radio.', 'Dejó las llaves junto a la puerta.'],
      ['El primer encargo fue reparar un reloj.', 'El primer encargo fue reparar un teléfono.'],
      ['La dueña volvió al mediodía.', 'La dueña volvió al anochecer.'],
      ['Pagó con un billete de veinte.', 'Pagó con un billete de diez.'],
      ['Por la tarde arregló dos paraguas.', 'Por la tarde arregló tres paraguas.'],
      ['Cerró la puerta con la llave pequeña.', 'Cerró la puerta con la llave grande.'],
    ],
  },
  {
    title: 'El club de lectura',
    details: [
      ['Siete personas acudieron al café.', 'Nueve personas acudieron al café.'],
      ['La reunión empezó con un poema.', 'La reunión empezó con un cuento.'],
      ['Una vecina trajo una novela de viajes.', 'Una vecina trajo una novela de misterio.'],
      ['La portada mostraba una isla.', 'La portada mostraba una montaña.'],
      ['El grupo eligió el viernes para volver.', 'El grupo eligió el jueves para volver.'],
      ['El camarero recomendó un ensayo.', 'El camarero recomendó una biografía.'],
      ['La última en marcharse fue Inés.', 'La última en marcharse fue Irene.'],
    ],
  },
  {
    title: 'El ensayo',
    details: [
      ['El coro se reunió en la escuela.', 'El coro se reunió en la iglesia.'],
      ['Faltaba la pianista.', 'Faltaba la violinista.'],
      ['Un vecino prestó una guitarra.', 'Un vecino prestó una flauta.'],
      ['Repitieron la primera canción cuatro veces.', 'Repitieron la primera canción tres veces.'],
      ['El ensayo acabó diez minutos antes.', 'El ensayo acabó diez minutos después.'],
      ['El director olvidó sus gafas.', 'El director olvidó sus partituras.'],
      ['El concierto será en mayo.', 'El concierto será en marzo.'],
    ],
  },
  {
    title: 'La excursión',
    details: [
      ['El camino arrancaba en un molino.', 'El camino arrancaba en un refugio.'],
      ['La ruta seguía las marcas verdes.', 'La ruta seguía las marcas azules.'],
      ['El grupo paró a comer en un pinar.', 'El grupo paró a comer en un robledal.'],
      ['Después cruzó un puente de piedra.', 'Después cruzó un puente de madera.'],
      ['El regreso fue por la orilla derecha.', 'El regreso fue por la orilla izquierda.'],
      ['Una niña encontró una pluma gris.', 'Una niña encontró una pluma negra.'],
      ['El autobús esperaba junto a la fuente.', 'El autobús esperaba junto a la ermita.'],
    ],
  },
  {
    title: 'El paquete',
    details: [
      ['La mensajera llegó el lunes.', 'La mensajera llegó el miércoles.'],
      ['Buscaba el piso cuarto.', 'Buscaba el piso quinto.'],
      ['El paquete venía de Lugo.', 'El paquete venía de León.'],
      ['En su interior había seis fotografías.', 'En su interior había ocho fotografías.'],
      [
        'En el reverso figuraba la fecha en tinta roja.',
        'En el reverso figuraba la fecha en tinta verde.',
      ],
      ['Una de ellas mostraba un faro.', 'Una de ellas mostraba un puente.'],
      ['Marta la colgó en la cocina.', 'Marta la colgó en el pasillo.'],
    ],
  },
  {
    title: 'La radio',
    details: [
      [
        'La emisión empezó con las noticias del puerto.',
        'La emisión empezó con las noticias del campo.',
      ],
      ['La primera invitada era bióloga.', 'La primera invitada era geóloga.'],
      ['Habló de su viaje a Islandia.', 'Habló de su viaje a Irlanda.'],
      ['Pasó allí once días.', 'Pasó allí doce días.'],
      [
        'Cerró la entrevista con un canto de ballenas.',
        'Cerró la entrevista con un canto de aves.',
      ],
      ['Un oyente preguntó por los volcanes.', 'Un oyente preguntó por los glaciares.'],
      ['El programa terminó a las siete.', 'El programa terminó a las seis.'],
    ],
  },
  {
    title: 'La primera cosecha',
    details: [
      ['Iria llegó al huerto en bicicleta.', 'Iria llegó al huerto andando.'],
      ['Recogió una cesta de manzanas.', 'Recogió una cesta de peras.'],
      ['Preparó cuatro tarros de mermelada.', 'Preparó cuatro tarros de compota.'],
      ['Guardó el primero en la despensa.', 'Guardó el primero en la nevera.'],
      ['Repartió los demás entre sus hermanas.', 'Repartió los demás entre sus vecinas.'],
      ['Un erizo dormía bajo las hojas.', 'Un gato dormía bajo las hojas.'],
      ['Volverá al huerto en octubre.', 'Volverá al huerto en septiembre.'],
    ],
  },
];

export const weather = [
  ['Sol', 'sunny-outline'],
  ['Luna', 'moon-outline'],
  ['Nube', 'cloud-outline'],
  ['Rayo', 'flash-outline'],
  ['Hielo', 'snow-outline'],
  ['Fuego', 'flame-outline'],
] as const;
export const rules = ['Símbolo', 'Palabra', 'Inicial', 'Se repite'] as const;
export const unchanged = 'Ninguna frase ha cambiado';
export type Signal = { rule: number; values: number[] };
// `original` is empty when the whole passage came back intact.
export type Passage = { title: string; text: string; original: string };
export type Trial = {
  choices: string[];
  key: number;
} & ({ game: 'intruder'; passage: Passage } | { game: 'switch'; signal: Signal });

export function goal(game: TextGame, level: number) {
  if (!isLevel(level)) throw new RangeError('Nivel desconocido');
  return game === 'intruder'
    ? level < 5
      ? { total: 3, required: 2 }
      : { total: 4, required: 3 }
    : { total: Math.min(14, level * 2 + 4), required: Math.min(14, level * 2 + 4) - 1 };
}
// Seconds to read a story, or to answer a signal. The first four levels have no clock.
export function limit(trial: Trial, level: number) {
  if (level < 5) return 0;
  if (trial.game === 'switch') return level === 5 ? 7 : 6;
  // One unhurried reading at 190 words a minute, plus a moment to settle in.
  return Math.ceil((trial.passage.text.split(' ').length / 190) * 60) + 4;
}

export function textSet(
  game: TextGame,
  level: number,
  random = Math.random,
  previous: Trial[] = [],
): Trial[] {
  const { total } = goal(game, level);
  if (game === 'intruder') {
    const recent = previous.map((t) => (t.game === 'intruder' ? t.passage.title : ''));
    const order = shuffled(scenes.length, random).filter((i) => !recent.includes(scenes[i].title));
    return order.slice(0, total).map((sceneIndex) => {
      const { title, details } = scenes[sceneIndex];
      const facts = details.slice(0, level + 2);
      // At the last level a story may come back intact, so ruling out is part of the task.
      const intact = level === maxLevel && random() < 0.3;
      const replace = intact ? facts.length : Math.floor(random() * facts.length);
      const indices = shuffled(facts.length, random);
      return {
        game,
        passage: {
          title,
          text: facts.map((f) => f[0]).join(' '),
          original: facts[replace]?.[0] ?? '',
        },
        choices: [
          ...indices.map((i) => facts[i][Number(i === replace)]),
          ...(level === maxLevel ? [unchanged] : []),
        ],
        key: intact ? facts.length : indices.indexOf(replace),
      };
    });
  }
  const count = Math.min(6, level + 1);
  const choices = weather.slice(0, count).map((w) => w[0]);
  // Include repeats as well as shifts so that blindly alternating never solves a set.
  const patterns = [
    [
      [0, 0, 1, 1, 0, 1],
      [1, 1, 0, 0, 1, 0],
    ],
    [
      [0, 1, 0, 0, 1, 0, 1, 1],
      [1, 0, 0, 1, 1, 0, 1, 0],
    ],
    [
      [0, 1, 2, 2, 0, 1, 0, 2, 1, 0],
      [1, 2, 1, 0, 2, 0, 1, 1, 0, 2],
    ],
    [
      [0, 1, 1, 2, 0, 2, 2, 1, 0, 0, 2, 1],
      [2, 0, 1, 1, 0, 2, 1, 2, 2, 0, 1, 0],
    ],
    [
      [1, 2, 0, 0, 1, 0, 2, 2, 1, 0, 1, 1, 2, 0],
      [0, 2, 2, 1, 0, 1, 1, 2, 0, 2, 0, 0, 1, 2],
    ],
    [
      [0, 3, 1, 1, 2, 3, 3, 0, 2, 1, 3, 0, 2, 3],
      [3, 1, 2, 3, 0, 0, 3, 2, 1, 3, 3, 1, 0, 2],
    ],
  ][level - 1];
  const pattern = patterns[Math.floor(random() * patterns.length)];
  const answers = Array.from({ length: Math.ceil(total / count) }, () =>
    shuffled(count, random),
  ).flat();
  return pattern.map((rule, i) => {
    const key = answers[i];
    const others = shuffled(count, random).filter((n) => n !== key);
    if (rule === 3) {
      // Two cues agree and the third one tries to pull the reader away.
      const values = [key, key, key];
      values[Math.floor(random() * 3)] = others[0];
      return { game, key, choices, signal: { rule, values } };
    }
    const values = level === 1 && i === 0 ? [key, key] : others.slice(0, level >= 3 ? 2 : 1);
    if (!(level === 1 && i === 0)) values.splice(rule, 0, key);
    return { game, key, choices, signal: { rule, values } };
  });
}

export function explain(t: Trial, chosen: number) {
  const match = chosen === t.key;
  if (t.game === 'intruder' && !t.passage.original)
    return (match ? '¡Bien visto! ' : 'Esa frase sí estaba. ') + 'El texto no había cambiado.';
  if (t.game === 'intruder') {
    return (
      (match
        ? '¡Lo encontraste! '
        : t.choices[chosen] === unchanged
          ? 'Sí había un cambio. '
          : 'Esa frase sí estaba. ') +
      'La frase inventada era «' +
      t.choices[t.key].slice(0, -1) +
      '». El texto decía «' +
      t.passage.original.slice(0, -1) +
      '».'
    );
  }
  const { rule, values } = t.signal;
  const answer = t.choices[t.key];
  const reason =
    rule === 3
      ? 'Dos pistas indican «' + answer + '».'
      : rule === 0
        ? 'El símbolo representa ' + answer.toLowerCase() + '.'
        : rule === 1
          ? 'La palabra escrita es «' + answer + '».'
          : 'La inicial «' + answer[0] + '» corresponde a «' + answer + '».';
  const other = values.indexOf(chosen);
  return match
    ? reason
    : other < 0
      ? 'Esta vez cuenta la regla «' + rules[rule] + '». ' + reason
      : rule === 3
        ? 'Esa pista aparece una sola vez. ' + reason
        : 'Seguiste la regla «' + rules[other] + '». ' + reason;
}
