import React from 'react';
import { TextGames } from '../TextGames';
import { limit, textSet, type Trial } from '../../../lib/textGames';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../Coach', () => ({ Coach: () => null, Segment: 'Segment' }));
jest.mock('../VideoLesson', () => ({ VideoLesson: 'Film' }));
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
  const films = root.root.findAll((node) => (node as { type?: unknown }).type === 'Film');
  expect(films).toHaveLength(game === 'intruder' ? 1 : 0);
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

it('en el nivel 5 el reloj oculta la historia y una pausa conserva el tiempo que quedaba', () => {
  jest.useFakeTimers();
  try {
    jest.spyOn(Math, 'random').mockReturnValue(0.63);
    act(() => {
      root = create(
        <TextGames game="intruder" onWin={jest.fn()} onExit={jest.fn()} initialLevel={5} />,
      );
    });
    tap('Leer la primera historia');
    const [story] = textSet('intruder', 5, Math.random);
    const seconds = limit(story, 5);
    act(() => jest.advanceTimersByTime((seconds - 2) * 1000));
    tap('Pausar');
    act(() => jest.advanceTimersByTime(60000));
    tap('Reanudar');
    expect(button('Ocultar el texto')).toBeDefined();
    act(() => jest.advanceTimersByTime(1500));
    expect(button('Ocultar el texto')).toBeDefined();
    act(() => jest.advanceTimersByTime(700));
    expect(button('Ocultar el texto')).toBeUndefined();
    expect(button(story.choices[story.key])).toBeDefined();
  } finally {
    jest.useRealTimers();
  }
});
it('una señal sin respuesta a tiempo cuenta como fallo y explica la regla', () => {
  jest.useFakeTimers();
  try {
    jest.spyOn(Math, 'random').mockReturnValue(0.63);
    const win = jest.fn();
    act(() => {
      root = create(<TextGames game="switch" onWin={win} onExit={jest.fn()} initialLevel={6} />);
    });
    tap('Empezar');
    const batch = textSet('switch', 6, Math.random);
    batch.forEach((_, i) => {
      act(() => jest.advanceTimersByTime(6100));
      tap(i === batch.length - 1 ? 'Ver resultado' : 'Siguiente ronda');
    });
    expect(win).not.toHaveBeenCalled();
    expect(button('Repetir nivel')).toBeDefined();
  } finally {
    jest.useRealTimers();
  }
});
