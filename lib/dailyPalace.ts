import type { Drill } from './warmups';

// The place is the cue. Rotate the scene set and the retrieval order separately.
const paths = [
  [
    'El faro de guardia',
    [
      ['Muelle', 'Cereza', 'Una cereza roja hace de boya.'],
      ['Puerta', 'Violín', 'Un violín toca solo al abrir la puerta.'],
      ['Escalera', 'Caracol', 'Un caracol sube dos peldaños de un salto.'],
      ['Galería', 'Bufanda', 'Una bufanda de lana envuelve la barandilla.'],
      ['Linterna', 'Limón', 'Un limón proyecta un haz amarillo sobre el mar.'],
    ],
  ],
  [
    'El último tren',
    [
      ['Taquilla', 'Abanico', 'Un abanico reparte billetes al abrirse.'],
      ['Andén', 'Cactus', 'Un cactus agita un pañuelo de despedida.'],
      ['Vagón', 'Guitarra', 'Una guitarra ocupa dos asientos.'],
      ['Cafetería', 'Fresa', 'Una fresa gigante se derrite en una taza.'],
      ['Cabina', 'Brújula', 'Una brújula vibra en el mando del tren.'],
    ],
  ],
  [
    'La senda del bosque',
    [
      ['Sendero', 'Tijeras', 'Unas tijeras recortan las sombras del sendero.'],
      ['Puente', 'Piano', 'Las tablas suenan como teclas de piano.'],
      ['Cascada', 'Paraguas', 'Un paraguas recoge toda la cascada.'],
      ['Refugio', 'Reloj', 'Un reloj de cuco asoma por la chimenea.'],
      ['Mirador', 'Lupa', 'Una lupa agranda el valle entero.'],
    ],
  ],
  [
    'La biblioteca nocturna',
    [
      ['Vestíbulo', 'Cometa', 'Una cometa se enreda en la lámpara.'],
      ['Mostrador', 'Manzana', 'Una manzana sella los préstamos.'],
      ['Estante', 'Zapato', 'Un zapato separa dos diccionarios.'],
      ['Mesa', 'Mariposa', 'Una mariposa pasa las páginas con las alas.'],
      ['Patio', 'Sombrero', 'Un sombrero flota en la fuente.'],
    ],
  ],
  [
    'La panadería del valle',
    [
      ['Escaparate', 'Ancla', 'Un ancla de azúcar cuelga en el cristal.'],
      ['Caja', 'Nuez', 'Una nuez se abre y suelta monedas.'],
      ['Obrador', 'Bicicleta', 'Una bicicleta amasa al girar los pedales.'],
      ['Horno', 'Tambor', 'Un tambor avisa cuando sale el pan.'],
      ['Despensa', 'Faro', 'Un faro ilumina los sacos de harina.'],
    ],
  ],
  [
    'Turno en el observatorio',
    [
      ['Jardín', 'Concha', 'Una concha recoge la luz de la luna.'],
      ['Pasillo', 'Pluma', 'Una pluma dibuja estrellas en la pared.'],
      ['Archivo', 'Campana', 'Una campana suena al abrir un cajón.'],
      ['Cúpula', 'Llave', 'Una llave gigantesca abre el techo.'],
      ['Telescopio', 'Naranja', 'Una naranja eclipsa la luna en el visor.'],
    ],
  ],
] as const;
export function dailyPalace(round: number, level: number): { title: string; drills: Drill[] } {
  const [title, path] = paths[round % paths.length];
  const count = 3 + Math.min(2, Math.max(0, level));
  const offset = Math.floor(round / paths.length) % path.length;
  const scenes = Array.from({ length: count }, (_, i) => path[(i + offset) % path.length]);
  const shift = 1 + ((round + offset) % (count - 1));
  const correct = scenes.map((_, i) => (i + shift) % count);
  return {
    title,
    drills: [
      { kind: 'series', cards: scenes.map(([p, , scene]) => p + ' · ' + scene) },
      {
        kind: 'build',
        task: 'Los lugares han cambiado de orden. Elige el objeto de cada lugar, de arriba abajo.',
        places: correct.map((i) => scenes[i][0]),
        tiles: [...scenes.map((s) => s[1]), ...['Maleta', 'Pincel'].slice(0, level)],
        correct,
        why: correct.map((i) => scenes[i][0] + ' · ' + scenes[i][1]).join('   →   '),
      },
    ],
  };
}
