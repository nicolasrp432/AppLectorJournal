import { record, type Outcome } from '../lib/serials';
import { useTrail } from './useTrail';
import { useReaderSettings } from './useReaderSettings';

export function saveOutcome(owner: string, outcome: Outcome, now = Date.now()) {
  if (!owner || useTrail.getState().owner !== owner) return false;
  const { readers, save } = useReaderSettings.getState();
  const { journal = {}, practiceTimes = [] } = readers[owner] ?? {};
  const updated = record(journal, outcome, now);
  if (updated === journal) return false;
  save(owner, {
    journal: updated,
    practiceTimes: [...new Set([...practiceTimes, now])].sort((a, b) => a - b),
  });
  return true;
}
