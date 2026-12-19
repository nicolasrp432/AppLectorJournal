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
    ],
  },
];

export const weather = [
  ['Sol', 'sunny-outline'],
  ['Luna', 'moon-outline'],
  ['Nube', 'cloud-outline'],
  ['Rayo', 'flash-outline'],
] as const;
export const rules = ['Símbolo', 'Palabra', 'Inicial'] as const;
export type Signal = { rule: number; values: number[] };
export type Passage = { title: string; text: string; original: string };
export type Trial = {
  choices: string[];
  key: number;
} & ({ game: 'intruder'; passage: Passage } | { game: 'switch'; signal: Signal });

export function goal(game: TextGame, level: number) {
  if (![1, 2, 3].includes(level)) throw new RangeError('Nivel desconocido');
  return game === 'intruder'
    ? { total: 3, required: 2 }
    : { total: level * 2 + 4, required: level * 2 + 3 };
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
      const replace = Math.floor(random() * facts.length);
      const indices = shuffled(facts.length, random);
      return {
        game,
        passage: { title, text: facts.map((f) => f[0]).join(' '), original: facts[replace][0] },
        choices: indices.map((i) => facts[i][Number(i === replace)]),
        key: indices.indexOf(replace),
      };
    });
  }
  const count = level + 1;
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
  ][level - 1];
  const pattern = patterns[Math.floor(random() * patterns.length)];
  const answers = Array.from({ length: Math.ceil(total / count) }, () =>
    shuffled(count, random),
  ).flat();
  return pattern.map((rule, i) => {
    const key = answers[i];
    const others = shuffled(count, random).filter((n) => n !== key);
    const values = level === 1 && i === 0 ? [key, key] : others.slice(0, level === 3 ? 2 : 1);
    if (!(level === 1 && i === 0)) values.splice(rule, 0, key);
    return { game, key, choices, signal: { rule, values } };
  });
}

export function explain(t: Trial, chosen: number) {
  const match = chosen === t.key;
  if (t.game === 'intruder') {
    return (
      (match ? '¡Lo encontraste! ' : 'Esa frase sí estaba. ') +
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
    rule === 0
      ? 'El símbolo representa ' + answer.toLowerCase() + '.'
      : rule === 1
        ? 'La palabra escrita es «' + answer + '».'
        : 'La inicial «' + answer[0] + '» corresponde a «' + answer + '».';
  const other = values.indexOf(chosen);
  return match
    ? reason
    : other < 0
      ? 'Esta vez cuenta la regla «' + rules[rule] + '». ' + reason
      : 'Seguiste la regla «' + rules[other] + '». ' + reason;
}
