import { exchangeTraining } from '../trainingCloud';
import { supabase } from '../supabase';
import { mergeAttempts, type Attempt } from '../training';
jest.mock('../supabase', () => ({
  supabase: { auth: { getSession: jest.fn() }, from: jest.fn() },
}));
const session = supabase.auth.getSession as jest.Mock;
const from = supabase.from as jest.Mock;
const one: Attempt = {
  kind: 'schulte',
  size: 3,
  direction: 0,
  errors: 0,
  seconds: 10,
  guided: true,
  at: 1,
};
const controller = new AbortController();
beforeEach(() => {
  jest.resetAllMocks();
  session.mockResolvedValue({ data: { session: { user: { id: 'a' } } } });
});
it('no comparte invitados, intentos cancelados ni cambios de cuenta', async () => {
  const aborted = new AbortController();
  aborted.abort();
  for (const user of ['guest', 'local', 'b', ''])
    await expect(exchangeTraining(user, [one], controller.signal)).rejects.toThrow();
  await expect(exchangeTraining('a', [one], aborted.signal)).rejects.toThrow();
  expect(from).not.toHaveBeenCalled();
});
it('combina dos clientes simulados y solo sube resultados pendientes', async () => {
  type Row = { user_id: string; finished_ms: number; payload: unknown };
  const db: Row[] = [];
  const writes = jest.fn((rows: Row[]) => {
    db.push(...rows);
    return { abortSignal: () => ({ error: null }) };
  });
  from.mockImplementation(() => {
    let last = 0;
    const query = {
      select: () => query,
      eq: (key: string, user: string) => {
        expect(key).toBe('user_id');
        expect(user).toBe('a');
        return query;
      },
      gt: (_: string, n: number) => {
        last = n;
        return query;
      },
      order: () => query,
      limit: () => query,
      abortSignal: () => ({
        data: db
          .filter((r) => r.finished_ms > last)
          .sort((a, b) => a.finished_ms - b.finished_ms)
          .slice(0, 1),
      }),
      upsert: writes,
    };
    return query;
  });
  const sync = async (log: Attempt[]) =>
    mergeAttempts(log, await exchangeTraining('a', log, controller.signal));
  const a = await sync([one]);
  const b = await sync([
    { ...one, at: 3 },
    { ...one, at: 2 },
  ]);
  expect(await sync(a)).toEqual(b);
  expect(await sync(b)).toEqual(b);
  expect(writes).toHaveBeenCalledTimes(2);
  expect(db).toHaveLength(3);
  expect(db[0].payload).not.toHaveProperty('at');
});
it('no escribe tras un error de lectura', async () => {
  from.mockImplementation(() => {
    throw new Error('unavailable');
  });
  await expect(exchangeTraining('a', [one], controller.signal)).rejects.toThrow('unavailable');
});
it('preserves sync of existing tests alongside diagnostics handled by learning_state', async () => {
  const writes = jest.fn(() => ({ abortSignal: () => ({ error: null }) }));
  const query = {
    select: () => query,
    eq: () => query,
    gt: () => query,
    order: () => query,
    limit: () => query,
    abortSignal: () => ({ data: [] }),
    upsert: writes,
  };
  from.mockReturnValue(query);
  const original = { kind: 'baseline', at: 10, index: 1, hits: 3, seconds: 50, ppm: 135 } as const;
  await exchangeTraining(
    'a',
    [original, { ...original, index: 7, at: 12 }, one],
    controller.signal,
  );
  expect(writes).toHaveBeenCalledWith(
    [expect.objectContaining({ finished_ms: 10 }), expect.objectContaining({ finished_ms: 1 })],
    expect.anything(),
  );
});
