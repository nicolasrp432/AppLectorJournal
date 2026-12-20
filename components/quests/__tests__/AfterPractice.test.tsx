import React from 'react';
import { router } from 'expo-router';
import { AfterPractice } from '../AfterPractice';
import { supabase } from '../../../lib/supabase';

let mockOwner = 'reader';
let mockFocus = true;
let mockReduced = true;
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('@react-navigation/native', () => ({ useIsFocused: () => mockFocus }));
jest.mock('../../../store/useTrail', () => ({
  useTrail: { getState: () => ({ owner: mockOwner }) },
}));
jest.mock('../../../lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));
jest.mock('../Guide', () => ({ Guide: () => null }));
jest.mock('../ui', () => ({
  u: {},
  useReduced: () => mockReduced,
  Reveal: ({ children }: { children: React.ReactNode }) => children,
  Link: () => null,
}));
const { act, create } = jest.requireActual('react-test-renderer');
const rpc = supabase.rpc as jest.Mock;
let tree: ReturnType<typeof create>;
const mount = async () => {
  await act(async () => {
    tree = create(<AfterPractice owner={mockOwner} />);
  });
  await act(async () => {
    jest.advanceTimersByTime(350);
  });
};
const shown = () => tree.root.findAllByProps({ accessibilityLabel: 'Cerrar promoción' }).length > 0;
beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockOwner = 'reader';
  mockFocus = true;
  mockReduced = true;
});
afterEach(async () => {
  await act(async () => tree?.unmount());
  jest.useRealTimers();
});
it.each(['guest', 'local', 'unfocused'])('omits requests for %s', async (mode) => {
  if (mode === 'unfocused') mockFocus = false;
  else mockOwner = mode;
  await mount();
  expect(rpc).not.toHaveBeenCalled();
  expect(shown()).toBe(false);
});
it.each([null, 'subscription', 'expired'])(
  'stays hidden without a valid offer (%s)',
  async (data) => {
    rpc.mockResolvedValueOnce({ data });
    await mount();
    expect(shown()).toBe(false);
  },
);
it('dismisses the trial without activation or navigation', async () => {
  rpc.mockResolvedValueOnce({ data: 'trial' });
  await mount();
  expect(shown()).toBe(true);
  await act(async () =>
    tree.root.findByProps({ accessibilityLabel: 'Cerrar promoción' }).props.onPress(),
  );
  expect(shown()).toBe(false);
  expect(router.push).not.toHaveBeenCalled();
  expect(rpc).toHaveBeenCalledTimes(1);
});
it('opens the book benefit without redeeming it', async () => {
  rpc.mockResolvedValueOnce({ data: 'book' });
  await mount();
  await act(async () => tree.root.findByProps({ label: 'Ver mi beneficio' }).props.run());
  expect(router.push).toHaveBeenCalledWith('/cuenta');
  expect(rpc).toHaveBeenCalledTimes(1);
  expect(shown()).toBe(false);
});
it.each(['slow', 'owner'])('ignores a stale response (%s)', async (mode) => {
  let finish!: () => void;
  rpc.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = () => resolve({ data: 'trial' });
    }),
  );
  await mount();
  if (mode === 'slow') jest.advanceTimersByTime(5000);
  else mockOwner = 'another';
  await act(async () => finish());
  expect(shown()).toBe(false);
});
it('limits the LectorLab plan campaign to the internal plan screen', async () => {
  rpc.mockResolvedValueOnce({ data: 'premium' });
  await mount();
  await act(async () => tree.root.findByProps({ label: 'Ver planes' }).props.run());
  expect(router.push).toHaveBeenCalledWith('/premium');
  expect(shown()).toBe(false);
});
it.each(['https://external.invalid', { url: 'https://external.invalid' }, 'partner'])(
  'rejects unknown creatives %j',
  async (data) => {
    rpc.mockResolvedValueOnce({ data });
    await mount();
    expect(shown()).toBe(false);
    expect(router.push).not.toHaveBeenCalled();
  },
);
it('times the trial for four seconds without redirecting the reader', async () => {
  mockReduced = false;
  rpc.mockResolvedValueOnce({ data: 'trial' });
  await mount();
  expect(tree.root.findByProps({ accessibilityLabel: 'Cerrar en 4 segundos' }).props.disabled).toBe(
    true,
  );
  await act(async () => jest.advanceTimersByTime(3000));
  expect(tree.root.findByProps({ accessibilityLabel: 'Cerrar en 1 segundo' }).props.disabled).toBe(
    true,
  );
  await act(async () => jest.advanceTimersByTime(1000));
  expect(shown()).toBe(true);
  await act(async () =>
    tree.root.findByProps({ accessibilityLabel: 'Cerrar promoción' }).props.onPress(),
  );
  expect(shown()).toBe(false);
  expect(router.push).not.toHaveBeenCalled();
});
