import { saveOutcome } from '../serialProgress';
import { useReaderSettings } from '../useReaderSettings';
import { useTrail } from '../useTrail';
import type { ReadingResult } from '../../lib/serials';
jest.mock('../../lib/supabase', () => ({ supabase: {} }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
it('saves a story once to the right reader without changing route steps or training consent', () => {
  useTrail.setState({ owner: 'local', ready: true });
  useReaderSettings.setState({ readers: {} });
  useReaderSettings
    .getState()
    .save('local', { mapWorld: 4, trainingSync: false, practiceTimes: [124] });
  const attempt: ReadingResult = {
    kind: 'reading',
    session: { number: 1, world: 5, mode: 'story', indices: [0, 1, 2, 3], seed: 200 },
    answers: [0, 1, 2, 3].map((index) => ({ index, right: false, assisted: false })),
  };
  expect(saveOutcome('guest', attempt, 150)).toBe(false);
  expect(saveOutcome('local', attempt, 180)).toBe(true);
  expect(saveOutcome('local', attempt, 210)).toBe(false);
  const { readers } = useReaderSettings.getState();
  expect(readers.guest).toBeUndefined();
  expect(readers.local).toMatchObject({
    practiceTimes: [124, 180],
    mapWorld: 4,
    trainingSync: false,
    journal: { 5: { seals: 0 } },
  });
  expect(readers.local.attempts).toBeUndefined();
});
