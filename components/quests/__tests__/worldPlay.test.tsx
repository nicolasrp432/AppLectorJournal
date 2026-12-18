import React from 'react';
import { World2 } from '../World2';
import { World3 } from '../World3';
import { World4 } from '../World4';
import { World6 } from '../World6';
import { rail } from '../../../lib/world2';
import { forestReadings } from '../../../lib/world3';
import { archive } from '../../../lib/world4';
import { files } from '../../../lib/world6';
import { sequence } from '../../../lib/training';

// Keep challenge logic, including shuffles, timers and answer validation. Replace
// native controls with simple labels so each test can follow the reader's actions.
jest.mock('../../../store/useReaderSettings', () => ({ useReader: () => ({ size: 20 }) }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../Coach', () => ({ Coach: () => null }));
jest.mock('../ui', () => ({
  Meter: () => null,
  Link: () => null,
  Button: 'Action',
  Reveal: 'Panel',
  font: {},
  u: {},
  choiceProps: () => ({}),
  useReduced: () => true,
}));
type Node = {
  children: (Node | string)[];
  props: {
    label?: string;
    accessibilityLabel?: string;
    disabled?: boolean;
    onPress?: () => void;
    run?: () => void;
  };
  findAll: (check: (n: Node) => boolean) => Node[];
};
type Tree = { root: Node; unmount: () => void };
const { act, create } = jest.requireActual('react-test-renderer') as {
  act: (fn: () => void) => void;
  create: (component: React.ReactElement) => Tree;
};
const nodes = (n: Node): string[] =>
  n.children.flatMap((child) => (typeof child === 'string' ? [child] : nodes(child)));
const steps = [1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12];
let tree: Tree;
function tap(text: string, index = 0) {
  const found = tree.root.findAll((node) => {
    const p = node.props;
    return (
      !!(p.onPress || p.run) &&
      !p.disabled &&
      (p.label === text || p.accessibilityLabel === text || nodes(node).includes(text))
    );
  });
  const button = found[index]?.props;
  if (!button) throw new Error('No hay control disponible para ' + text);
  act(() => {
    (button.run ?? button.onPress)!();
  });
}
function solveTrain(step: number) {
  const section = rail[step]!;
  tap('Iniciar lectura');
  for (let remaining = section.text.split('/').length; remaining > 0; remaining--)
    act(() => {
      jest.advanceTimersByTime(6000);
    });
  section.questions.forEach((q, i) => {
    (q.order ? q.options : q.options.slice(0, 1)).forEach((word) => tap(word));
    tap('Comprobar');
    tap(i === section.questions.length - 1 ? 'Completar paso' : 'Siguiente reto');
  });
}
function solveForest(step: number) {
  if ([1, 6, 10].includes(step)) {
    sequence(step === 10 ? 5 : 4, step === 1 ? 1 : 2).forEach((n) => tap(String(n)));
  } else if ([2, 7, 11].includes(step)) {
    const count = step === 2 ? 5 : step === 7 ? 6 : 8;
    for (let i = 0; i < count; i++) {
      const sign = tree.root.findAll(
        (node) => !!node.props.accessibilityLabel?.startsWith('Flechas laterales'),
      )[0].props.accessibilityLabel!;
      const rule = nodes(tree.root).includes('palabra') ? 'Palabra ' : 'Flecha central hacia la ';
      tap(sign.split(rule)[1].split('.')[0]);
      tap(i === count - 1 ? 'Ver resultado' : 'Siguiente cruce');
    }
  } else if (step === 3 || step === 8) {
    for (const code of step === 3 ? ['C-17'] : ['BA-12', 'AB-21']) {
      for (let i = 0; i < (step === 3 ? 3 : 2); i++) tap(code, i);
    }
    tap('Comprobar');
  } else {
    tap('Ya lo leí · Ocultar texto');
    for (const q of forestReadings[step]!.questions) {
      tap(q[1]);
      tap('Comprobar');
    }
  }
  tap('Completar paso');
}
function solveArchive(step: number) {
  const section = archive[step]!;
  if (section.passage) tap('Empezar el reto');
  section.tasks.forEach((task, i) => {
    const choices =
      task.kind === 'pair' ? task.pairs.flat() : task.kind === 'order' ? task.items : task.facts;
    choices.forEach((word) => tap(word));
    tap('Comprobar');
    tap(i === section.tasks.length - 1 ? 'Completar paso' : 'Siguiente reto');
  });
}
function solveSky(step: number) {
  const section = files[step]!;
  if (section.memory) tap('Ocultar y responder');
  section.tasks.forEach((task, i) => {
    task.key.forEach((idx) => tap(task.options[idx]));
    tap('Comprobar');
    tap(
      i < section.tasks.length - 1
        ? 'Siguiente pista'
        : step === 12
          ? 'Completar el mundo'
          : 'Completar paso',
    );
  });
}

describe.each([
  [World2, solveTrain],
  [World3, solveForest],
  [World4, solveArchive],
  [World6, solveSky],
] as const)('%p', (Game, solve) => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    act(() => tree?.unmount());
    jest.useRealTimers();
  });
  it.each(steps)(
    'el paso %i deja terminar exactamente una vez con las respuestas correctas',
    (step) => {
      const success = jest.fn();
      act(() => {
        tree = create(<Game step={step} onSuccess={success} />);
      });
      expect(success).not.toHaveBeenCalled();
      solve(step);
      expect(success).toHaveBeenCalledTimes(1);
    },
  );
});
