import { shuffled } from './warmups';

export type CoastGame = 'tray' | 'radar';
export const levels = [
  { objects: 3, options: 3, signals: 6, targets: 1 },
  { objects: 5, options: 4, signals: 9, targets: 2 },
  { objects: 6, options: 5, signals: 12, targets: 3 },
  { objects: 8, options: 6, signals: 15, targets: 3 },
  // `watch` is how long the tray or the model stays in view, in seconds.
  { objects: 8, options: 6, signals: 16, targets: 4, watch: { tray: 9, radar: 5 } },
  { objects: 9, options: 8, signals: 20, targets: 4, watch: { tray: 9, radar: 7 } },
] as {
  objects: number;
  options: number;
  signals: number;
  targets: number;
  watch?: Record<CoastGame, number>;
}[];
export const series = (level: number) =>
  level < 5 ? { rounds: 3, required: 2 } : { rounds: 4, required: 3 };
// At the last level two objects leave the tray, and the radar follows two flags at once.
const pairs = (level: number) => (level === 6 ? 2 : 1);

export const cargo = [
  ['Llave', 'key', '#995307'],
  ['Barco', 'boat', '#17666C'],
  ['Brújula', 'compass', '#AB4326'],
  ['Pez', 'fish', '#245A83'],
  ['Mapa', 'map', '#56652A'],
  ['Cámara', 'camera', '#6D4765'],
  ['Hoja', 'leaf', '#17664C'],
  ['Carta', 'mail', '#AF4927'],
  ['Taza', 'cafe', '#6E4835'],
  ['Linterna', 'flashlight', '#995307'],
  ['Reloj', 'watch', '#235572'],
  ['Libro', 'book', '#743B50'],
  ['Paraguas', 'umbrella', '#2A5C8A'],
  ['Campana', 'notifications', '#8A5A06'],
  ['Estrella', 'star', '#A8481F'],
  ['Maleta', 'briefcase', '#5B4A8A'],
  ['Regalo', 'gift', '#A0385C'],
  ['Flor', 'flower', '#7A3E86'],
] as const;

export type Round = {
  game: CoastGame;
  // Tray indices refer to cargo; radar values encode a pennant and a berth.
  model: number[];
  // What is left on the tray, in the order it is shown. From level five it moves around.
  rest: number[];
  choices: number[];
  answers: number[];
};

export function describeSignal(value: number, level: number) {
  const shape = value & 1 ? 'con muesca' : 'rectangular';
  const mark = value & 2 ? 'rombo' : 'círculo';
  const prefix = level >= 3 ? (value & 8 ? 'BA' : 'AB') : '';
  const band = level >= 4 ? (value & 16 ? 'con franja' : 'sin franja') : '';
  const code = level === 1 ? '' : prefix + (value & 4 ? '21' : '12');
  return { shape, mark, code, band, name: [shape, mark, band, code].filter(Boolean).join(', ') };
}

export function coastRound(game: CoastGame, level: number, random = Math.random): Round {
  const settings = levels[level - 1];
  if (!settings) throw new RangeError('Nivel costero desconocido');
  const shuffle = (items: number[]) => shuffled(items.length, random).map((i) => items[i]);
  if (game === 'tray') {
    const pool = shuffled(cargo.length, random);
    const model = pool.slice(0, settings.objects);
    const first = Math.floor(random() * model.length);
    const missing = Array.from(
      { length: pairs(level) },
      (_, i) => model[(first + i * 4) % model.length],
    );
    // Do not offer anything still visible on the tray.
    const choices = shuffle([
      ...missing,
      ...pool.slice(model.length, model.length + settings.options - missing.length),
    ]);
    const stay = model.filter((item) => !missing.includes(item));
    const rest = level < 5 ? model : shuffle(stay);
    const answers = missing.map((item) => choices.indexOf(item)).sort((a, b) => a - b);
    return { game, model, rest, choices, answers };
  }

  // Each added bit introduces a new distinction. Include near matches
  // differing in exactly one detail, even when the shuffle repeats.
  const bits = Math.min(5, level + 1);
  const target = Math.floor(random() * 2 ** bits);
  // The second flag differs from the first in two details, so neither is a near match of the other.
  const model = pairs(level) === 1 ? [target] : [target, target ^ 5];
  const close = [
    ...new Set(model.flatMap((t) => Array.from({ length: bits }, (_, i) => t ^ (1 << i)))),
  ];
  const others = shuffled(2 ** bits, random).filter(
    (v) => !model.includes(v) && !close.includes(v),
  );
  const choices = Array.from({ length: settings.targets }, (_, i) => model[i % model.length]);
  choices.push(...close);
  if (level >= 4) choices.push(...shuffle(close));
  choices.push(...others);
  while (choices.length < settings.signals) choices.push(...close);
  const grid = shuffle(choices.slice(0, settings.signals));
  const answers = grid.flatMap((item, index) => (model.includes(item) ? [index] : []));
  return { game, model, rest: [], choices: grid, answers };
}

export function toggleChoice(round: Round, selected: number[], index: number) {
  if (round.choices[index] === undefined) return selected;
  if (selected.includes(index)) return selected.filter((item) => item !== index);
  if (round.answers.length === 1) return [index];
  return selected.length < round.answers.length ? [...selected, index] : selected;
}

export function isCorrect(round: Round, selected: number[]) {
  return (
    selected.length === round.answers.length && round.answers.every((i) => selected.includes(i))
  );
}
