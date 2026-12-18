import { rail, railCorrect, railDelay, railOrder } from '../world2';

describe('El tren de las voces', () => {
  it('reserva el quinto paso para la insignia y aumenta la amplitud por tramos', () => {
    expect(rail[5]).toBeUndefined();
    const widths = [2, 2, 3, 3, 0, 4, 4, 4, 5, 5, 5, 5];
    widths.forEach((width, i) => {
      if (!width) return;
      const groups = rail[i + 1]!.text.split('/').map((s) => s.trim());
      expect(groups).not.toContain('');
      expect(Math.max(...groups.map((g) => g.split(/\s+/).length))).toBe(width);
      expect(rail[i + 1]!.questions).toHaveLength(i < 6 ? 1 : i < 11 ? 2 : 3);
    });
  });
  it('distingue pausas y velocidad, sin interrumpir una palabra', () => {
    expect(railDelay('una palabra', 120)).toBe(1000);
    expect(railDelay('una palabra,', 120)).toBeGreaterThan(1000);
    expect(railDelay('una palabra.', 120)).toBeGreaterThan(railDelay('una palabra,', 120));
    expect(railDelay('una palabra.', 240)).toBeLessThan(railDelay('una palabra.', 120));
  });
  it('conserva todas las opciones y exige completar cada secuencia sin repeticiones', () => {
    for (const chapter of Object.values(rail)) {
      for (const q of chapter!.questions) {
        const full = q.options.map((_, i) => i);
        const correct = q.order ? full : [0];
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(railCorrect(q, correct)).toBe(true);
        expect(railCorrect(q, [])).toBe(false);
        expect(railCorrect(q, [1])).toBe(false);
        expect(railCorrect(q, [0, 0, 0])).toBe(false);
        for (const seed of [0, 0.5, 0.999]) {
          const order = railOrder(q, () => seed);
          expect(new Set(order)).toEqual(new Set(full));
          if (q.order) expect(railCorrect(q, order)).toBe(false);
        }
      }
    }
  });
});
