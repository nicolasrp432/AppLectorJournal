import type { CoastGame } from './coastGames';
import type { ExtraWorld } from './worlds';
type AtlasWorld = 1 | ExtraWorld;
export type Point = { x: number; y: number };
export type Bend = [Point, Point, Point, Point];
// Landmarks are tied to the plate. A resize or another visit must never shuffle a reader's map.
const trail = [
  [0.44, 0],
  [0.65, 1.05],
  [0.36, 2.38],
  [0.23, 3.35],
  [0.55, 4.16],
  [0.53, 5.25],
  [0.29, 6.53],
  [0.49, 7.44],
  [0.69, 8.52],
  [0.44, 9.82],
  [0.31, 10.8],
  [0.58, 11.86],
];
const bends = [
  [0.39, 0.71],
  [0.7, 0.47],
  [0.16, 0.19],
  [0.32, 0.56],
  [0.54, 0.75],
  [0.24, 0.36],
  [0.24, 0.46],
  [0.51, 0.79],
  [0.61, 0.39],
  [0.49, 0.18],
  [0.43, 0.57],
];
export const branches = [
  { game: 'tray', name: 'La bandeja', icon: 'boat-outline', from: 1, x: 0.2 },
  { game: 'radar', name: 'Radar del puerto', icon: 'radio-outline', from: 5, x: 0.8 },
] as const;
export type Detour = CoastGame | 'intruder' | 'switch';
export type Discoveries = Partial<Record<Detour, number>>;

