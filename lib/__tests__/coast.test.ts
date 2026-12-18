import { coastState, coastXP } from '../coast';
import { baseline, mergeAttempts, type Attempt } from '../training';

const asc: Attempt = {
  kind: 'schulte',
  at: 2,
  size: 3,
  direction: 0,
  seconds: 12,
  errors: 0,
  guided: false,
};
const shapes: Attempt = {
  kind: 'attention',
  at: 3,
  mode: 'shapes',
  level: 0,
  hits: 4,
  total: 5,
  centers: 0,
};
const rhythm: Attempt = {
  kind: 'rhythm',
  at: 4,
  right: true,
  index: 0,
  span: 1,
  pace: 180,
};
const guide: Attempt = { ...rhythm, at: 8, index: 1, mode: 'guide', guidedFinish: true, span: 2 };
const checkpoint = (n: number, at = n): Attempt => ({
  kind: 'practice',
  at,
  exercise: 'coast' + n,
  level: 0,
});
const due = 9 + 86_400_000;
const route: Attempt[] = [
  { ...baseline(0, 60, 0), at: 1 },
  asc,
  shapes,
  rhythm,
  checkpoint(5),
  { ...shapes, at: 6, mode: 'center', hits: 3, centers: 4 },
  { ...asc, at: 7, direction: 1, size: 4, guided: true },
  guide,
  checkpoint(9),
  checkpoint(10),
  checkpoint(11, due),
  checkpoint(12, due + 1),
];

describe('El despertar', () => {
  it('suma una vez cada paso, incluido el diagnóstico sin aciertos y la práctica libre', () => {
    const xp = [0, 10, 20, 30, 40, 60, 70, 80, 90, 100, 110, 120, 150];
    xp.forEach((value, completed) => {
      expect(coastState(route.slice(0, completed))).toEqual({
        completed,
        xp: value,
        finished: completed === 12,
        chest: completed >= 5,
        due: completed === 9 || completed === 10 ? due : null,
      });
      if (completed) expect(coastXP(completed)).toBe(value - xp[completed - 1]);
    });
    expect(coastXP(13)).toBe(0);
    expect(coastXP(0)).toBe(0);
  });

  it('no permite saltos ni consume intentos de pasos que aún no se habían desbloqueado', () => {
    expect(coastState(route.slice(1)).completed).toBe(0);
    const reordered = [route[0], { ...shapes, at: 2 }, { ...asc, at: 3 }, ...route.slice(3)];
    expect(coastState(reordered).completed).toBe(2);
    expect(coastState([...reordered, { ...shapes, at: due + 2 }]).completed).toBe(3);
    expect(coastState([route[0], { ...asc, at: 1 }]).completed).toBe(1);
  });

  it('exige la precisión y modalidad de cada reto, sin interpretar preferencias como resultados', () => {
    const blocked: [number, Attempt][] = [
      [2, { ...asc, direction: 1 }],
      [2, { ...asc, size: 2 }],
      [2, { ...asc, errors: 1 }],
      [3, { ...shapes, hits: 3 }],
      [3, { ...shapes, hits: 4, total: 6 }],
      [4, { ...rhythm, right: false }],
      [5, checkpoint(9, 5)],
      [6, { ...shapes, at: 6, hits: 5 }],
      [6, { ...shapes, at: 6, mode: 'center', hits: 2, centers: 5 }],
      [7, { ...asc, at: 7, direction: 2 }],
      [7, { ...asc, at: 7, direction: 1, errors: 2 }],
      [8, { ...rhythm, at: 8, span: 4 }],
      [8, { ...guide, mode: 'page' }],
      [8, { ...guide, span: 1 }],
      [8, { ...guide, guidedFinish: false }],
      [8, { ...guide, right: false }],
      [9, { kind: 'practice', exercise: 'wordspan', level: 0, at: 9 }],
      [12, checkpoint(11, due + 1)],
    ];
    for (const [step, invalid] of blocked) {
      expect(coastState([...route.slice(0, step - 1), invalid]).completed).toBe(step - 1);
    }
  });

  it('espera 24 horas desde el primer recuerdo, aunque se repita o cambie el día', () => {
    const early = [...route.slice(0, 10), checkpoint(9, 1000), checkpoint(11, due - 1)];
    expect(coastState(early)).toMatchObject({ completed: 10, due });
    expect(coastState([...early, checkpoint(11, due)])).toMatchObject({ completed: 11, due: null });
  });

  it('reconstruye dos dispositivos sin modificar el historial ni duplicar los premios', () => {
    const one = route.filter((_, i) => i % 2 === 0);
    const two = [...route.filter((_, i) => i % 2 === 1), checkpoint(5), checkpoint(5, 15)];
    const unsorted = Object.freeze([...two, ...one]);
    const expected = coastState(route);
    expect(coastState(unsorted)).toEqual(expected);
    expect(coastState(mergeAttempts(one, two))).toEqual(expected);
    expect(coastState(mergeAttempts(two, one))).toEqual(expected);
    expect(coastState([...route, ...route, checkpoint(12, due + 2)])).toEqual(expected);
  });
});
