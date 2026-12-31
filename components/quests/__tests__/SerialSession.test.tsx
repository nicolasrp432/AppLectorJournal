import React from 'react';
import { SerialSession } from '../SerialSession';
import type { Episode, Reading, Task } from '../../../lib/serials';

jest.mock('../../ui/Dictation', () => ({ Dictation: 'Dictation' }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../Coach', () => ({ Coach: 'Coach' }));
jest.mock('../useAppearance', () => ({ useAppearance: () => ({ paper: '#fff', tint: '#eee' }) }));
jest.mock('../../../store/useReaderSettings', () => ({ useReader: () => ({ size: 20 }) }));
jest.mock('../ui', () => ({
  Button: 'Action',
  Reveal: 'Panel',
  Meter: 'Meter',
  useReduced: () => true,
  font: {},
  u: {},
}));

type Node = {
  props: {
    accessibilityLabel?: string;
    label?: string;
    onPress?: () => void;
    run?: () => void;
    message?: string;
    children?: unknown;
  };
  findAll: (predicate: (x: Node) => boolean) => Node[];
};
type Tree = { root: Node; unmount: () => void; update: (x: React.ReactElement) => void };
const { act, create } = jest.requireActual('react-test-renderer') as {
  act: (fn: () => void) => void;
  create: (x: React.ReactElement) => Tree;
};
function task(n: number): Task {
  return {
    ask: 'Pregunta ' + n,
    skill: 'main',
    options: ['Correcta ' + n, 'Error ' + n, 'Otra ' + n],
    why: 'Motivo ' + n,
  };
}
const episode: Episode = {
  title: 'En el puerto',
  story: 'La voz del faro',
  transfer: 'En el tranvía',
  tasks: [task(0), task(1), task(2), task(3)],
};
const finish = jest.fn(),
  close = jest.fn();
let tree: Tree;
const session = (mode: Reading['mode'], indices: number[], seed = 33) => (
  <SerialSession
    episode={episode}
    world={5}
    number={2}
    mode={mode}
    indices={indices}
    seed={seed}
    onClose={close}
    onFinish={finish}
  />
);
function start(mode: Reading['mode'], indices: number[]) {
  act(() => {
    tree = create(session(mode, indices));
  });
}
function shown(text: string) {
  return (
    tree.root.findAll(({ props }) => props.children === text || props.message === text).length > 0
  );
}
function find(label: string) {
  const p = tree.root.findAll(
    ({ props: p }) =>
      !!(p.run || p.onPress) && (p.accessibilityLabel === label || p.label === label),
  )[0]?.props;
  return p?.run ?? p?.onPress;
}
function tap(label: string) {
  const action = find(label);
  if (!action) throw new Error('No disponible ' + label);
  act(action);
}
afterEach(() => {
  act(() => tree.unmount());
  jest.clearAllMocks();
});

it('oculta el relato, corrige con evidencia y solo registra la primera elección de cada pregunta', () => {
  start('story', [1, 0, 2, 3]);
  expect(shown(episode.story)).toBe(true);
  expect(find('Correcta 1')).toBeUndefined();
  tap('Ya lo leí');
  expect(shown(episode.story)).toBe(false);
  expect(find('Correcta 1')).toBeUndefined();
  tap('Ya respondí en voz alta');
  const miss = find('Error 1')!,
    hit = find('Correcta 1')!;
  act(() => {
    miss();
    hit();
  });
  expect(shown('Motivo 1')).toBe(true);
  expect(shown('Correcta 1')).toBe(true);
  const next = find('Siguiente pregunta')!;
  act(() => {
    next();
    next();
  });
  tap('Releer historia');
  expect(shown(episode.story)).toBe(true);
  tap('Volver a la pregunta');
  tap('Ya respondí en voz alta');
  tap('Correcta 0');
  expect(shown('Acierto con ayuda')).toBe(true);
  tap('Siguiente pregunta');
  tap('Ya respondí en voz alta');
  tap('Correcta 2');
  tap('Siguiente pregunta');
  expect(shown(episode.transfer)).toBe(true);
  expect(shown(episode.story)).toBe(false);
  expect(find('Releer historia')).toBeUndefined();
  tap('Ya respondí en voz alta');
  tap('Correcta 3');
  expect(finish).not.toHaveBeenCalled();
  const done = find('Ver resultado')!;
  act(() => {
    done();
    done();
  });
  expect(finish.mock.calls).toEqual([
    [
      [
        { index: 1, right: false, assisted: false },
        { index: 0, right: true, assisted: true },
        { index: 2, right: true, assisted: false },
        { index: 3, right: true, assisted: false },
      ],
    ],
  ]);
});

it('da tiempo para recordar antes de mostrar las opciones en cada repaso', () => {
  start('review', [3, 1]);
  expect(shown(episode.transfer)).toBe(true);
  expect(shown('Pregunta 3')).toBe(true);
  expect(find('Correcta 3')).toBeUndefined();
  tap('Ya respondí en voz alta');
  tap('Correcta 3');
  tap('Siguiente pregunta');
  expect(shown(episode.story)).toBe(false);
  expect(find('Correcta 1')).toBeUndefined();
  tap('Releer historia');
  tap('Volver a la pregunta');
  tap('Ya respondí en voz alta');
  tap('Otra 1');
  tap('Ver resultado');
  expect(finish).toHaveBeenCalledWith([
    { index: 3, right: true, assisted: false },
    { index: 1, right: false, assisted: true },
  ]);
});

it('en práctica libre muestra el relato inicial sin contar ayuda y permite salir sin guardar', () => {
  start('mastery', [2]);
  expect(shown(episode.story)).toBe(true);
  tap('Ya lo leí');
  tap('Ya respondí en voz alta');
  tap('Correcta 2');
  tap('Ver resultado');
  expect(finish).toHaveBeenCalledWith([{ index: 2, right: true, assisted: false }]);
  act(() => tree.update(session('story', [0, 1, 2, 3])));
  expect(shown(episode.story)).toBe(true);
  tap('Salir del episodio');
  expect(close).toHaveBeenCalledTimes(1);
  expect(finish).toHaveBeenCalledTimes(1);
});

it('varía las posiciones entre sesiones y conserva el orden al consultar el relato', () => {
  start('review', [0]);
  const positions = new Set<number>();
  function order() {
    const labels = tree.root
      .findAll(
        ({ props }) =>
          !!props.onPress && /^(Correcta|Error|Otra) /.test(props.accessibilityLabel ?? ''),
      )
      .map(({ props }) => props.accessibilityLabel!);
    return [...new Set(labels)];
  }
  for (let seed = 0; seed < 12; seed++) {
    act(() => tree.update(session('review', [0], seed)));
    tap('Ya respondí en voz alta');
    const before = order();
    expect(before).toHaveLength(3);
    positions.add(before.indexOf('Correcta 0'));
    tap('Releer historia');
    tap('Volver a la pregunta');
    expect(order()).toEqual(before);
  }
  expect(positions).toEqual(new Set([0, 1, 2]));
});

it('permite pedir la solución sin premiar una conjetura', () => {
  start('story',[1]);
  tap('Ya lo leí');
  tap('No lo recuerdo');
  expect(shown('Correcta 1')).toBe(true);
  tap('Ver resultado');
  expect(finish).toHaveBeenCalledWith([{index:1,right:false,assisted:false}]);
});
