import React from 'react';
import { LearningPlan, usePlan } from '../LearningPlan';
import { supabase } from '../../../lib/supabase';

let mockOwner = 'one';
let mockPath = '/ruta';
jest.mock('../../../lib/learningPlan', () => ({
  ...jest.requireActual('../../../lib/learningPlan'),
  plansPilot: true,
}));
jest.mock('expo-router', () => ({ usePathname: () => mockPath }));
jest.mock('../../../store/useTrail', () => ({
  useTrail: Object.assign(() => mockOwner, { getState: () => ({ owner: mockOwner }) }),
}));
jest.mock('../../../lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));
jest.mock('../useAppearance', () => ({}));
jest.mock('../ui', () => ({}));

const { act, create } = jest.requireActual('react-test-renderer');
const single = jest.fn();
const read = supabase.rpc as jest.Mock;
const paid = () => ({
  data: {
    account_id: mockOwner,
    origin: 'book',
    verified: true,
    trial_available: false,
    book_available: false,
    expires_at: new Date(Date.now() + 2000).toISOString(),
  },
});
let tree: ReturnType<typeof create>;
let current: string;
function Reader() {
  current = usePlan();
  return null;
}
async function render() {
  await act(async () => {
    const root = (
      <LearningPlan>
        <Reader />
      </LearningPlan>
    );
    if (tree) tree.update(root);
    else tree = create(root);
  });
}
beforeEach(() => {
  jest.useFakeTimers();
  read.mockReset().mockReturnValue({ single });
  single.mockReset();
  mockOwner = 'one';
  mockPath = '/ruta';
});
afterEach(async () => {
  await act(async () => tree?.unmount());
  tree = undefined;
  jest.useRealTimers();
});
it('keeps guest practice independent of the network', async () => {
  mockOwner = 'guest';
  await render();
  expect(current).toBe('free');
  expect(read).not.toHaveBeenCalled();
});
it('rechecks when returning from billing and expires without leaving the screen', async () => {
  single.mockResolvedValueOnce({
    ...paid(),
    data: { ...paid().data, origin: 'free', expires_at: null },
  });
  await render();
  expect(current).toBe('free');
  mockPath = '/cuenta';
  single.mockResolvedValueOnce({ error: true });
  await render();
  expect(current).toBe('offline');
  mockPath = '/entrenamiento';
  single.mockResolvedValueOnce(paid());
  await render();
  expect(current).toBe('premium');
  single.mockResolvedValueOnce({ error: true });
  await act(async () => jest.advanceTimersByTime(2000));
  expect(current).toBe('offline');
});
it('never reuses a late response from another account', async () => {
  const first = paid();
  let resolve!: (data: unknown) => void;
  single.mockReturnValueOnce(
    new Promise((r) => {
      resolve = r;
    }),
  );
  await render();
  mockOwner = 'two';
  single.mockResolvedValueOnce({ data: { ...paid().data, origin: 'free', expires_at: null } });
  await render();
  await act(async () => resolve(first));
  expect(current).toBe('free');
});
