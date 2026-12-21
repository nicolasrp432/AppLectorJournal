import React from 'react';
import { useIsFocused } from '@react-navigation/native';
import { HarborWindow } from '../HarborWindow';
import { GuideEyes } from '../GuideEyes';
import { MascotChar } from '../../ui/MascotChar';
import { Guide } from '../Guide';
import { useReduced } from '../ui';

jest.mock('../ui', () => ({ useReduced: jest.fn() }));
jest.mock('@react-navigation/native', () => ({ useIsFocused: jest.fn() }));
const { act, create } = jest.requireActual('react-test-renderer');
let tree: ReturnType<typeof create>;

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(useIsFocused).mockReturnValue(true);
  jest.mocked(useReduced).mockReturnValue(false);
});

afterEach(() => {
  act(() => tree?.unmount());
  jest.useRealTimers();
});

it('cambia de expresión y permite saludar durante la animación de entrada', () => {
  act(() => {
    tree = create(<HarborWindow wide={false} step={0} mood="think" />);
  });
  for (const [step, name] of ['Focus', 'Swift', 'Memo'].entries()) {
    act(() => {
      tree.update(<HarborWindow wide={false} step={step} mood="idle" />);
    });
    expect(tree.root.findByType(GuideEyes).props.name).toBe(name.toLowerCase());
    const greet = tree.root.findByProps({ accessibilityLabel: 'Saludar a ' + name }).props.onPress;
    act(() => {
      greet({ nativeEvent: { locationX: 1 } });
      jest.advanceTimersByTime(180);
      greet({ nativeEvent: { locationX: 80 } });
      jest.advanceTimersByTime(1400);
    });
  }
  act(() => {
    tree.update(<HarborWindow wide step={2} mood="success" />);
  });
  expect(tree.root.findByType(GuideEyes).props.mood).toBe('success');
});

it('mantiene los ojos visibles y elimina la interacción al reducir el movimiento', () => {
  jest.mocked(useReduced).mockReturnValue(true);
  act(() => {
    tree = create(<HarborWindow wide={false} step={1} mood="read" />);
  });
  expect(tree.root.findByType(GuideEyes).props.name).toBe('swift');
  expect(tree.root.findAllByProps({ accessibilityRole: 'button' })).toHaveLength(0);
});

it.each(['focus', 'swift', 'memo', 'calm', 'joy', 'loci', 'boss'] as const)(
  'usa los ojos de %s en marcadores, avatares y guías interactivos',
  (name) => {
    act(() => {
      tree = create(<Guide name={name} size={36} still />);
    });
    const eyes = () => tree.root.findByType(GuideEyes).props;
    expect(eyes()).toMatchObject({ name, still: true });
    act(() => {
      tree.update(<MascotChar which={name} expression="happy" size={80} />);
    });
    expect(eyes()).toMatchObject({ name, mood: 'success', still: false });
    act(() => {
      tree.update(<Guide name={name} interactive mood="read" />);
    });
    expect(eyes()).toMatchObject({ name, mood: 'read', still: false });
    jest.mocked(useIsFocused).mockReturnValue(false);
    act(() => {
      tree.update(<Guide name={name} interactive mood="read" />);
    });
    expect(eyes().still).toBe(true);
  },
);

it.each(['wink', 'sleepy', 'wow', 'angry', 'defeated', 'fast'] as const)(
  'mantiene el gesto %s en los ejercicios clásicos',
  (expression) => {
    act(() => {
      tree = create(<MascotChar which="boss" expression={expression} />);
    });
    expect(tree.root.findByType(GuideEyes).props.expression).toBe(expression);
  },
);
