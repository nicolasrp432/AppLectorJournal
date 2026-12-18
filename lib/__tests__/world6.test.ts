import { files, solved, shuffled } from '../world6';

describe('El dominio · La noche del relevo', () => {
  it('solo reserva el paso 5 para el cofre', () => {
    expect(Object.keys(files).map(Number)).toEqual([1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12]);
    expect(files[12]?.memory).toBe(true);
    expect(files[12]?.tasks).toHaveLength(3);
  });
  it.each(Object.keys(files).map(Number))(
    'el paso %i admite la solución completa y conserva los distractores',
    (step) => {
      for (const t of files[step]!.tasks) {
        expect(new Set(t.options).size).toBe(t.options.length);
        expect(new Set(t.key).size).toBe(t.key.length);
        expect(t.key.every((i) => !!t.options[i])).toBe(true);
        expect(solved(t, t.key)).toBe(true);
        expect(solved(t, t.key.slice(1))).toBe(false);
        expect(
          solved(
            t,
            t.key.map(() => -1),
          ),
        ).toBe(false);
        if (t.key.length > 1) {
          expect(
            solved(
              t,
              t.key.map(() => t.key[0]),
            ),
          ).toBe(false);
          expect(solved(t, [...t.key].reverse())).toBe(!t.ordered);
        }
        for (const value of [0, 0.5, 0.999]) {
          const shown = shuffled(t, () => value);
          expect(new Set(shown)).toEqual(new Set(t.options.map((_, i) => i)));
          if (t.ordered) expect(solved(t, shown)).toBe(false);
        }
      }
    },
  );
});
