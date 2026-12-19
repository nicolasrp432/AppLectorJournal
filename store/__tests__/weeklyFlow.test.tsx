import React from 'react';

import Learning from '../../app/aprendizaje';
import { useReaderSettings } from '../useReaderSettings';
import { useTrail } from '../useTrail';
import { baseline } from '../../lib/training';

jest.mock('../../lib/supabase', () => ({ supabase: {} }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-router', () => ({ router: {} }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: 'View' }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'icon' }));
jest.mock('../../components/quests/Guide', () => ({ Guide: 'guide' }));
jest.mock('../../components/quests/Practice', () => ({ Practice: 'practice' }));
jest.mock('../../components/quests/SerialLink', () => ({ openSeries: jest.fn() }));
jest.mock('../../components/quests/useAppearance', () => ({
  useAppearance: () => ({ paper: '#fff', accent: '#133', tint: '#eee' }),
}));
jest.mock('../../components/quests/ui', () => ({
  u: {},
  font: {},
  ink: '#123',
  Button: 'test-button',
  Link: 'link',
  Reveal: 'reveal',
  useNow: () => Date.now(),
  useReduced: () => true,
}));
const { act, create } = jest.requireActual('react-test-renderer');
afterEach(() => {
  jest.useRealTimers();
});
it('returns a week later, skips one detail, recognises another and sees the next diagnostic', async () => {
  jest.useFakeTimers();
  const read = new Date(2026, 11, 1, 16).getTime();
  jest.setSystemTime(read);
  useTrail.setState({ owner: 'local', ready: true });
  useReaderSettings.setState({ readers: {} });
  useReaderSettings.getState().save('local', { attempts: [{ ...baseline(0, 40, 3), at: read }] });
  const at = read + 7 * 86400000;
  jest.setSystemTime(at);
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(<Learning />);
  });
  const tap = async (label: string) => {
    const node = tree.root.findByProps({ label });
    await act(async () => node.props.run());
  };
  await tap('Comprobar mi recuerdo');
  await tap('No lo recuerdo');
  expect(useReaderSettings.getState().readers.local.checks).toBeUndefined();
  expect(tree.root.findAllByProps({ children: 'Cuatro minutos' })).toHaveLength(0);
  let correct = tree.root.findByProps({ children: 'A mitad del camino' });
  while (correct && !correct.props.onPress) correct = correct.parent;
  await act(async () => correct.props.onPress());
  expect(useReaderSettings.getState().readers.local.checks).toEqual([
    { hits: 1, skipped: 1, index: 0, at, read },
  ]);
  expect(tree.root.findAllByProps({ children: 'Cuatro minutos' }).length).toBeGreaterThan(0);
  await tap('Ver mi evolución');
  expect(tree.root.findAllByProps({ label: 'Comprobar mi recuerdo' })).toHaveLength(0);
  expect(tree.root.findAllByProps({ label: 'Hacer diagnóstico' })).toHaveLength(1);
  await act(async () => tree.unmount());
});
