import React from 'react';
import {
  useTrainingSync,
  useDetourStatus,
  useTrainingStatus,
  refreshTraining,
} from '../useTrainingSync';
import { useReaderSettings, recordDiscovery, addAttempts } from '../useReaderSettings';
import { useTrail } from '../useTrail';
import { supabase } from '../../lib/supabase';
import { exchangeTraining } from '../../lib/trainingCloud';

jest.mock('../../lib/trainingCloud', () => ({ exchangeTraining: jest.fn() }));
jest.mock('../../lib/supabase', () => ({
  supabase: { from: jest.fn(), auth: { getSession: jest.fn() } },
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const { act, create } = jest.requireActual('react-test-renderer');
function Client() {
  useTrainingSync();
  return null;
}
let tree: { unmount: () => void };
const owner = 'reader';
const tick = (ms = 600) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const save = (trainingSync: boolean) => useReaderSettings.getState().save(owner, { trainingSync });
const enable = async () => {
  await act(async () => save(true));
  await tick();
};
const data = () => useReaderSettings.getState().readers[owner];
const from = supabase.from as jest.Mock;
const session = supabase.auth.getSession as jest.Mock;
const train = exchangeTraining as jest.Mock;
const read = jest.fn(),
  write = jest.fn();
const upsert = jest.fn(() => ({ abortSignal: write }));
const eq = jest.fn(() => ({ abortSignal: read }));
const select = jest.fn(() => ({ eq }));
beforeEach(async () => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  from.mockReturnValue({ select, upsert });
  select.mockReturnValue({ eq });
  eq.mockReturnValue({ abortSignal: read });
  upsert.mockReturnValue({ abortSignal: write });
  train.mockResolvedValue([]);
  session.mockResolvedValue({ data: { session: { user: { id: owner } } } });
  read.mockResolvedValue({ data: [] });
  write.mockResolvedValue({ error: null });
  useReaderSettings.setState({ readers: {}, failed: false });
  useTrail.setState({ owner, ready: true });
  await act(async () => {
    tree = create(<Client />);
  });
});
afterEach(async () => {
  await act(async () => tree.unmount());
  jest.useRealTimers();
});
it('combina máximos de cuatro retos al activar sin duplicar la práctica ni modificar la ruta', async () => {
  recordDiscovery(owner, 'tray', 2, 45);
  recordDiscovery(owner, 'switch', 1, 49);
  await tick();
  expect(from).not.toHaveBeenCalled();
  read.mockResolvedValue({
    data: [
      { game: 'tray', level: 1 },
      { game: 'radar', level: 3 },
      { game: 'radar', level: 2 },
      { game: 'intruder', level: 1 },
      { game: 'switch', level: 3 },
    ],
  });
  await enable();
  expect(from).toHaveBeenCalledWith('detour_levels');
  expect(eq).toHaveBeenCalledWith('user_id', owner);
  expect(select).toHaveBeenCalledWith('game,level');
  expect(upsert).toHaveBeenCalledWith([{ user_id: owner, game: 'tray', level: 2 }], {
    ignoreDuplicates: true,
    onConflict: 'user_id,game,level',
  });
  expect(data().discoveries).toEqual({ tray: 2, radar: 3, intruder: 1, switch: 3 });
  expect(data().practiceTimes).toEqual([45, 49]);
  expect(data().attempts).toBeUndefined();
  expect(useDetourStatus.getState().status).toBe('ok');
  await act(async () => recordDiscovery(owner, 'tray', 1, 51));
  await tick();
  expect(read).toHaveBeenCalledTimes(1);
  expect(train).toHaveBeenCalledTimes(1);
  await act(async () => recordDiscovery(owner, 'tray', 3, 55));
  await tick();
  expect(read).toHaveBeenCalledTimes(2);
  expect(train).toHaveBeenCalledTimes(1);
});
it('una tabla que aún admite tres niveles guarda el tercero y conserva el sexto en el dispositivo', async () => {
  write.mockResolvedValueOnce({ error: { code: '23514' } });
  recordDiscovery(owner, 'radar', 6, 20);
  recordDiscovery(owner, 'tray', 2, 30);
  await enable();
  expect(upsert).toHaveBeenCalledTimes(2);
  expect(upsert).toHaveBeenLastCalledWith(
    [
      { user_id: owner, game: 'tray', level: 2 },
      { user_id: owner, game: 'radar', level: 3 },
    ],
    expect.anything(),
  );
  expect(useDetourStatus.getState().status).toBe('ok');
  expect(data().discoveries).toEqual({ radar: 6, tray: 2 });
  // The next exchange has nothing lower to send again.
  read.mockResolvedValue({
    data: [
      { game: 'tray', level: 2 },
      { game: 'radar', level: 3 },
    ],
  });
  write.mockResolvedValueOnce({ error: { code: '23514' } });
  await act(async () => refreshTraining());
  await tick();
  expect(upsert).toHaveBeenCalledTimes(3);
  expect(useDetourStatus.getState().status).toBe('ok');
  expect(data().discoveries).toEqual({ radar: 6, tray: 2 });
});
it('una tabla todavía no publicada no bloquea el intercambio de training_events', async () => {
  read.mockResolvedValueOnce({ error: { code: 'PGRST205' } });
  recordDiscovery(owner, 'radar', 2, 200);
  await enable();
  expect(useDetourStatus.getState().status).toBe('unavailable');
  expect(useTrainingStatus.getState().status).toBe('ok');
  await act(async () =>
    addAttempts(owner, [{ kind: 'practice', exercise: 'world3step1', level: 0, at: 400 }]),
  );
  await tick(61000);
  expect(train).toHaveBeenCalledTimes(2);
  expect(read).toHaveBeenCalledTimes(1);
  await act(async () => refreshTraining());
  await tick();
  expect(useDetourStatus.getState().status).toBe('ok');
  expect(write).toHaveBeenCalledTimes(1);
});
it('reintenta una subida fallida, sin enviar la marca de otra cuenta', async () => {
  write.mockResolvedValueOnce({ error: Error('offline') });
  recordDiscovery(owner, 'intruder', 1, 50);
  await enable();
  expect(useDetourStatus.getState().status).toBe('pending');
  await tick(5100);
  expect(useDetourStatus.getState().status).toBe('ok');
  expect(write).toHaveBeenCalledTimes(2);
  expect(train).toHaveBeenCalledTimes(1);
  session.mockResolvedValue({ data: { session: { user: { id: 'other' } } } });
  await act(async () => recordDiscovery(owner, 'intruder', 2, 60));
  await tick();
  expect(read).toHaveBeenCalledTimes(2);
  expect(write).toHaveBeenCalledTimes(2);
});
it.each(['pausa', 'invitado', 'nuevo intento'])(
  'descarta una respuesta tardía tras %s',
  async (action) => {
    let release!: (arg: unknown) => void;
    read.mockReturnValueOnce(
      new Promise((resolve) => {
        release = resolve;
      }),
    );
    recordDiscovery(owner, 'switch', 1, 30);
    await enable();
    await act(async () => {
      if (action === 'pausa') save(false);
      if (action === 'invitado') {
        useTrail.setState({ owner: 'guest' });
        useReaderSettings.getState().save('guest', { trainingSync: true });
      }
      if (action === 'nuevo intento') recordDiscovery(owner, 'switch', 3, 60);
    });
    expect(read.mock.calls[0][0].aborted).toBe(true);
    await act(async () => release({ data: [{ game: 'radar', level: 2 }] }));
    expect(write).not.toHaveBeenCalled();
    expect(data().discoveries?.radar).toBeUndefined();
    await tick(1000);
    if (action === 'nuevo intento') {
      expect(data().discoveries).toEqual({ switch: 3 });
      expect(upsert).toHaveBeenCalledWith(
        [{ user_id: owner, game: 'switch', level: 3 }],
        expect.anything(),
      );
    } else {
      expect(useDetourStatus.getState().status).toBe('off');
      expect(write).not.toHaveBeenCalled();
      expect(read).toHaveBeenCalledTimes(1);
    }
  },
);