export function isDetour(key: string): key is Detour {
  return key === 'tray' || key === 'radar' || key === 'switch' || key === 'intruder';
}
export const chapters: Record<AtlasWorld, string[]> = {
  1: ['El puerto', 'La cala', 'El faro'],
  2: ['El andén', 'La travesía', 'Destino'],
  3: ['El claro', 'La cascada', 'La señal'],
  4: ['El vestíbulo', 'El archivo', 'El puente'],
  6: ['El relevo', 'La cúpula', 'El informe'],
};
const tracks: Record<AtlasWorld, number[][]> = {
  1: trail,
  2: [
    [0.52, 0],
    [0.71, 1.02],
    [0.59, 2.38],
    [0.28, 3.32],
    [0.36, 4.52],
    [0.68, 5.46],
    [0.72, 6.42],
    [0.4, 7.53],
    [0.28, 8.85],
    [0.53, 9.78],
    [0.69, 10.72],
    [0.48, 11.86],
  ],
  3: [
    [0.56, 0],
    [0.36, 0.98],
    [0.27, 2.19],
    [0.48, 3.45],
    [0.72, 4.28],
    [0.48, 5.46],
    [0.62, 6.4],
    [0.72, 7.72],
    [0.44, 8.7],
    [0.31, 9.62],
    [0.54, 10.72],
    [0.5, 11.9],
  ],
  4: [
    [0.5, 0],
    [0.7, 1],
    [0.48, 2],
    [0.29, 3.1],
    [0.29, 4.42],
    [0.55, 5.4],
    [0.7, 6.38],
    [0.7, 7.72],
    [0.48, 8.7],
    [0.3, 9.72],
    [0.52, 10.76],
    [0.52, 11.98],
  ],
  6: [
    [0.59, 0],
    [0.73, 1.1],
    [0.43, 2.04],
    [0.23, 3.19],
    [0.42, 4.56],
    [0.74, 5.44],
    [0.54, 6.58],
    [0.72, 7.89],
    [0.28, 8.88],
    [0.48, 9.8],
    [0.23, 10.83],
    [0.44, 12],
  ],
};
const control: Record<1 | 2 | 3, number[][]> = {
  1: bends,
  2: [
    [0.65, 0.72],
    [0.74, 0.72],
    [0.46, 0.28],
    [0.19, 0.25],
    [0.47, 0.65],
    [0.74, 0.78],
    [0.64, 0.52],
    [0.24, 0.23],
    [0.33, 0.4],
    [0.66, 0.72],
    [0.68, 0.56],
  ],
  3: [
    [0.63, 0.43],
    [0.38, 0.16],
    [0.52, 0.25],
    [0.62, 0.73],
    [0.78, 0.41],
    [0.57, 0.79],
    [0.5, 0.75],
    [0.79, 0.41],
    [0.47, 0.19],
    [0.25, 0.68],
    [0.43, 0.57],
  ],
};
const games = {
  tray: branches[0],
  radar: branches[1],
  intruder: { game: 'intruder', name: 'El intruso', icon: 'finger-print-outline' },
  switch: { game: 'switch', name: 'Cambio de regla', icon: 'swap-horizontal-outline' },
} as const;
const paths = {
  1: branches,
  2: [
    { ...games.switch, from: 1, x: 0.2 },
    { ...games.intruder, from: 7, x: 0.8 },
  ],
  3: [
    { ...games.switch, from: 1, x: 0.8 },
    { ...games.radar, from: 6, x: 0.2 },
  ],
  4: [
    { ...games.intruder, from: 3, x: 0.8 },
    { ...games.tray, from: 6, x: 0.2 },
  ],
  6: [
    { ...games.intruder, from: 3, x: 0.8 },
    { ...games.switch, from: 6, x: 0.2 },
  ],
};
export function harborLayout(width: number, height: number, world: AtlasWorld = 1) {
  const pitch = Math.max(108, Math.min(177, width * 0.22), Math.min(172, height * 0.215));
  const pad = Math.max(79, pitch * 0.65);
  const points = tracks[world].map(([x, y]) => ({ x: x * width, y: y * pitch + pad }));
  const total = points[points.length - 1].y + pad * 1.6;
  const curves = points.slice(0, -1).map((_, i): Bend => {
    const [x1, x2] = world === 4 || world === 6 ? [0, 0] : control[world][i];
    const a = points[i],
      b = points[i + 1],
      dy = b.y - a.y;
    return [a, { x: width * x1, y: a.y + dy * 0.57 }, { x: width * x2, y: b.y - dy * 0.61 }, b];
  });
  const extras = paths[world].map((branch) => {
    const { from, x } = branch;
    const a = points[from],
      b = points[from + 1];
    const p = { x: x * width, y: (a.y + b.y) * 0.5 };
    return {
      ...branch,
      ...p,
      d: `M${a.x} ${a.y} C${a.x} ${p.y} ${p.x} ${a.y} ${p.x} ${p.y} Q${p.x} ${b.y} ${b.x} ${b.y}`,
    };
  });
  return { points, curves, extras, total };
}
const mix = (a: Point, b: Point, t: number) => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});
// De Casteljau gives the moving guide and the ink exactly the same endpoint.
export function trace([a, b, c, d]: Bend, t = 1, world: AtlasWorld = 1) {
  if (world === 6 || (world === 4 && a.x === d.x)) {
    const tip = mix(a, d, t);
    return { tip, d: 'M' + a.x + ' ' + a.y + ' L' + tip.x + ' ' + tip.y };
  }
  // Follow each landing by distance, keeping the travelling marker on the staircase.
  if (world === 4) {
    const steps = 5;
    const dx = (d.x - a.x) / steps,
      dy = (d.y - a.y) / steps;
    let left = t * (Math.abs(d.x - a.x) + d.y - a.y);
    let tip = a,
      path = 'M' + a.x + ' ' + a.y;
    for (let i = 0; i < steps; i++) {
      for (const to of [
        { x: a.x + i * dx, y: a.y + (i + 0.5) * dy },
        { x: a.x + (i + 1) * dx, y: a.y + (i + 0.5) * dy },
        { x: a.x + (i + 1) * dx, y: a.y + (i + 1) * dy },
      ]) {
        const distance = Math.hypot(to.x - tip.x, to.y - tip.y);
        tip = mix(tip, to, Math.min(1, left / distance));
        path += ' L' + tip.x + ' ' + tip.y;
        left -= distance;
        if (left <= 0) return { tip, d: path };
      }
    }
    return { tip, d: path };
  }

  const ab = mix(a, b, t),
    bc = mix(b, c, t),
    cd = mix(c, d, t);
  const left = mix(ab, bc, t),
    right = mix(bc, cd, t),
    tip = mix(left, right, t);
  return {
    tip,
    d: `M${a.x} ${a.y} C${ab.x} ${ab.y} ${left.x} ${left.y} ${tip.x} ${tip.y}`,
  };
}
export function cameraY(y: number, height: number, total: number) {
  return Math.max(0, Math.min(total - height, y - height * 0.36));
}
