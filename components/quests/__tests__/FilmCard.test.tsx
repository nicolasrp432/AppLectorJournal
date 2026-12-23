import React from 'react';
import { exerciseFilms } from '../../../constants/lessons';
import { FilmCard } from '../FilmCard';

jest.mock('../ui', () => ({ font: {}, ink: '#123E34', u: {} }));
jest.mock('../Guide', () => ({ Guide: () => null }));
jest.mock('../../ui/Icon', () => ({ Icon: () => null }));

const { act, create } = jest.requireActual('react-test-renderer');
const lesson = exerciseFilms.radar!;

test.each([
  [0, false, 'Vídeo', '0:49'],
  [12, true, 'Seguir desde 0:12', '0:49'],
  [lesson.seconds, true, 'Volver a ver', '0:49'],
] as const)('con %i segundos vistos dice qué pasará al pulsar', (second, small, state, time) => {
  const run = jest.fn();
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(<FilmCard {...{ lesson, second, small, run }} label="Cómo funciona" />);
  });
  const card = tree.root.findAll(
    (n: { props: { accessibilityRole?: string } }) => n.props.accessibilityRole === 'button',
  )[0].props;
  expect(card.accessibilityLabel).toBe(`Cómo funciona · ${state} · ${lesson.title} · ${time}`);
  act(() => card.onPress());
  expect(run).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
});
