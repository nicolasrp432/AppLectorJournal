import { forestSignals, forestCodes, exactCodes, forestReadings } from '../world3';

describe('La señal del bosque', () => {
  it.each([2, 7, 11])(
    'la regla indica la solución e incluye interferencia en el paso %i',
    (step) => {
      for (const seed of [0, 0.1, 0.49, 0.5, 0.75, 0.99]) {
        const rounds = forestSignals(step, () => seed);
        expect(rounds.length).toBe(step === 2 ? 5 : step === 7 ? 6 : 8);
        expect(rounds.filter((r) => r.rule === 'Palabra')).toHaveLength(
          step === 2 ? 0 : step === 7 ? 6 : 4,
        );
        expect(new Set(rounds.map((r) => r.right)).size).toBe(2);
        expect(rounds.some((r) => r.flank !== r.right)).toBe(true);
        for (const r of rounds) expect(r.rule === 'Palabra' ? r.word : r.center).toBe(r.right);
      }
    },
  );
  it.each([3, 8])('exige códigos exactos por posición aunque se repitan en el paso %i', (step) => {
    for (const seed of [0, 0.2, 0.6, 0.999]) {
      const { labels, targets } = forestCodes(step, () => seed);
      const positions = labels.flatMap((label, i) => (targets.includes(label) ? [i] : []));
      const wrong = labels.findIndex((l) => !targets.includes(l));
      expect(positions.length).toBe(step === 3 ? 3 : 4);
      expect(exactCodes(labels, targets, positions.reverse())).toBe(true);
      expect(exactCodes(labels, targets, [wrong, ...positions.slice(1)])).toBe(false);
      expect(exactCodes(labels, targets, [positions[1], ...positions.slice(1)])).toBe(false);
      expect(exactCodes(labels, targets, [wrong, ...positions])).toBe(false);
      expect(exactCodes(labels, targets, positions.slice(1))).toBe(false);
    }
  });
  it('aumenta la longitud y la profundidad de las tres lecturas', () => {
    let size = 0;
    [4, 9, 12].forEach((step, i) => {
      const part = forestReadings[step]!;
      expect(part.text.length).toBeGreaterThan(size);
      size = part.text.length;
      expect(part.questions.length).toBe(2 + i);
      for (const q of part.questions) {
        expect(new Set(q.slice(1, 4)).size).toBe(3);
        expect(q[4].length).toBeGreaterThan(30);
      }
    });
  });
});
