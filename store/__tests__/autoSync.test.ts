import AsyncStorage from '@react-native-async-storage/async-storage';
import { startReaderSync, useReaderSettings } from '../useReaderSettings';
import { useTrail } from '../useTrail';
import { exchange } from '../../lib/missionCloud';
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../lib/missionCloud', () => ({ exchange: jest.fn(async (trail) => trail) }));
const open = async (id: string) => {
  const opening = useTrail.getState().open(id);
  startReaderSync(id);
  await opening;
};
it('starts both channels on first login, isolates guests and preserves explicit pauses', async () => {
  await useReaderSettings.persist.rehydrate();
  await open('guest');
  expect(useReaderSettings.getState().readers.guest).toBeUndefined();
  expect(exchange).not.toHaveBeenCalled();
  await open('a');
  expect(useReaderSettings.getState().readers.a.trainingSync).toBe(true);
  expect(useTrail.getState().syncEnabled).toBe(true);
  expect(exchange).toHaveBeenCalledTimes(1);
  await useTrail.getState().setSync(false);
  useReaderSettings.getState().save('a', { trainingSync: false });
  await open('b');
  expect(useReaderSettings.getState().readers.b.trainingSync).toBe(true);
  expect(useTrail.getState().syncEnabled).toBe(true);
  await open('a');
  expect(useReaderSettings.getState().readers.a.trainingSync).toBe(false);
  expect(useTrail.getState().syncEnabled).toBe(false);
  expect(await AsyncStorage.getItem('lectorapp:missions:sync:v1:a')).toBe('off');
  expect(exchange).toHaveBeenCalledTimes(2);
  await open('guest');
});
