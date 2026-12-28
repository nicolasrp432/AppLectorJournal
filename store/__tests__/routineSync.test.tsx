import React from 'react';
import { useAcademy, useAcademyStorage } from '../useAcademy';
import { useLearningStatus, useLearningSync } from '../useLearningSync';
import { adoptGuestRoutine, recordRoutine, useReaderSettings } from '../useReaderSettings';
import { useTrail } from '../useTrail';
import { routineState, type Entry } from '../../lib/routine';

// One row of learning_state, with the same revision check as the real table.
let mockRow: { revision: number; payload: any } | null = null;
jest.mock('../../lib/supabase', () => {
  const builder = (kind: 'read' | 'insert' | 'update', body?: any) => {
    const filters: Record<string, unknown> = {};
    const query: any = {
      select: () => query,
      abortSignal: () => query,
      eq: (key: string, value: unknown) => {
        filters[key] = value;
        return query;
      },
      maybeSingle: async () => {
        // What the server keeps is JSON, not the object of this device.
        if (kind === 'insert') {
          if (mockRow) return { data: null, error: { code: '23505' } };
          mockRow = JSON.parse(JSON.stringify({ revision: 1, payload: body.payload }));
        }
        if (kind === 'update') {
          if (mockRow?.revision !== filters.revision) return { data: null, error: null };
          mockRow = JSON.parse(JSON.stringify(body));
        }
        return { data: mockRow && JSON.parse(JSON.stringify(mockRow)), error: null };
      },
    };
    return query;
  };
  return {
    supabase: {
      auth: { getSession: async () => ({ data: { session: { user: { id: 'a' } } }, error: null }) },
      from: () => ({
        select: () => builder('read'),
        insert: (body: any) => builder('insert', body),
        update: (body: any) => builder('update', body),
      }),
    },
  };
});
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const { act, create } = jest.requireActual('react-test-renderer');
function Client() {
  useLearningSync();
  return null;
}
const now = new Date(2027, 0, 4, 21).getTime();
const session = (at: number, from: number): Entry => ({
  at,
  kind: 'read',
  from,
  count: 2,
  words: 200,
  seconds: 90.4,
  hits: 2,
  total: 2,
  warm: 41.25,
  warmup: { id: 'grid', rung: 0, mark: 41.25 },
  pace: 190,
});
let tree: { unmount: () => void };
const tick = () =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(2000);
  });
const log = () => useReaderSettings.getState().readers.a?.routine?.log ?? [];
// A second device starts empty and only shares the server with the first.
async function freshDevice() {
  await act(async () => {
    useReaderSettings.setState({ readers: {}, failed: false });
    useAcademy.setState({ readers: {}, marks: {} });
    useReaderSettings.getState().save('a', { trainingSync: true });
  });
}
beforeEach(async () => {
  jest.useFakeTimers();
  mockRow = null;
  useTrail.setState({ owner: 'a', ready: true });
  useAcademyStorage.setState({ ready: true, unavailable: false });
  await freshDevice();
  await act(async () => {
    tree = create(<Client />);
  });
});
afterEach(async () => {
  await act(async () => tree.unmount());
  jest.useRealTimers();
});
it('takes a finished session to the account and to the next device', async () => {
  await act(async () => recordRoutine('a', session(now, 0)));
  await tick();
  expect(useLearningStatus.getState().status).toBe('ok');
  expect(mockRow!.payload.preferences.values.routine.log).toEqual([session(now, 0)]);
  await freshDevice();
  expect(log()).toEqual([]);
  await tick();
  expect(log()).toEqual([session(now, 0)]);
  expect(routineState({ log: log() }, now + 86400000)).toMatchObject({ next: 2, number: 2 });
});
it('keeps the sessions of two devices that were used apart', async () => {
  await act(async () => recordRoutine('a', session(now, 0)));
  await tick();
  await freshDevice();
  await act(async () => recordRoutine('a', session(now + 86400000, 2)));
  await tick();
  expect(log().map((e) => e.from)).toEqual([0, 2]);
  expect(mockRow!.payload.preferences.values.routine.log).toHaveLength(2);
});
it('moves the sessions of a guest into the account, once', async () => {
  await act(async () =>
    useReaderSettings.getState().save('guest', {
      routine: { anchor: 'Con el primer café', set: now, log: [session(now, 0)] },
    }),
  );
  await act(async () => adoptGuestRoutine('a'));
  await tick();
  expect(mockRow!.payload.preferences.values.routine).toEqual({
    anchor: 'Con el primer café',
    set: now,
    log: [session(now, 0)],
  });
  expect(useReaderSettings.getState().readers.guest.routine).toBeUndefined();
  await act(async () => adoptGuestRoutine('a'));
  expect(log()).toHaveLength(1);
});
