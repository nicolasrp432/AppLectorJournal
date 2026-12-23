const mockInvoke = jest.fn();
const mockRemove = jest.fn(async (_files: string[]) => ({ data: null, error: null }));
const mockDelete = jest.fn();
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../../lib/supabase', () => ({
  invokeEdgeFunction: (...args: unknown[]) => mockInvoke(...args),
  supabase: {
    auth: { getSession: async () => ({ data: { session: { user: { id: 'u' } } } }) },
    storage: { from: () => ({ remove: (files: string[]) => mockRemove(files) }) },
    from: (table: string) => ({
      select: () => ({ eq: async () => ({ data: [{ image_url: 'u/m1.jpg' }, { image_url: 'https://ejemplo.org/a.jpg' }, { image_url: null }] }) }),
      delete: () => ({ eq: async () => mockDelete(table) }),
    }),
  },
}));
// eslint-disable-next-line import/first
import { useLociStore } from '../useLociStore';

const memory = { id: 'm1', palace_id: 'p1', room: 'Entrada', item: 'Mercurio', story: '' };
beforeEach(() => {
  jest.clearAllMocks();
  useLociStore.setState({ palaces: [{ id: 'p1', topic: 'Planetas', theme: 'casa', created_at: '', memories: [memory] }] });
});

it('muestra la imagen creada en su lugar', async () => {
  mockInvoke.mockResolvedValue({ data: { url: 'https://firma/m1' }, error: null });
  expect(await useLociStore.getState().createMemoryImage('p1', 'm1')).toBeNull();
  expect(mockInvoke).toHaveBeenCalledWith('ai-loci-images', { memoryId: 'm1' });
  expect(useLociStore.getState().palaces[0].memories[0].image_url).toBe('https://firma/m1');
});

it('sin cupo, avisa y deja el lugar como estaba', async () => {
  mockInvoke.mockResolvedValue({ data: null, error: new Error('Edge Function falló con estado 429: Has usado tu cupo de IA de hoy.') });
  expect(await useLociStore.getState().createMemoryImage('p1', 'm1')).toMatch(/^Has usado tu cupo/);
  expect(useLociStore.getState().palaces[0].memories[0].image_url).toBeUndefined();
});

it('al eliminar un palacio borra también sus archivos privados', async () => {
  await useLociStore.getState().deletePalace('p1');
  expect(mockRemove).toHaveBeenCalledWith(['u/m1.jpg']);
  expect(mockDelete).toHaveBeenCalledWith('user_memory_palaces');
});
