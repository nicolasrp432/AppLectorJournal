import {
  attentionRound,
  ringParts,
  directionComparison,
  baseline,
  diagnostics,
  ladder,
  mergeAttempts,
  sequence,
  sizesFor,
  stageAt,
  todayPlan,
  validTiming,
  type Attempt,
} from '../training';
import { frame, wordList } from '../readingModes';
import { readings } from '../practice';

const first: Attempt = {
  kind: 'schulte',
  at: 10,
  size: 3,
  direction: 0,
  errors: 0,
  seconds: 10.1,
  guided: true,
};
describe('Ruta de práctica', () => {
  it('exige precisión consecutiva y aplica un margen del 10 % al centésimo', () => {
    expect(ladder([first]).goal).toBe(11.11);
    expect(ladder([first, { ...first, seconds: 11.11 }]).stage).toBe(1);
    expect(ladder([first, { ...first, seconds: 11.12 }]).stage).toBe(0);
    expect(ladder([first, { ...first, errors: 1 }, first]).stage).toBe(0);
    expect(ladder([first, { ...first, guided: false }]).stage).toBe(0);
    expect(ladder([first, { ...first, direction: 1 }]).stage).toBe(0);
  });
  it('permite completar los 15 retos y cambia de orden sin duplicar casillas', () => {
    const log: Attempt[] = [];
    for (let stage = 0; stage < 15; stage++) {
      const { size, direction } = stageAt(stage);
      const order = sequence(size, direction);
      expect([...order].sort((a, b) => a - b)).toEqual(
        Array.from({ length: size * size }, (_, i) => i + 1),
      );
      for (let j = 0; j < 2; j++) log.push({ ...first, size, direction, at: log.length + 1 });
      expect(ladder(log).stage).toBe(stage + 1);
    }
    expect(sequence(3, 2)).toEqual([1, 9, 2, 8, 3, 7, 4, 6, 5]);
    expect(sizesFor(320)).toEqual([3, 4, 5]);
    expect(sizesFor(375)).toEqual([3, 4, 5, 6]);
    expect(sizesFor(390)).toEqual([3, 4, 5, 6, 7]);
  });
  it('muestra exactamente un objetivo en el borde y una única coincidencia entre figuras', () => {
    for (const center of [false, true])
      for (const level of [0, 1, 2])
        for (let i = 0; i < 30; i++) {
          const r = attentionRound(level, center);
          expect(r.shapes.filter((n) => n === r.symbol)).toHaveLength(1);
          expect(r.shapes[r.index]).toBe(r.symbol);
          expect(r.shapes.length).toBe(center ? 8 : [6, 16, 25][level]);
          expect(r.middle).toBeLessThan(2);
        }
  });
  it('no omite palabras ni cambia el tiempo base por palabra al agrupar', () => {
    expect(frame(['un', 'dos', 'tres'], 0, 'guide', 120, 5, 3).delay).toBe(1500);
    for (const r of readings)
      for (const span of [1, 2, 3, 4]) {
        const words = wordList(r.text);
        const seen: string[] = [];
        for (let i = 0; i < words.length; ) {
          const f = frame(words, i, 'guide', 180, 11, span);
          expect(f.highlight).toBe(i);
          expect(f.next).toBeLessThanOrEqual(f.end);
          expect(f.previous).toBe(Math.max(0, i - span));
          expect(f.next).toBeGreaterThan(i);
          seen.push(...words.slice(i, f.next));
          i = f.next;
        }
        expect(seen).toEqual(words);
      }
  });
  it('separa el ritmo medido de la comprensión y adapta la siguiente práctica', () => {
    expect(todayPlan([], 10).id).toBe('baseline');
    for (const [index, d] of diagnostics.entries()) {
      expect(baseline(index, 60, 2).ppm).toBe(wordList(d.text).length);
      expect(validTiming(index, 7)).toBe(false);
      expect(validTiming(index, 60)).toBe(true);
      expect(validTiming(index, 1801)).toBe(false);
      const test = { ...baseline(index, 60, 3), at: 1 };
      expect(todayPlan([test], 100).span).toBe(2);
      expect(todayPlan([{ ...test, hits: 1 }], 100).span).toBe(1);
      expect(todayPlan([test], 8 * 86400000).id).toBe('baseline');
      expect(todayPlan([test, { ...first, errors: 2 }], 100).id).toBe('shapes');
      expect(
        todayPlan(
          [
            test,
            { kind: 'attention', mode: 'center', at: 20, level: 2, hits: 2, total: 5, centers: 4 },
          ],
          100,
        ).id,
      ).toBe('center');
    }
  });
  it('reconstruye la ruta al juntar dos dispositivos sin duplicar marcas', () => {
    const a = [first],
      b = [{ ...first, at: 30 }, first];
    const merged = mergeAttempts(a, b);
    expect(merged.map((r) => r.at)).toEqual([10, 30]);
    expect(mergeAttempts(b, a)).toEqual(merged);
    expect(mergeAttempts(merged, b)).toEqual(merged);
    expect(ladder(merged).stage).toBe(1);
  });
});

it('compara medianas de tres rondas limpias de igual tamaño, por dirección', () => {
  const rows: Attempt[] = [10, 20, 55, 12, 17, 9].map((seconds, i) => ({
    ...first,
    at: i + 1,
    seconds,
    direction: i < 3 ? 0 : 1,
  }));
  expect(directionComparison(rows.slice(0, 5), 3)).toBeUndefined();
  expect(directionComparison([...rows, { ...first, errors: 1 }, { ...first, size: 4 }], 3)).toEqual(
    { ascending: 20, descending: 12, delta: -8 },
  );
});

it('cada distractor avanzado comparte exactamente un rasgo y nunca la respuesta', () => {
  for (let n = 0; n < 100; n++) {
    for (const level of [1, 2]) {
      const r = attentionRound(level, false);
      const target = ringParts(r.symbol);
      const others = r.shapes.filter((_, i) => i !== r.index).map(ringParts);
      if (level === 1) expect(others.every((x) => x.gap !== target.gap)).toBe(true);
      else {
        expect(others.every((x) => (x.gap === target.gap) !== (x.dot === target.dot))).toBe(true);
        expect(others.filter((x) => x.gap === target.gap)).toHaveLength(12);
      }
    }
  }
});
