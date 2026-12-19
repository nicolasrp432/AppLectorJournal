import React from 'react';
import { MasteryLab } from '../MasteryLab';
import { labPuzzle } from '../../../lib/masteryLab';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../Coach', () => ({ Coach: () => null }));
jest.mock('../ui', () => ({
  Button: 'Action',
  Link: 'Action',
  Reveal: 'Panel',
  font: {},
  u: {},
  useReduced: () => true,
}));
jest.mock('../useAppearance', () => ({ useAppearance: () => ({ accent: '#123E34' }) }));

const { act, create } = jest.requireActual('react-test-renderer');
type Node = {
  props: {
    disabled?: boolean;
    accessibilityLabel?: string;
    label?: string;
    run?: () => void;
    onPress?: () => void;
  };
};
let root: { root: { findAll: (check: (node: Node) => boolean) => Node[] }; unmount: () => void };
function get(label: string) {
  const first = root.root.findAll(
    ({ props: p }) =>
      !p.disabled &&
      (p.label === label || p.accessibilityLabel === label) &&
      !!(p.run || p.onPress),
  )[0];
  return first?.props.run ?? first?.props.onPress;
}
function tap(label: string) {
  const action = get(label);
  if (!action) throw new Error('No se puede tocar ' + label);
  act(action);
}
afterEach(() => {
  act(() => root.unmount());
  jest.restoreAllMocks();
});
it.each([1, 4, 6] as const)('El mundo %s permite corregir y confirmar una sola vez', (world) => {
  jest.spyOn(Math, 'random').mockReturnValue(0.4);
  const finish = jest.fn(),
    exit = jest.fn();
  act(() => {
    root = create(<MasteryLab world={world} stage={2} onClose={exit} onFinish={finish} />);
  });
  const puzzle = labPuzzle(world, 2);
  if (puzzle.kind === 'pair') tap('Ocultar parejas');
  expect(get('Comprobar')).toBeUndefined();
  tap(puzzle.tiles[0]);
  tap('Deshacer');
  puzzle.solution.forEach((i) => tap(puzzle.tiles[i]));
  tap('Comprobar');
  expect(finish).not.toHaveBeenCalled();
  const save = get('Ver resultado')!;
  act(() => {
    save();
    save();
  });
  expect(finish.mock.calls).toEqual([[true]]);
  expect(exit).not.toHaveBeenCalled();
});
it('no registra un acierto al mezclar una prueba con una conjetura', () => {
  jest.spyOn(Math, 'random').mockReturnValue(0.7);
  const finish = jest.fn();
  act(() => {
    root = create(<MasteryLab world={5} stage={1} onClose={jest.fn()} onFinish={finish} />);
  });
  const puzzle = labPuzzle(5, 1);
  tap(puzzle.tiles[puzzle.solution[0]]);
  tap(puzzle.tiles.find((_, i) => !puzzle.solution.includes(i))!);
  tap('Comprobar');
  tap('Ver resultado');
  expect(finish.mock.calls).toEqual([[false]]);
});
