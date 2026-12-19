import { dailyPractice } from '../dailyPractice';
import type { Attempt } from '../training';

const now = new Date(2026, 11, 19, 12).getTime();
const midnight = new Date(2026, 11, 19).getTime();
const yesterday = midnight - 10000;
const measured = {
  kind: 'baseline',
  hits: 3,
  seconds: 60,
  index: 0,
  ppm: 145,
  at: yesterday,
} as const;
const attention = {
  kind: 'attention',
  mode: 'shapes',
  hits: 4,
  total: 5,
  centers: 0,
  level: 1,
  at: yesterday + 1,
} as const;
const memory = { kind: 'practice', exercise: 'wordspan', level: 1, at: yesterday + 2 } as const;
const rhythm = {
  kind: 'rhythm',
  index: 0,
  right: true,
  span: 2,
  pace: 160,
  at: yesterday + 3,
} as const;
const grid = {
  kind: 'schulte',
  size: 3,
  direction: 0,
  errors: 2,
  seconds: 30,
  guided: true,
  at: yesterday + 4,
} as const;
const ids = (log: Attempt[]) => dailyPractice(log, now).tasks.map((t) => t.id);
const history = [measured, attention, memory];

it('combina tres habilidades y mide la lectura al empezar y a los siete días', () => {
  const plan = dailyPractice([], now);
  expect(plan.tasks.map((t) => t.skill)).toEqual(['Atención', 'Lectura', 'Memoria']);
  expect(plan.count).toBe(0);
  expect(plan.tasks[1].id).toBe('baseline');
  expect(ids([{ ...measured, at: new Date(2026, 11, 12, 23).getTime() }])[1]).toBe('baseline');
  expect(ids([{ ...measured, at: new Date(2026, 11, 13).getTime() }])[1]).toBe('rhythm');
});

it('rota tras el acierto y ajusta la propuesta según el intento más reciente', () => {
  expect(ids(history)).toEqual(['center', 'rhythm', 'loci']);
  expect(ids([{ ...attention, hits: 3 }, { ...measured, hits: 1 }, memory])).toEqual([
    'shapes',
    'rhythm',
    'freereading',
  ]);
  const log = [...history, grid, { ...rhythm, right: false }];
  expect(ids(log)).toEqual(['shapes', 'rhythm', 'freereading']);
  expect(dailyPractice(log, now)).toEqual(dailyPractice([...log].reverse(), now));
  expect(
    ids([
      ...history,
      { ...attention, mode: 'center', at: yesterday + 4 },
      { ...memory, exercise: 'freereading', at: yesterday + 5 },
    ]),
  ).toEqual(['schulte', 'rhythm', 'wordspan']);
});

it('permite completar en cualquier orden sin contar duplicados, cambiar metas ni adelantar el día', () => {
  const log: Attempt[] = [
    ...history,
    { ...rhythm, right: false, at: midnight },
    { ...rhythm, at: midnight + 1 },
    { ...attention, at: midnight + 2 },
    { ...memory, exercise: 'loci', at: now + 1 },
    { ...attention, mode: 'center', at: NaN },
  ];
  expect(ids(log)).toEqual(ids(history));
  expect(dailyPractice(log, now)).toMatchObject({ count: 1, next: { id: 'center' } });
  log.push({ ...attention, mode: 'center', at: midnight + 3 });
  expect(dailyPractice(log, now)).toMatchObject({ count: 2, next: { id: 'loci' } });
  expect(dailyPractice(log, now + 1)).toMatchObject({ count: 3, next: undefined });
  expect(dailyPractice(log, new Date(2026, 11, 20).getTime()).count).toBe(0);
});
