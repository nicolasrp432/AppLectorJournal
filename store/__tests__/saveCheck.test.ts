import { saveCheck } from '../saveCheck';
import { useReaderSettings } from '../useReaderSettings';
import { useTrail } from '../useTrail';
import { baseline } from '../../lib/training';
jest.mock('../../lib/supabase', () => ({ supabase: {} }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
it('credits a delayed check once and only to the same reader', () => {
  const read = 1000;
  const attempt = { ...baseline(3, 50, 2), at: read };
  const at = read + 7 * 86400000;
  const item = { read, at, index: 3, hits: 1, skipped: 1 };
  useTrail.setState({ owner: 'a', ready: true });
  useReaderSettings.setState({ readers: {} });
  useReaderSettings.getState().save('a', { attempts: [attempt] });
  expect(saveCheck('b', item)).toBe(false);
  expect(saveCheck('a', { ...item, at: at - 1 })).toBe(false);
  expect(saveCheck('a', { ...item, hits: 2 })).toBe(false);
  expect(saveCheck('a', item)).toBe(true);
  expect(saveCheck('a', item)).toBe(false);
  expect(useReaderSettings.getState().readers.a).toMatchObject({
    practiceTimes: [at],
    checks: [item],
    attempts: [attempt],
  });
});
