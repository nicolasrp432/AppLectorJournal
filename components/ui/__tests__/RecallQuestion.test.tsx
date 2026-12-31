import React from 'react';
import { RecallQuestion } from '../RecallQuestion';

jest.mock('../Dictation', () => ({ Dictation: 'Dictation' }));

type Node = {
  props: {
    accessibilityLabel?: string;
    onPress?: () => void;
    onChangeText?: (text: string) => void;
    children?: unknown;
  };
  findAll: (fn: (node: Node) => boolean) => Node[];
};
type Tree = { root: Node; unmount: () => void };
const { act, create } = jest.requireActual('react-test-renderer') as {
  act: (f: () => void) => void;
  create: (node: React.ReactElement) => Tree;
};

let tree: Tree;
function start(mode: 'daily' | 'test' | 'quiz') {
  const done = jest.fn();
  act(() => {
    tree = create(
      <RecallQuestion question="¿Dónde guardó la llave?" options={['En casa', 'En el banco', 'En el coche']}
        correct={1} last compareOnly={mode === 'daily'} deferFeedback={mode === 'test'} onDone={done} />
    );
  });
  return done;
}
function visible(text: string) {
  return tree.root.findAll(node => node.props.children === text).length > 0;
}
function tap(name: string) {
  const action = tree.root.findAll(({ props: p }) => p.accessibilityLabel === name && !!p.onPress)[0]?.props.onPress;
  if (!action) throw Error('Control no disponible ' + name);
  act(action);
}
afterEach(() => act(() => tree.unmount()));

it('keeps the draft private, hides distractors and only counts a confirmed recall', () => {
  const done = start('daily');
  expect(visible('En el banco')).toBe(false);
  const input = tree.root.findAll(({ props }) => props.accessibilityLabel === 'Tu respuesta de memoria' && !!props.onChangeText)[0];
  act(() => input.props.onChangeText?.('En la sucursal'));
  tap('¿Cómo empiezo?');
  expect(visible('En el banco')).toBe(false);
  tap('Comparar mi respuesta');
  expect(visible('En el banco')).toBe(true);
  expect(visible('En casa')).toBe(false);
  expect(visible('En la sucursal')).toBe(true);
  expect(done).not.toHaveBeenCalled();
  tap('Sí, ya la recordaba');
  expect(done.mock.calls).toEqual([[1]]);
});

it.each(['La reconocí al verla', 'Me faltó una parte'])('does not count %s as recall', label => {
  const done = start('quiz');
  tap('Ya respondí en voz alta');
  tap('En el banco');
  tap(label);
  expect(done.mock.calls).toEqual([[null]]);
});

it('does not reveal a correct answer in a delayed check', () => {
  const done = start('test');
  tap('Ya respondí en voz alta');
  tap('En casa');
  expect(visible('En el banco')).toBe(false);
  tap('Sí, ya la recordaba');
  expect(done.mock.calls).toEqual([[0]]);
});

it('allows skipping without awarding a hit or timing out the review', () => {
  const done = start('quiz');
  tap('No lo recuerdo');
  expect(visible('En el banco')).toBe(true);
  expect(done).not.toHaveBeenCalled();
  tap('Ver resultado');
  expect(done.mock.calls).toEqual([[null]]);
});

it('keeps an incorrect choice incorrect even after the solution appears', () => {
  const done = start('quiz');
  tap('Ya respondí en voz alta');
  tap('En el coche');
  expect(visible('En el banco')).toBe(true);
  expect(visible('Sí, ya la recordaba')).toBe(false);
  tap('Ver resultado');
  expect(done.mock.calls).toEqual([[2]]);
});
