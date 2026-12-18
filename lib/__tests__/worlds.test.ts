import { coastState } from '../coast';
import { mergeAttempts, type Attempt } from '../training';
import {
  latestWorld,
  extraWorlds,
  worldExercise,
  worldState,
  worldStates,
  type ExtraWorld,
} from '../worlds';

const checkpoint = (world: ExtraWorld, step: number, at: number): Attempt => ({
  kind: 'practice',
  exercise: worldExercise(world, step),
  level: 0,
  at,
});
const route = (world: ExtraWorld) =>
  Array.from({ length: 12 }, (_, i) => checkpoint(world, i + 1, 10 * (i + 1) + world));

describe('Mundos de práctica', () => {
  it.each(extraWorlds)('abre el cofre y el final una vez en el mundo %i', (world) => {
    const attempts = route(world);
    const points = [0, 10, 20, 30, 40, 60, 70, 80, 90, 100, 110, 120, 150];
    points.forEach((xp, completed) => {
      const prefix = attempts.slice(0, completed);
      const repeat = prefix.map((a) => ({ ...a, at: a.at + 1 }));
      expect(worldState(world, [...prefix, ...repeat])).toEqual({
        completed,
        xp,
        chest: completed >= 5,
        finished: completed === 12,
        due: null,
      });
    });
  });
  it('conserva los cuatro mundos independientes y los XP tras mezclar dos dispositivos', () => {
    const history = extraWorlds.flatMap(route);
    const one = history.filter((_, i) => i % 2 === 0);
    const two = history.filter((_, i) => i % 2 === 1);
    const aggregate = worldStates(Object.freeze([...two, ...one]));
    expect(worldStates(mergeAttempts(one, two))).toEqual(aggregate);
    expect(worldStates(mergeAttempts(two, one))).toEqual(aggregate);
    expect(extraWorlds.reduce((sum, id) => sum + aggregate[id].xp, 0)).toBe(600);
    expect(coastState(history).completed).toBe(0);
  });
  it('no anticipa pasos ni reasigna un mismo instante a dos mundos', () => {
    const attempts = [
      checkpoint(3, 2, 1),
      checkpoint(3, 1, 2),
      checkpoint(2, 1, 2),
      checkpoint(4, 1, 3),
      checkpoint(3, 3, 4),
      checkpoint(4, 2, 5),
    ];
    const states = worldStates(attempts);
    expect(extraWorlds.map((id) => states[id].completed)).toEqual([0, 1, 2, 0]);
    expect(worldState(3, [...attempts, checkpoint(3, 2, 6)]).completed).toBe(2);
  });
  it('rechaza identificadores, niveles y fechas no válidos', () => {
    expect(worldExercise(2, 1)).toBe('world2step1');
    for (const step of [0, 1.5, 13]) expect(() => worldExercise(2, step)).toThrow(RangeError);
    const bad: Attempt[] = [
      checkpoint(2, 1, -1),
      checkpoint(2, 1, 0),
      checkpoint(2, 1, 2.1),
      { kind: 'practice', exercise: 'world2step1', level: 1, at: 1 },
      { kind: 'practice', exercise: 'world2step01', level: 0, at: 2 },
      { kind: 'practice', exercise: 'coast5', level: 0, at: 3 },
      { kind: 'practice', exercise: 'world5step1', level: 0, at: 4 },
    ];
    expect(worldStates(bad)).toEqual(worldStates([]));
  });
});

it('un dispositivo nuevo retoma el último mundo jugado sin confundirlo con práctica libre', () => {
  expect(latestWorld([])).toBeUndefined();
  expect(
    latestWorld([
      checkpoint(3, 1, 1),
      checkpoint(6, 1, 2),
      { kind: 'practice', exercise: 'news', level: 2, at: 3 },
    ]),
  ).toBe(6);
  expect(
    latestWorld([checkpoint(2, 1, 1), { kind: 'practice', exercise: 'coast9', level: 0, at: 2 }]),
  ).toBe(1);
});
