import React from 'react';
import { TextGames } from '../TextGames';
import { textSet, type Trial } from '../../../lib/textGames';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../Coach', () => ({ Coach: () => null, Segment: 'Segment' }));
jest.mock('../useAppearance', () => ({ useAppearance: () => ({ accent: '#123E34' }) }));
jest.mock('../ui', () => ({
  Button: 'Action',
  Link: 'Action',
  Reveal: 'Panel',
  font: {},
  u: {},
  useReduced: () => true,
}));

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
function button(label: string) {
  const found = root.root.findAll(
    ({ props: p }) =>
      !p.disabled &&
      (p.label === label || p.accessibilityLabel === label) &&
      !!(p.run || p.onPress),
  );
  return found[0]?.props.run ?? found[0]?.props.onPress;
}
function tap(label: string) {
  const action = button(label);
  if (!action) throw new Error('No disponible ' + label);
  act(action);
}
afterEach(() => {
  act(() => root.unmount());
  jest.restoreAllMocks();
});
it.each(['switch', 'intruder'] as const)('Pausa, reintento y avance de nivel en %s', (game) => {
  jest.spyOn(Math, 'random').mockReturnValue(0.63);
  const win = jest.fn(),
    exit = jest.fn();
  act(() => {
    root = create(<TextGames game={game} onWin={win} onExit={exit} initialLevel={2} />);
  });
  tap(game === 'intruder' ? 'Leer la primera historia' : 'Empezar');
  let batch: Trial[] = [];
  for (const attempt of [0, 1, 2]) {
    batch = textSet(game, attempt === 2 ? 3 : 2, Math.random, batch);
    batch.forEach((r, i) => {
      if (r.game === 'intruder') {
        expect(button(r.choices[r.key])).toBeUndefined();
        tap('Ocultar el texto');
      }
      const chosen = r.choices[attempt === 0 ? (r.key + 1) % r.choices.length : r.key];
      tap('Pausar');
      expect(button(chosen)).toBeUndefined();
      tap('Reanudar');
      const answer = button(chosen)!;
      act(() => {
        answer();
        answer();
      });
      expect(button(chosen)).toBeUndefined();
      tap(i === batch.length - 1 ? 'Ver resultado' : 'Siguiente ronda');
    });
    expect(win).toHaveBeenCalledTimes(attempt);
    if (!attempt) tap('Repetir nivel');
    else if (attempt === 1) tap('Jugar nivel 3');
  }
  expect(win.mock.calls).toEqual([[2], [3]]);
  tap('Terminar');
  expect(exit).toHaveBeenCalledTimes(1);
});
