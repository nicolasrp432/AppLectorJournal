import { recordDiscovery, useReaderSettings } from '../useReaderSettings';
import { useTrail } from '../useTrail';
jest.mock('../../lib/supabase', () => ({ supabase: {} }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
it('retains the best local result, protects the active account and leaves the cloud queue alone', () => {
  useTrail.setState({ owner: 'pilot', ready: true });
  useReaderSettings.setState({ readers: {} });
  recordDiscovery('pilot', 'radar', 2, 100);
  recordDiscovery('pilot', 'radar', 1, 200);
  recordDiscovery('pilot', 'tray', 3, 300);
  recordDiscovery('pilot', 'tray', 7, 400);
  recordDiscovery('pilot', 'switch', 6, 450);
  recordDiscovery('someoneElse', 'tray', 2, 500);
  const { readers } = useReaderSettings.getState();
  expect(Object.keys(readers)).toEqual(['pilot']);
  expect(readers.pilot.discoveries).toEqual({ tray: 3, radar: 2, switch: 6 });
  expect(readers.pilot.practiceTimes).toEqual([100, 200, 300, 450]);
  expect(readers.pilot.attempts).toBeUndefined();
});
