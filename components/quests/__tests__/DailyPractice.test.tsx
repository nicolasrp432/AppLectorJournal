import React from 'react';
import { router } from 'expo-router';
import { DailyPractice } from '../DailyPractice';

jest.mock('../Daylight', () => ({ Daylight: () => null, ReadingGuide: () => null }));
jest.mock('../LearningPlan', () => ({ usePlan: () => 'free' }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../useAppearance', () => ({
  useAdventure: () => ({ points: 10, earned: 10 }),
  useAppearance: () => ({ accent: '#123E34', tint: '#EEE' }),
}));
jest.mock('../ui', () => ({ font: {}, u: {}, useNow: () => Date.now() }));
jest.mock('../../../store/useReaderSettings', () => ({ useReader: () => ({ attempts: [] }) }));
const { act, create } = jest.requireActual('react-test-renderer');
it('opens the same daily plan from the exercise shortcut', async () => {
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(<DailyPractice />);
  });
  await act(async () => tree.root.findByProps({ accessibilityRole: 'button' }).props.onPress());
  expect(router.push).toHaveBeenCalledWith('/entrenamiento');
  await act(async () => tree.unmount());
});
