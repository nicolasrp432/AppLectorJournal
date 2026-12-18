import React from 'react';
import { useTrainingStatus, useTrainingSync, refreshTraining } from '../useTrainingSync';
import { useTrail } from '../useTrail';
import { useReaderSettings, addAttempts } from '../useReaderSettings';
import { exchangeTraining } from '../../lib/trainingCloud';
import { worldState } from '../../lib/worlds';
import type { Attempt } from '../../lib/training';

jest.mock('../../lib/trainingCloud', () => ({ exchangeTraining: jest.fn() }));
jest.mock('../../lib/supabase', () => ({ supabase: {} }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const { act, create } = jest.requireActual('react-test-renderer');
function Client() {
  useTrainingSync();
  return null;
}
const exchange = exchangeTraining as jest.Mock;
const step = (n: number): Attempt => ({
  kind: 'practice',
  exercise: 'world3step' + n,
  level: 0,
  at: n * 1000,
});
let tree: { unmount: () => void };
const tick = async (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const enable = (id: string) => useReaderSettings.getState().save(id, { trainingSync: true });
beforeEach(async () => {
  jest.useFakeTimers();
  exchange.mockReset();
  useReaderSettings.setState({ readers: {}, failed: false });
  useTrail.setState({ owner: 'a', ready: true });
  useTrainingStatus.setState({ status: 'off', refresh: 0, owner: undefined, syncedAt: undefined });
  await act(async () => {
    tree = create(<Client />);
  });
});
afterEach(async () => {
  await act(async () => tree.unmount());
  jest.useRealTimers();
});
it('mantiene los datos locales hasta activar y recupera la conexión sin duplicar la descarga', async () => {
  exchange.mockRejectedValueOnce(Error('offline')).mockResolvedValue([step(1)]);
  await tick(1500);
  expect(exchange).not.toHaveBeenCalled();
  await act(async () => enable('a'));
  await tick(600);
  expect(useTrainingStatus.getState().status).toBe('pending');
  await tick(5100);
  expect(useTrainingStatus.getState().status).toBe('ok');
  expect(useReaderSettings.getState().readers.a.mapWorld).toBe(3);
  await tick(1000);
  expect(exchange).toHaveBeenCalledTimes(2);
  await act(async () => addAttempts('a', [step(2)]));
  await tick(600);
  expect(exchange.mock.calls[2][1]).toEqual([step(1), step(2)]);
  expect(worldState(3, useReaderSettings.getState().readers.a.attempts!).completed).toBe(2);
  await act(async () => refreshTraining());
  await tick(600);
  expect(exchange).toHaveBeenCalledTimes(4);
});
it('descarta el resultado tardío al cambiar de cuenta y nunca activa invitados', async () => {
  let release!: (attempts: Attempt[]) => void;
  exchange.mockImplementation(
    () =>
      new Promise((resolve) => {
        release = resolve;
      }),
  );
  await act(async () => enable('a'));
  await tick(600);
  expect(useTrainingStatus.getState().status).toBe('busy');
  await act(async () => {
    useTrail.setState({ owner: 'guest' });
    enable('guest');
  });
  expect(exchange.mock.calls[0][2].aborted).toBe(true);
  await act(async () => release([step(1)]));
  await tick(60000);
  expect(exchange).toHaveBeenCalledTimes(1);
  expect(useReaderSettings.getState().readers.guest.attempts).toBeUndefined();
  expect(useReaderSettings.getState().readers.a.attempts).toBeUndefined();
  expect(useTrainingStatus.getState().status).toBe('off');
});
it('pausar cancela el reintento pendiente y conserva la práctica', async () => {
  exchange.mockRejectedValue(Error('offline'));
  await act(async () => {
    enable('a');
    addAttempts('a', [step(1)]);
  });
  await tick(600);
  await act(async () => useReaderSettings.getState().save('a', { trainingSync: false }));
  await tick(61000);
  expect(exchange).toHaveBeenCalledTimes(1);
  expect(useReaderSettings.getState().readers.a.attempts).toEqual([step(1)]);
});
