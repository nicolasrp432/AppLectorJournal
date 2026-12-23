import React from 'react';
import { CoastGames } from '../CoastGames';
import { cargo, coastRound, describeSignal } from '../../../lib/coastGames';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Path: 'Path',
  Circle: 'Circle',
}));
jest.mock('../Coach', () => ({ Coach: () => null, Segment: 'Segment' }));
jest.mock('../VideoLesson', () => ({ VideoLesson: 'Film' }));
jest.mock('../useAppearance', () => ({ useAppearance: () => ({ accent: '#123E34' }) }));
jest.mock('../ui', () => ({
  Button: 'Action',
  Link: 'Action',
  Reveal: 'Panel',
  font: {},
  u: {},
  choiceProps: () => ({}),
  useReduced: () => true,
}));

type Node = {
  props: {
    disabled?: boolean;
    accessibilityLabel?: string;
    label?: string;
    run?: () => void;
    onPress?: () => void;
  };
  findAll: (check: (n: Node) => boolean) => Node[];
};
type Tree = { root: Node; unmount: () => void };
const { act, create } = jest.requireActual('react-test-renderer') as {
  act: (fn: () => void) => void;
  create: (component: React.ReactElement) => Tree;
};
let tree: Tree;
function action(label: string) {
  return tree.root.findAll(
    ({ props: p }) =>
      !p.disabled &&
      (p.label === label || p.accessibilityLabel === label) &&
      !!(p.run || p.onPress),
  )[0]?.props;
}
function tap(label: string) {
  const button = action(label);
  if (!button) throw new Error('No disponible ' + label);
  act(() => {
    (button.run ?? button.onPress)!();
  });
}
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
});

it.each(['tray', 'radar'] as const)(
  'Permite pausar, perder y repetir antes de completar los seis niveles de %s',
  (game) => {
    jest.spyOn(Math, 'random').mockReturnValue(0.61);
    const win = jest.fn(),
      exit = jest.fn();
    act(() => {
      tree = create(<CoastGames game={game} onWin={win} onExit={exit} />);
    });
    const films = () =>
      tree.root.findAll((node) => (node as { type?: unknown }).type === 'Film').length;
    expect(films()).toBe(1);
    tap(game === 'tray' ? 'Observar' : 'Empezar');
    expect(films()).toBe(0);
    for (const level of [0, 1, 2, 3, 4, 5, 6]) {
      const total = level < 5 ? 3 : 4;
      const r = coastRound(game, level || 1);
      const label = (index: number) =>
        game === 'tray'
          ? cargo[r.choices[index]][0]
          : 'Señal ' + (index + 1) + ', ' + describeSignal(r.choices[index], level || 1).name;
      for (let i = 0; i < total; i++) {
        if (game === 'tray') tap(level === 6 ? 'Ocultar dos objetos' : 'Ocultar un objeto');
        expect(action('Comprobar')).toBeUndefined();
        if (level === 0) tap(label(r.choices.findIndex((_, j) => !r.answers.includes(j))));
        else r.answers.forEach((j) => tap(label(j)));
        tap('Pausar');
        expect(action('Comprobar')).toBeUndefined();
        tap('Reanudar');
        tap('Comprobar');
        expect(win).toHaveBeenCalledTimes(i === total - 1 ? level : Math.max(level - 1, 0));
        tap(i === total - 1 ? 'Ver resultado' : 'Siguiente ronda');
      }
      if (level === 0) tap('Repetir nivel');
      else if (level < 6) tap('Jugar nivel ' + (level + 1));
    }
    expect(win.mock.calls).toEqual([[1], [2], [3], [4], [5], [6]]);
    expect(exit).not.toHaveBeenCalled();
    tap('Terminar');
    expect(exit).toHaveBeenCalledTimes(1);
  },
);

it('permite recuperar el objeto antes de ver la respuesta sin puntuar el ensayo', () => {
  const win = jest.fn();
  act(() => {
    tree = create(<CoastGames game="tray" onWin={win} onExit={jest.fn()} />);
  });
  tap('Ocultar un objeto');
  expect(action('Repetir ejemplo')).toBeUndefined();
  tap('Ver respuesta');
  tap('Repetir ejemplo');
  expect(action('Ocultar un objeto')).toBeDefined();
  expect(win).not.toHaveBeenCalled();
});
