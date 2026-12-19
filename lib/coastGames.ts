import { shuffled } from './warmups';

export type CoastGame = 'tray' | 'radar';
export const levels = [
  { objects: 3, options: 3, signals: 6, targets: 1 },
  { objects: 5, options: 4, signals: 9, targets: 2 },
  { objects: 6, options: 5, signals: 12, targets: 3 },
];
export const rounds = 3;
export const required = 2;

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
] as const;

export type Round = {
  game: CoastGame;
  // Tray indices refer to cargo; radar values encode a pennant and a berth.
  model: number[];
  choices: number[];
  answers: number[];
};

export function describeSignal(value: number, level: number) {
  const shape = value & 1 ? 'con muesca' : 'rectangular';
  const mark = value & 2 ? 'rombo' : 'círculo';
  const prefix = level === 3 ? (value & 8 ? 'BA' : 'AB') : '';
  const code = level === 1 ? '' : prefix + (value & 4 ? '21' : '12');
  return { shape, mark, code, name: [shape, mark, code].filter(Boolean).join(', ') };
}

export function coastRound(game: CoastGame, level: number, random = Math.random): Round {
  const settings = levels[level - 1];
  if (!settings) throw new RangeError('Nivel costero desconocido');
  const shuffle = (items: number[]) => shuffled(items.length, random).map((i) => items[i]);
  if (game === 'tray') {
    const pool = shuffled(cargo.length, random);
    const model = pool.slice(0, settings.objects);
    const missing = model[Math.floor(random() * model.length)];
    // Do not offer anything still visible on the tray.
    const choices = shuffle([
      missing,
      ...pool.slice(model.length, model.length + settings.options - 1),
    ]);
    return { game, model, choices, answers: [choices.indexOf(missing)] };
  }

  // Each added bit introduces a new distinction. Include near matches
  // differing in exactly one detail, even when the shuffle repeats.
  const bits = level + 1;
  const target = Math.floor(random() * 2 ** bits);
  const close = Array.from({ length: bits }, (_, i) => target ^ (1 << i));
  const others = shuffled(2 ** bits, random).filter((v) => v !== target && !close.includes(v));
  const choices = Array<number>(settings.targets).fill(target);
  choices.push(...close, ...others);
  while (choices.length < settings.signals) choices.push(...close);
  const grid = shuffle(choices.slice(0, settings.signals));
  const answers = grid.flatMap((item, index) => (item === target ? [index] : []));
  return { game, model: [target], choices: grid, answers };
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
