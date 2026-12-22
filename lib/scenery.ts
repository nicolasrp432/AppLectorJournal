import type { SerialWorld } from './serials';

// World backdrops are drawn, not photographed. Every shape uses the same light and a few
// tones of the world's own colour, so the route reads as part of the interface.
// Units: the scene is 100 wide and `height` tall. Motifs keep their proportions on any screen.
export type Shape = { d: string; fill?: string; stroke?: string; width?: number; opacity?: number };
export type Backdrop = { sky: [string, string, ...string[]]; shapes: Shape[]; night: boolean };

const n = (v: number) => Math.round(v * 100) / 100;
const disc = (x: number, y: number, r: number, ry = r) =>
  `M${n(x - r)} ${n(y)}a${n(r)} ${n(ry)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(ry)} 0 1 0 ${n(-r * 2)} 0Z`;
const box = (x: number, y: number, w: number, h: number, r = 0) =>
  r
    ? `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}q${r} 0 ${r} ${r}v${n(h - 2 * r)}q0 ${r} ${-r} ${r}h${n(2 * r - w)}q${-r} 0 ${-r} ${-r}v${n(2 * r - h)}q0 ${-r} ${r} ${-r}Z`
    : `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z`;

// A winding margin down one side of the route. The middle always stays clear.
function bank(right: boolean, height: number, base: number, swing: number, phase: number, from = 0, to = height) {
  const edge = right ? 104 : -4;
  const at = (y: number) => {
    const wave = Math.sin(y / 17 + phase) * 0.62 + Math.sin(y / 7.6 + phase * 2.3) * 0.38;
    const ease = Math.min(1, Math.max(0, (y - from) / 26), Math.max(0, (to - y) / 26));
    const x = (base + wave * swing) * Math.sqrt(Math.max(0, ease));
    return right ? 100 - x : x;
  };
  const points: number[][] = [];
  const count = Math.max(4, Math.round((to - from) / 6));
  for (let i = 0; i <= count; i++) {
    const y = from + ((to - from) * i) / count;
    points.push([at(y), y]);
  }
  return `M${edge} ${n(from)}L${n(at(from))} ${n(from)}${smooth(points)}L${edge} ${n(to)}Z`;
}

