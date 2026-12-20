import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLibraryStore } from '../../store/useLibraryStore';
import { useTrail } from '../../store/useTrail';
import { useProfileStore } from '../../store/useProfileStore';
import { readingContext } from '../readingContext';
import { guestLibraryKey } from '../personalCards';
import { simpleHash } from '../text';
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../store/useTrail', () => ({ useTrail: { getState: jest.fn() } }));
jest.mock('../../store/useLibraryStore', () => ({ useLibraryStore: { getState: jest.fn() } }));
jest.mock('../../store/useProfileStore', () => ({ useProfileStore: { getState: jest.fn() } }));
const origin = { bookId: 'a', startWord: 1, endWord: 3, textHash: simpleHash('solo esto') };
const ensureContent = jest.fn().mockResolvedValue('ver solo esto hoy');
function reader(owner: string) {
  (useTrail.getState as jest.Mock).mockReturnValue({ owner });
  (useProfileStore.getState as jest.Mock).mockReturnValue({ profile: { id: owner } });
}
beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  (useLibraryStore.getState as jest.Mock).mockReturnValue({
    get: () => ({ user_id: 'ana' }),
    ensureContent,
  });
  reader('ana');
});
it('lee el fragmento de la cuenta activa y rechaza el de otra cuenta', async () => {
  expect(await readingContext('ana', origin)).toBe('solo esto');
  reader('otro');
  expect(await readingContext('ana', origin)).toBeNull();
  expect(await readingContext('otro', origin)).toBeNull();
  expect(ensureContent).toHaveBeenCalledTimes(1);
});
it('no revela una lectura si cambia la sesión durante la descarga', async () => {
  ensureContent.mockImplementationOnce(async () => {
    reader('otro');
    return 'ver solo esto hoy';
  });
  expect(await readingContext('ana', origin)).toBeNull();
});
it('el invitado no consulta la cuenta, ni muestra contenido borrado o modificado', async () => {
  reader('guest');
  const local = { ...origin, bookId: 'guest-1' };
  expect(await readingContext('guest', local)).toBeNull();
  for (const story of ['ver solo esto hoy', 'ver otra cosa hoy']) {
    await AsyncStorage.setItem(guestLibraryKey, JSON.stringify([{ id: local.bookId, story }]));
    expect(await readingContext('guest', local)).toBe(story.includes('solo') ? 'solo esto' : null);
  }
  expect(ensureContent).not.toHaveBeenCalled();
});
