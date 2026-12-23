import React from 'react';
import { ExerciseDemo } from '../ExerciseDemo';
import { useReduced } from '../ui';
import { whyPractice } from '../../../constants/explainers';

jest.mock('../ui', () => ({
  Reveal: 'Panel',
  font: {},
  useReduced: jest.fn(() => true),
}));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'Gradient' }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../VideoLesson', () => ({ VideoLesson: 'Film' }));
jest.mock('../HintDiagram', () => ({ HintDiagram: () => null }));
jest.mock('../VisualSymbol', () => ({ SymbolView: 'Shape' }));

const { act, create } = jest.requireActual('react-test-renderer');
let tree: ReturnType<typeof create>;
const start = 'Ver ejemplo y por qué funciona';
function open(props: React.ComponentProps<typeof ExerciseDemo>) {
  act(() => {
    tree = create(<ExerciseDemo {...props} />);
  });
  tap(start);
}
function tap(label: string) {
  act(() => tree.root.findByProps({ accessibilityLabel: label }).props.onPress());
}
function screen() {
  return JSON.stringify(tree.toJSON());
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(useReduced).mockReturnValue(true);
});
afterEach(() => {
  act(() => tree.unmount());
  jest.useRealTimers();
});

it.each(['baseline', 'center', 'rhythm', 'shapes', 'focus_circle', 'reading', 'loci', 'wordspan'])(
  'permite avanzar sin movimiento y explica el objetivo de %s',
  (id) => {
    open({ id, level: 2 });
    act(() => jest.advanceTimersByTime(9000));
    expect(screen()).not.toContain('Pausa');
    tap('Siguiente');
    tap('Siguiente');
    expect(screen()).toContain(whyPractice[id]);
    tap('Cerrar');
    expect(screen()).toContain(start);
  },
);

it.each([
  [0, 'Localiza y toca el 1.', 'Busca el 2'],
  [1, 'empieza por el 9', 'localiza el 8'],
  [2, 'empieza por el menor', 'Salta al mayor, el 9'],
] as const)('respeta el orden %i en Schulte', (direction, first, second) => {
  open({ id: 'schulte', direction });
  expect(screen()).toContain(first);
  tap('Siguiente');
  expect(screen()).toContain(second);
  tap('Atrás');
  expect(screen()).toContain(first);
});

it('pausa la demostración, la reanuda y avisa al lector sin duplicar la ayuda', () => {
  jest.mocked(useReduced).mockReturnValue(false);
  const onOpen = jest.fn(),
    onVisibility = jest.fn();
  open({ id: 'rhythm', onOpen, onVisibility });
  tap('Pausa');
  act(() => jest.advanceTimersByTime(4000));
  expect(screen()).toContain('Reanudar');
  tap('Reanudar');
  act(() => jest.advanceTimersByTime(3600));
  act(() => jest.advanceTimersByTime(3600));
  expect(screen()).toContain('¿Adónde volvió la barca?');
  tap('Repetir');
  tap('Cerrar');
  act(() => jest.advanceTimersByTime(6000));
  expect(onVisibility.mock.calls).toEqual([[true], [false]]);
  expect(onOpen).toHaveBeenCalledTimes(1);
  expect(screen()).toContain(start);
});

it('ofrece el vídeo junto al ejemplo y pausa el ejercicio mientras se ve', () => {
  const onVisibility = jest.fn();
  act(() => {
    tree = create(<ExerciseDemo id="schulte" onVisibility={onVisibility} />);
  });
  const film = tree.root.findByType('Film');
  expect(film.props.run).toBeUndefined();
  act(() => film.props.onVisibilityChange(true));
  expect(onVisibility).toHaveBeenLastCalledWith(true);
  act(() => tree.update(<ExerciseDemo id="baseline" />));
  expect(tree.root.findAllByType('Film')).toHaveLength(0);
});

it('ofrece el vídeo junto al ejemplo, salvo donde contaría la solución', () => {
  act(() => {
    tree = create(<ExerciseDemo id="maleta" />);
  });
  expect(tree.root.findAllByType('Film')).toHaveLength(1);
  act(() => tree.update(<ExerciseDemo id="maleta" spoils />));
  expect(tree.root.findAllByType('Film')).toHaveLength(0);
  tap(start);
  expect(screen()).toContain('Ejemplo');
});
