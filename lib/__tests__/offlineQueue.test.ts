import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../supabase';
import { disconnected } from '../offline';
import { enqueueMutation, flushMutations, pendingMutationCount } from '../taskQueue';
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../supabase', () => ({
  supabase: { auth: { getSession: jest.fn() }, rpc: jest.fn(), from: jest.fn() },
}));
jest.mock('../offline', () => ({ disconnected: jest.fn(), localReader: () => null }));
const network = disconnected as jest.Mock;
const rpc = supabase.rpc as jest.Mock;
const credit = (owner: string) =>
  enqueueMutation({ table: 'profiles', type: 'update', match: { id: owner }, xpDelta: 10 });
function login(id: string) {
  (supabase.auth.getSession as jest.Mock).mockResolvedValue({
    data: { session: { user: { id } } },
  });
}
beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  login('a');
  network.mockReturnValue(true);
});
it('reintenta más de cinco cortes y conserva una sola clave de XP', async () => {
  await credit('a');
  await flushMutations();
  expect(rpc).not.toHaveBeenCalled();
  network.mockReturnValue(false);
  rpc.mockRejectedValue(Error('sin red'));
  for (let i = 0; i < 7; i++) await flushMutations();
  expect(await pendingMutationCount('a')).toBe(1);
  rpc.mockResolvedValue({ error: null });
  await Promise.all([flushMutations(), flushMutations()]);
  expect(new Set(rpc.mock.calls.map(([, args]) => args.p_event)).size).toBe(1);
  expect(await pendingMutationCount()).toBe(0);
});
it('separa cuentas y conserva nuevas operaciones durante un envío', async () => {
  await Promise.all([credit('a'), credit('b')]);
  network.mockReturnValue(false);
  rpc.mockImplementationOnce(async () => {
    network.mockReturnValue(true);
    await credit('a');
    return { error: null };
  });
  await flushMutations();
  expect(await pendingMutationCount('a')).toBe(1);
  expect(await pendingMutationCount('b')).toBe(1);
  login('b');
  network.mockReturnValue(false);
  rpc.mockResolvedValue({ error: null });
  await flushMutations();
  expect(rpc.mock.calls.map(([, args]) => args.p_reader)).toEqual(['a', 'b']);
  expect(await pendingMutationCount('a')).toBe(1);
});
it('el marcador no pisa una lectura posterior de otro dispositivo', async () => {
  const at = '2026-12-10T12:00:00.000Z';
  await enqueueMutation({
    table: 'library_items',
    type: 'update',
    payload: { last_read_at: at, progress: 0.3 },
    match: { id: 'libro', user_id: 'a' },
  });
  const query = {
    eq: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    or: jest.fn().mockResolvedValue({ error: null }),
  };
  (supabase.from as jest.Mock).mockReturnValue(query);
  network.mockReturnValue(false);
  await flushMutations();
  expect(query.eq).toHaveBeenCalledWith('user_id', 'a');
  expect(query.or).toHaveBeenCalledWith('last_read_at.is.null,last_read_at.lte.' + at);
  expect(await pendingMutationCount()).toBe(0);
});
