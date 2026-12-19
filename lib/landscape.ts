import { season, type Journal, type SerialWorld } from './serials';

// Each landmark is registered to its illustration, independently of the route geometry.
export const narrators = {
  1: 'focus',
  2: 'swift',
  3: 'calm',
  4: 'memo',
  5: 'joy',
  6: 'boss',
} as const;
const scenes = {
  1: [
    [
      'gulls',
      0.84,
      0.183,
      'El primer vuelo',
      'Las gaviotas han vuelto al puerto. La más pequeña vuela tan bajo que casi roza la espuma.',
    ],
    [
      'boat',
      0.86,
      0.55,
      'Una vela de cobre',
      'El barco de la farera rodea la cala. Bajo la vela viaja una postal sin dirección.',
    ],
    [
      'beam',
      0.862,
      0.742,
      'La luz de regreso',
      'Dos destellos cortos y uno largo. Desde el agua, alguien contesta con una linterna.',
    ],
    [
      'stars',
      0.31,
      0.917,
      'El sobre celeste',
      'Las estrellas dibujan un sobre. Leire reconoce el doblez de las cartas que cruzaban la bahía.',
    ],
  ],
  2: [
    [
      'signal',
      0.145,
      0.24,
      'Vía libre',
      'La señal pasa a verde. Un segundo antes de partir se oye la voz de Ane por el altavoz.',
    ],
    [
      'balloon',
      0.18,
      0.474,
      'A la altura del tren',
      'Un globo acompaña al tren. Desde la ventanilla parece quieto hasta que entramos en la curva.',
    ],
    [
      'clock',
      0.855,
      0.783,
      'El reloj del andén',
      'La aguja vuelve a moverse. Por fin la hora del andén coincide con la que anuncia la radio.',
    ],
    [
      'stars',
      0.51,
      0.665,
      'Una voz en el cielo',
      'La señal de la emisora ha dejado una huella. Si unes las luces, puedes seguir el pulso de la voz de Ane.',
    ],
  ],
  3: [
    [
      'wings',
      0.14,
      0.156,
      'Alas de ámbar',
      'Al callar el bosque, dos mariposas se posan en la misma rama. Hay una tercera entre las hojas.',
    ],
    [
      'dragonfly',
      0.16,
      0.498,
      'La guardiana del agua',
      'La libélula se detiene justo donde el río cubrió la piedra. Debajo aún se ve una marca blanca.',
    ],
    [
      'bloom',
      0.817,
      0.891,
      'El arco en flor',
      'En la piedra del arco han brotado flores. Al otro lado vuelven a sonar dos palmadas.',
    ],
    [
      'stars',
      0.46,
      0.375,
      'La hoja de luz',
      'Entre los abetos aparece una hoja hecha de estrellas. La punta señala la senda que vuelve al río.',
    ],
  ],
  4: [
    [
      'lantern',
      0.18,
      0.195,
      'La lámpara del lector',
      'Hay luz en el balcón de los libros devueltos. Alguien ha dejado una página doblada junto a la lámpara.',
    ],
    [
      'crane',
      0.845,
      0.458,
      'Un pliegue en el aire',
      'La página se abre y echa a volar. Bajo un ala de papel asoma el número de un estante.',
    ],
    [
      'pages',
      0.33,
      0.875,
      'El libro del puente',
      'Las páginas se levantan sin que corra el aire. En el margen aparece el dibujo de un puente.',
    ],
    [
      'stars',
      0.41,
      0.115,
      'El libro de la bóveda',
      'Al apagar las lámparas, el dibujo de un libro abierto queda suspendido en la bóveda.',
    ],
  ],
  5: [
    [
      'flags',
      0.217,
      0.124,
      'Día de estreno',
      'Sobre la panadería han tendido banderines. Clara recortó el primero con una entrada de cine.',
    ],
    [
      'kite',
      0.79,
      0.511,
      'Un mensaje sobre el río',
      'La cometa lleva la hora de la sesión escrita en la cola. Desde la otra orilla se lee al revés.',
    ],
    [
      'lights',
      0.27,
      0.899,
      'La plaza encendida',
      'Una a una se encienden las luces de la plaza. Ya solo falta que alguien ponga en marcha el proyector.',
    ],
    [
      'stars',
      0.4,
      0.375,
      'La pantalla del valle',
      'Una figura de luz asoma entre las casas. Esta noche el valle entero tiene asiento en primera fila.',
    ],
  ],
  6: [
    [
      'comet',
      0.746,
      0.199,
      'La primera estela',
      'Un trazo de luz cruza el cielo. Amaia apunta la hora antes de que se borre la estela.',
    ],
    [
      'planet',
      0.196,
      0.48,
      'El anillo inclinado',
      'En el ocular aparece un anillo. La inclinación coincide con el dibujo que quedó en el archivo.',
    ],
    [
      'aurora',
      0.5,
      0.715,
      'La noche verde',
      'La cresta de la montaña se ilumina. Por un momento, nadie en la cúpula mira el reloj.',
    ],
    [
      'stars',
      0.49,
      0.294,
      'La estrella del relevo',
      'Las dos observadoras han marcado el mismo punto. Al unir sus notas aparece la estrella que guiará el próximo turno.',
    ],
  ],
} as const;
export type Motif = (typeof scenes)[SerialWorld][number][0];
export function landscape(world: SerialWorld, completed: number, journal?: Journal) {
  const targets = world === 5 ? [1, 4, 7] : [1, 6, 12];
  const seals = season(journal, world).seals;
  const entries = scenes[world].map(([motif, x, y, title, story], i) => {
    const goal = targets[i];
    const unlocked = goal ? completed >= goal : seals >= 4;
    const requirement = goal
      ? world === 5
        ? goal === 1
          ? 'Completa una misión del valle'
          : 'Completa ' + goal + ' misiones del valle'
        : 'Completa el paso ' + goal
      : 'Consigue los 4 sellos de las historias';
    return { motif, x, y, title, story, goal, unlocked, requirement };
  });
  const count = entries.filter((a) => a.unlocked).length;
  return { world, entries, count, seals, guide: narrators[world] };
}
export type Landscape = ReturnType<typeof landscape>;
export type Scene = Landscape['entries'][number];
export function landmarkY(entry: Scene, total: number, height: number) {
  return Math.max(0, Math.min(total - height, total * entry.y - height * 0.5));
}
