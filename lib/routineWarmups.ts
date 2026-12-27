import { asLocalDate } from './activity';
import { shuffled } from './warmups';

// The app sets the plan, not the reader. It is tied to the weekday, so every
// exercise comes back on known days and its mark can be compared.
export type WarmId = 'grid' | 'flash' | 'hunt';
export type Warm = { id: WarmId; rung: number; mark: number };
export const warmups: Record<WarmId, { name: string }> = {
  grid: { name: 'Tabla de números' },
  flash: { name: 'Frases fugaces' },
  hunt: { name: 'Caza la palabra' },
};
const plan: WarmId[] = ['flash', 'grid', 'flash', 'hunt', 'grid', 'flash', 'hunt']; // from Sunday
export const warmupOn = (day: number) => plan[asLocalDate(day).getDay()];

type Logged = { warmup?: Warm };
export const marksOf = (log: Logged[], id: WarmId) =>
  log.flatMap((e) => (e.warmup?.id === id ? [e.warmup] : []));
// Every mark is a time, so lower is better. Only equal boards are compared.
export function compare(log: Logged[], now: Warm) {
  const past = marksOf(log, now.id).filter((w) => w.rung === now.rung);
  if (!past.length) return undefined;
  const last = past[past.length - 1].mark;
  const best = Math.min(...past.map((w) => w.mark));
  return { last, best, record: now.mark < best };
}

// Flash phrases: two right in a row shorten the glance, one miss lengthens it.
export const exposures = [600, 500, 400, 320, 260, 210, 170, 140, 110];
export const flashRounds = 10;
export type Flash = { level: number; streak: number };
export function flashStart(log: Logged[]): Flash {
  const last = marksOf(log, 'flash').pop();
  const level = last ? exposures.indexOf(Math.round(last.mark * 1000)) : 2;
  // One step easier than last time, to warm up before trying to beat it.
  return { level: Math.max(0, level - (last ? 1 : 0)), streak: 0 };
}
export function flashNext({ level, streak }: Flash, right: boolean): Flash {
  if (!right) return { level: Math.max(0, level - 1), streak: 0 };
  return streak
    ? { level: Math.min(exposures.length - 1, level + 1), streak: 0 }
    : { level, streak: 1 };
}
const phrases = [
  ['bajo la puerta', 'sobre la puerta', 'bajo la cuerda'],
  ['una carta larga', 'una carta amarga', 'una manta larga'],
  ['cerca del río', 'cerca del frío', 'dentro del río'],
  ['la casa vacía', 'la caja vacía', 'la casa sombría'],
  ['tres pasos atrás', 'tres casos más', 'dos pasos atrás'],
  ['el tren nocturno', 'el turno nocturno', 'el tren moderno'],
  ['luz en la cocina', 'luz en la colina', 'voz en la cocina'],
  ['un viejo reloj', 'un nuevo reloj', 'un viejo farol'],
  ['antes de cenar', 'antes de cerrar', 'después de cenar'],
  ['la primera nota', 'la primera bota', 'la primavera rota'],
  ['un barco lento', 'un banco lento', 'un barco hambriento'],
  ['sin hacer ruido', 'sin hacer nido', 'sin haber ido'],
  ['la mesa redonda', 'la mesa profunda', 'la misa redonda'],
  ['pan recién hecho', 'plan recién hecho', 'pan bien hecho'],
  ['camino del mar', 'camino del bar', 'casino del mar'],
  ['una noche clara', 'una noche rara', 'una leche clara'],
  ['nadie contestó', 'nadie contó', 'alguien contestó'],
  ['la calle mojada', 'la calle morada', 'la valla mojada'],
  ['llegó sin avisar', 'llegó sin pisar', 'volvió sin avisar'],
  ['un sobre cerrado', 'un cofre cerrado', 'un sobre cercano'],
  ['hojas de otoño', 'ojos de otoño', 'hojas de antaño'],
  ['miró al techo', 'miró al pecho', 'subió al techo'],
  ['el último vagón', 'el último balcón', 'el único vagón'],
  ['silencio total', 'silencio mental', 'servicio total'],
];
export function flashSet(random = Math.random) {
  return shuffled(phrases.length, random)
    .slice(0, flashRounds)
    .map((i) => {
      const options = shuffled(3, random).map((n) => phrases[i][n]);
      return { target: options[Math.floor(random() * 3)], options };
    });
}

// Word hunt: the boards grow after every third day of this exercise.
export const huntRounds = 6;
export const huntPenalty = 2; // seconds per wrong tap, so guessing never pays
export const huntSizes = [12, 16, 20];
export const huntRung = (log: Logged[]) =>
  Math.min(huntSizes.length - 1, Math.floor(marksOf(log, 'hunt').length / 3));
const families = [
  'casa cama capa caja cara cala caza cana copa cosa cera cima cuna cena',
  'puerto puerta puesto puente fuerte suerte muerte cuerpo cuerda cuerno huerto fuente puesta pueblo',
  'mesa misa meta mapa masa musa moza maza mina mora mira mula muda moda',
  'perro perra pero pera cerro ferro hierro berro forro carro barro burro tarro corro',
  'libro libre labio litro lirio liebre fibra cobre sobre sabre logro liso lobo lazo',
  'viento ciento cuento cuenta venta vientre siento lento tiempo tienda viendo aliento diente',
  'camino casino cansino vecino molino pepino cocina comino destino camión salina padrino',
  'mirada morada parada marcada pisada manada espada posada rosada minada mirar llamada',
].map((f) => f.split(' '));
export function huntSet(rung: number, random = Math.random) {
  return shuffled(families.length, random)
    .slice(0, huntRounds)
    .map((f) => {
      const near = shuffled(families[f].length, random).map((i) => families[f][i]);
      const rest = families.filter((_, i) => i !== f).flat();
      const far = shuffled(rest.length, random).map((i) => rest[i]);
      const words = [...near.slice(0, 11), ...far].slice(0, huntSizes[rung]);
      return { target: words[0], words: shuffled(words.length, random).map((i) => words[i]) };
    });
}