// Catmull-Rom through the samples, so neighbouring curves share a tangent.
function smooth(points: number[][]) {
  let d = '';
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)} ${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(p2[0] - (p3[0] - p1[0]) / 6)} ${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])} ${n(p2[1])}`;
  }
  return d;
}

type Tree = { trunk: string; dark: string; mid: string; light: string };
const round = (x: number, y: number, s: number, t: Tree): Shape[] => [
  { d: disc(x + 1.4 * s, y + 0.5 * s, 5.2 * s, 1.1 * s), fill: t.dark, opacity: 0.16 },
  { d: `M${n(x - 0.6 * s)} ${n(y)}L${n(x - 0.35 * s)} ${n(y - 7 * s)}h${n(0.8 * s)}L${n(x + 0.7 * s)} ${n(y)}Z`, fill: t.trunk },
  { d: disc(x + 1.7 * s, y - 8.2 * s, 4.1 * s, 3.5 * s), fill: t.dark },
  { d: disc(x - 1.5 * s, y - 9 * s, 4.7 * s, 4.1 * s), fill: t.mid },
  { d: disc(x - 2.4 * s, y - 10.2 * s, 2.7 * s, 2 * s), fill: t.light, opacity: 0.75 },
];
const pine = (x: number, y: number, s: number, t: Tree): Shape[] => [
  { d: disc(x + s, y + 0.3 * s, 4.4 * s, 0.9 * s), fill: t.dark, opacity: 0.18 },
  { d: box(x - 0.45 * s, y - 2 * s, 0.9 * s, 2.2 * s), fill: t.trunk },
  { d: `M${n(x)} ${n(y - 16 * s)}Q${n(x + 2.4 * s)} ${n(y - 10 * s)} ${n(x + 4.8 * s)} ${n(y - 1.6 * s)}Q${n(x)} ${n(y)} ${n(x - 4.8 * s)} ${n(y - 1.6 * s)}Q${n(x - 2.4 * s)} ${n(y - 10 * s)} ${n(x)} ${n(y - 16 * s)}Z`, fill: t.mid },
  { d: `M${n(x)} ${n(y - 16 * s)}Q${n(x + 2.4 * s)} ${n(y - 10 * s)} ${n(x + 4.8 * s)} ${n(y - 1.6 * s)}Q${n(x + 2 * s)} ${n(y - 0.7 * s)} ${n(x + 0.4 * s)} ${n(y - 0.8 * s)}Z`, fill: t.dark, opacity: 0.62 },
];
const house = (x: number, y: number, s: number, wall: string, shade: string, roof: string, glow: string): Shape[] => [
  { d: box(x, y - 6 * s, 8 * s, 6 * s), fill: wall },
  { d: box(x + 5.4 * s, y - 6 * s, 2.6 * s, 6 * s), fill: shade },
  { d: `M${n(x - 0.8 * s)} ${n(y - 6 * s)}L${n(x + 4 * s)} ${n(y - 9.6 * s)}L${n(x + 8.8 * s)} ${n(y - 6 * s)}Z`, fill: roof },
  { d: box(x + 1.5 * s, y - 4.3 * s, 1.5 * s, 1.8 * s, 0.3), fill: glow },
  { d: box(x + 3.7 * s, y - 3 * s, 1.5 * s, 3 * s), fill: shade },
];
const cloud = (x: number, y: number, s: number, fill: string, opacity = 0.8): Shape => ({
  d: `M${n(x)} ${n(y)}q${n(-3 * s)} ${n(-0.3 * s)} ${n(-2.4 * s)} ${n(-2.6 * s)}q${n(0.6 * s)} ${n(-2 * s)} ${n(3.2 * s)} ${n(-1.5 * s)}q${n(1.4 * s)} ${n(-3.4 * s)} ${n(5 * s)} ${n(-2.3 * s)}q${n(2.3 * s)} ${n(0.8 * s)} ${n(2.3 * s)} ${n(2.7 * s)}q${n(3.6 * s)} ${n(-0.4 * s)} ${n(3.4 * s)} ${n(1.9 * s)}q${n(-0.2 * s)} ${n(1.8 * s)} ${n(-2.7 * s)} ${n(1.8 * s)}Z`,
  fill,
  opacity,
});
const ripple = (x: number, y: number, w: number, stroke: string, opacity = 0.7): Shape => ({
  d: `M${n(x)} ${n(y)}q${n(w / 4)} -1.1 ${n(w / 2)} 0t${n(w / 2)} 0`,
  stroke,
  width: 0.45,
  opacity,
});

function coast(h: number): Shape[] {
  const t = { trunk: '#8A6B4E', dark: '#4F8A74', mid: '#7DB594', light: '#B9DDB2' };
  return [
    { d: bank(true, h, 34, 7, 0.4), fill: '#DDEFE6' },
    { d: bank(true, h, 27, 7, 0.7), fill: '#BFE2D8' },
    { d: bank(true, h, 19, 6, 1.1), fill: '#9BD0C6' },
    ...[0.05, 0.13, 0.24, 0.31, 0.42, 0.5, 0.6, 0.68, 0.84, 0.93].map((y, i) =>
      ripple(80 + (i % 3) * 4, h * y, 9 + (i % 2) * 4, '#F6FCF6'),
    ),
    { d: bank(false, h, 21, 6, 2.2), fill: '#EEF1D6' },
    { d: bank(false, h, 14, 5, 2.9), fill: '#DCE8BF' },
    { d: bank(false, h, 8, 4, 3.6), fill: '#C4DAA6' },
    ...house(3, h * 0.105, 1.15, '#FFFBF0', '#E9DEC8', '#E08E66', '#F8D27A'),
    ...house(12, h * 0.122, 0.95, '#FFF7E6', '#E6D8BF', '#CF7750', '#F8D27A'),
    ...round(4, h * 0.3, 1.15, t),
    ...round(12.5, h * 0.318, 0.75, t),
    ...round(5, h * 0.62, 1.3, t),
    ...round(15, h * 0.64, 0.8, t),
    ...round(6, h * 0.9, 1.05, t),
    // The headland and its lamp line up with the light in the discoveries layer.
    { d: `M66 ${n(h * 0.742 + 27)}Q74 ${n(h * 0.742 + 15)} 86 ${n(h * 0.742 + 14)}Q97 ${n(h * 0.742 + 14)} 106 ${n(h * 0.742 + 21)}V${n(h * 0.742 + 34)}Q84 ${n(h * 0.742 + 30)} 66 ${n(h * 0.742 + 27)}Z`, fill: '#A9CDA0' },
    { d: `M74 ${n(h * 0.742 + 27)}Q84 ${n(h * 0.742 + 19)} 106 ${n(h * 0.742 + 24)}V${n(h * 0.742 + 34)}Q88 ${n(h * 0.742 + 31)} 74 ${n(h * 0.742 + 27)}Z`, fill: '#7FB08F' },
    { d: `M82.9 ${n(h * 0.742 + 17)}L84 ${n(h * 0.742 + 2.4)}H88.4L89.5 ${n(h * 0.742 + 17)}Z`, fill: '#FFFBF0' },
    { d: `M86.9 ${n(h * 0.742 + 17)}L86.9 ${n(h * 0.742 + 2.4)}H88.4L89.5 ${n(h * 0.742 + 17)}Z`, fill: '#E4DCCB' },
    { d: box(83.5, h * 0.742 + 6.4, 5.4, 3), fill: '#DE7F58' },
    { d: box(82.9, h * 0.742 + 1.7, 6.6, 1), fill: '#2C5C50' },
    { d: box(84.3, h * 0.742 - 1.7, 3.8, 3.4), fill: '#FFE59A' },
    { d: `M83.5 ${n(h * 0.742 - 1.6)}Q86.2 ${n(h * 0.742 - 5.6)} 88.9 ${n(h * 0.742 - 1.6)}Z`, fill: '#DE7F58' },
    { d: `M75 ${n(h * 0.35)}h12l-2 2.6h-8Z`, fill: '#2C5C50' },
    { d: `M80.6 ${n(h * 0.35 - 0.5)}v-10.6q-4.6 5.4 -5.2 10.6Z`, fill: '#FFFBF0' },
    { d: `M81.4 ${n(h * 0.35 - 0.5)}v-9q4 4.4 4.4 9Z`, fill: '#F0A07A' },
  ];
}

function rail(h: number): Shape[] {
  const t = { trunk: '#82553B', dark: '#BC6B3D', mid: '#DD9560', light: '#F2C08F' };
  const arch = (y: number): Shape[] => [
    { d: `M-2 ${n(y)}H34V${n(y + 17)}H28.5V${n(y + 10)}a4.2 4.2 0 0 0 -8.4 0V${n(y + 17)}H15.6V${n(y + 10)}a4.2 4.2 0 0 0 -8.4 0V${n(y + 17)}H-2Z`, fill: '#D79A6E' },
    { d: box(-2, y - 1, 37.4, 1.7, 0.6), fill: '#B76D41' },
  ];
  return [
    { d: disc(82, h * 0.045, 8), fill: '#FBD9A8', opacity: 0.8 },
    cloud(9, h * 0.075, 1.2, '#FFFDF7'),
    { d: bank(true, h, 25, 8, 0.2), fill: '#FAE5CD' },
    { d: bank(true, h, 16, 7, 1.4), fill: '#F3CDA5' },
    { d: bank(true, h, 9, 5, 2.4), fill: '#E9B184' },
    { d: bank(false, h, 26, 8, 3.1), fill: '#FAE5CD' },
    { d: bank(false, h, 17, 7, 4.3), fill: '#F3CDA5' },
    { d: bank(false, h, 9, 5, 5.2), fill: '#E9B184' },
    ...arch(h * 0.345),
    ...round(92, h * 0.17, 1.05, t),
    ...round(85, h * 0.182, 0.7, t),
    ...round(6, h * 0.2, 0.9, t),
    ...round(93, h * 0.46, 1.2, t),
    ...round(6, h * 0.62, 1.15, t),
    ...round(15, h * 0.634, 0.72, t),
    ...house(82, h * 0.63, 1.2, '#FFF7E9', '#EBD3B5', '#A94F2A', '#FFD98A'),
    // The platform clock hangs from this post once the discovery opens.
    { d: box(84.7, h * 0.783 - 9, 1.6, 31, 0.5), fill: '#8A4A2C' },
    { d: box(78.5, h * 0.783 + 20, 24, 2.4, 0.6), fill: '#C98256' },
    { d: box(78.5, h * 0.783 + 22.4, 24, 6), fill: '#DDA276' },
    ...round(8, h * 0.89, 1.2, t),
  ];
}

function forest(h: number): Shape[] {
  const far = { trunk: '#77906F', dark: '#8FC0A2', mid: '#B4D9BC', light: '#D3EBD0' };
  const near = { trunk: '#5E6F4E', dark: '#3B8068', mid: '#6DAF8E', light: '#A8D6B0' };
  const row = (y: number, right: boolean): Shape[] => {
    const x = (v: number) => (right ? 100 - v : v);
    return [
      ...pine(x(19), h * y, 0.95, far),
      ...pine(x(12), h * y + 3, 1.15, far),
      ...pine(x(3), h * y + 5, 1.45, near),
      ...pine(x(11), h * y + 9, 0.95, near),
    ];
  };
  return [
    { d: bank(true, h, 26, 7, 1.2), fill: '#E2F0DE' },
    { d: bank(true, h, 16, 6, 2.2), fill: '#CBE4CA' },
    { d: bank(false, h, 26, 7, 4.1), fill: '#E2F0DE' },
    { d: bank(false, h, 16, 6, 5), fill: '#CBE4CA' },
    ...row(0.09, true),
    ...row(0.27, false),
    ...row(0.4, true),
    // A single fall and its pool. The dragonfly rests over the water.
    { d: `M-2 ${n(h * 0.44)}H13Q15 ${n(h * 0.46)} 13.5 ${n(h * 0.5)}H-2Z`, fill: '#A9C9AE' },
    { d: `M3 ${n(h * 0.44)}H10L11 ${n(h * 0.512)}H2.4Z`, fill: '#C9EDEA' },
    { d: `M5 ${n(h * 0.445)}V${n(h * 0.505)}M7.8 ${n(h * 0.45)}V${n(h * 0.5)}`, stroke: '#FFFFFF', width: 0.5, opacity: 0.8 },
    { d: disc(9, h * 0.515, 16, 4.6), fill: '#A7DBD6' },
    { d: disc(8, h * 0.514, 11, 2.8), fill: '#C9EDEA' },
    ...row(0.61, true),
    ...row(0.72, false),
    { d: `M70 ${n(h * 0.891 + 13)}V${n(h * 0.891 - 1)}a11.7 12 0 0 1 23.4 0V${n(h * 0.891 + 13)}H88V${n(h * 0.891)}a6.3 6.8 0 0 0 -12.6 0V${n(h * 0.891 + 13)}Z`, fill: '#C3CDB8' },
    { d: `M88 ${n(h * 0.891 + 13)}V${n(h * 0.891)}a6.3 6.8 0 0 0 -4 -6.3l5 -4.4a12 12 0 0 1 4.4 9.7V${n(h * 0.891 + 13)}Z`, fill: '#A2B29D' },
    ...row(0.92, false),
  ];
}

function library(h: number): Shape[] {
  const spines = ['#B892CF', '#8E6AA8', '#E3B565', '#D3BCE2', '#A9739B', '#F0D9A4'];
  const shelf = (x: number, y: number, w: number): Shape[] => {
    const out: Shape[] = [{ d: box(x, y - 13, w, 14.6, 1), fill: '#DCCBE9' }];
    let at = x + 1.4;
    for (let i = 0; at < x + w - 2.6; i++) {
      const wide = 1.7 + ((i * 7 + Math.round(y)) % 3) * 0.5;
      const tall = 7.6 + ((i * 5 + Math.round(y)) % 4) * 1.05;
      out.push({ d: box(at, y - tall, wide, tall, 0.3), fill: spines[(i * 5 + Math.round(y)) % 6] });
      at += wide + 0.35;
    }
    out.push({ d: box(x - 0.8, y, w + 1.6, 1.6, 0.4), fill: '#A884BE' });
    return out;
  };
  const window = (x: number, y: number, s: number): Shape[] => [
    { d: `M${x} ${n(y)}v${-13 * s}a${6.5 * s} ${7 * s} 0 0 1 ${13 * s} 0v${13 * s}Z`, fill: '#CDB5DE' },
    { d: `M${x + 1.2 * s} ${n(y - 1.2 * s)}v${-11.8 * s}a${5.3 * s} ${5.7 * s} 0 0 1 ${10.6 * s} 0v${11.8 * s}Z`, fill: '#FDEFC9' },
    { d: `M${x + 6.5 * s} ${n(y - 1.2 * s)}V${n(y - 18.6 * s)}M${x + 1.2 * s} ${n(y - 9 * s)}h${10.6 * s}`, stroke: '#CDB5DE', width: 0.7 * s },
  ];
  return [
    { d: bank(true, h, 23, 5, 0.9), fill: '#F0E8F6' },
    { d: bank(false, h, 23, 5, 3.4), fill: '#F0E8F6' },
    ...window(4, h * 0.11, 1.05),
    ...window(83, h * 0.13, 0.95),
    ...shelf(-3, h * 0.27, 21),
    ...shelf(-3, h * 0.27 + 15.6, 21),
    ...shelf(84, h * 0.36, 20),
    ...shelf(84, h * 0.36 + 15.6, 20),
    ...window(3, h * 0.52, 1.1),
    ...shelf(-3, h * 0.64, 19),
    ...shelf(85, h * 0.6, 19),
    ...shelf(85, h * 0.6 + 15.6, 19),
    ...window(84, h * 0.83, 1.05),
    ...shelf(-3, h * 0.79, 20),
    ...shelf(-3, h * 0.79 + 15.6, 20),
    ...shelf(84, h * 0.955, 20),
  ];
}

function valley(h: number): Shape[] {
  const t = { trunk: '#8A6B4E', dark: '#5E9A6C', mid: '#93C587', light: '#CBE5AC' };
  const river = `M62 0C78 ${n(h * 0.1)} 88 ${n(h * 0.2)} 80 ${n(h * 0.33)}S104 ${n(h * 0.52)} 88 ${n(h * 0.66)}S94 ${n(h * 0.86)} 84 ${n(h)}`;
  return [
    { d: bank(false, h, 25, 7, 0.6), fill: '#EBF2D6' },
    { d: bank(false, h, 15, 6, 1.6), fill: '#D6E8B8' },
    { d: bank(true, h, 27, 6, 2.6), fill: '#EBF2D6' },
    { d: river, stroke: '#C4E4E8', width: 11 },
    { d: river, stroke: '#A3D3DB', width: 6 },
    { d: bank(true, h, 9, 5, 4.4), fill: '#D6E8B8' },
    ...house(3, h * 0.15, 1.35, '#FFF9EB', '#EADCC2', '#E08E66', '#FFD884'),
    ...round(18, h * 0.165, 0.7, t),
    ...round(93, h * 0.23, 1.1, t),
    ...house(2, h * 0.4, 1.05, '#FFF4DD', '#E8D5B4', '#6FA6A0', '#FFD884'),
    ...round(93, h * 0.6, 1, t),
    ...round(5, h * 0.63, 1.3, t),
    ...round(15, h * 0.645, 0.8, t),
    ...house(5, h * 0.93, 1.25, '#FFF9EB', '#EADCC2', '#CF7750', '#FFD884'),
    ...house(18, h * 0.945, 0.95, '#FFF4DD', '#E8D5B4', '#6FA6A0', '#FFD884'),
    ...round(94, h * 0.92, 1.15, t),
  ];
}

function night(h: number): Shape[] {
  const stars: Shape[] = Array.from({ length: 58 }, (_, i) => ({
    d: disc((i * 37.7) % 100, h * (((i * 61.3) % 74) / 100), 0.22 + (i % 4) * 0.13),
    fill: i % 7 === 0 ? '#FFE3A1' : '#DCE6FF',
    opacity: 0.35 + (i % 5) * 0.13,
  }));
  const ridge = (y: number, tall: number, phase: number, fill: string): Shape => {
    const points: number[][] = [];
    for (let x = -4; x <= 104; x += 6)
      points.push([x, y - tall * (0.5 + 0.34 * Math.sin(x / 11 + phase) + 0.16 * Math.sin(x / 4.7 + phase * 3))]);
    const d = `M-4 ${n(h + 2)}L-4 ${n(points[0][1])}${smooth(points)}`;
    return { d: d + `V${n(h + 2)}Z`, fill };
  };
  const y = h * 0.86;
  return [
    ...stars,
    { d: disc(17, h * 0.06, 6), fill: '#F4E7C5' },
    { d: disc(19.6, h * 0.056, 5.2), fill: '#13224A' },
    ridge(h * 0.77, 15, 0.4, '#24376F'),
    ridge(h * 0.83, 13, 2, '#1D2D5E'),
    ridge(h * 0.9, 9, 3.3, '#17254F'),
    { d: box(76, y - 7, 17, 9), fill: '#C9D3EE' },
    { d: box(87.5, y - 7, 5.5, 9), fill: '#9FAED6' },
    { d: `M75 ${n(y - 7)}a9.5 9.5 0 0 1 19 0Z`, fill: '#EEF2FC' },
    { d: `M86 ${n(y - 16.3)}a9.5 9.5 0 0 1 8 9.3h-6.4Z`, fill: '#B9C6E6' },
    { d: `M82 ${n(y - 7)}L79.4 ${n(y - 14.7)}L82.8 ${n(y - 16.2)}L86 ${n(y - 7)}Z`, fill: '#22356B' },
    { d: box(83, y - 4, 3, 6, 0.6), fill: '#FFD983' },
  ];
}

const skies: Record<SerialWorld, Backdrop['sky']> = {
  1: ['#F9F8F2', '#FBF4E2', '#FAF3DE', '#F9F8F2'],
  2: ['#F9F8F2', '#FCF1E2', '#FBEAD8', '#F9F8F2'],
  3: ['#F9F8F2', '#F1F6EA', '#EBF4E6', '#F9F8F2'],
  4: ['#F9F8F2', '#F8F3FA', '#F5EFF9', '#F9F8F2'],
  5: ['#F9F8F2', '#F8F6E6', '#F5F5E1', '#F9F8F2'],
  6: ['#0F1B3B', '#152550', '#24396F', '#2F4682'],
};
const draw = { 1: coast, 2: rail, 3: forest, 4: library, 5: valley, 6: night };
export function backdrop(world: SerialWorld, height: number, paper = '#F9F8F2'): Backdrop {
  const [, a, b] = skies[world];
  return {
    // Daylight scenes start and end on the reader's chosen paper, without a frame.
    sky: world === 6 ? skies[6] : [paper, a, b as string, paper],
    shapes: draw[world](Math.max(150, height)),
    night: world === 6,
  };
}
