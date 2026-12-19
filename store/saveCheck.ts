import { checkups, type Check } from '../lib/adaptive';
import { useReaderSettings } from './useReaderSettings';
import { useTrail } from './useTrail';

export function saveCheck(owner: string, item: Check) {
  if (!owner || owner !== useTrail.getState().owner) return false;
  const { readers, save } = useReaderSettings.getState();
  const { attempts = [], checks = [], practiceTimes = [] } = readers[owner] ?? {};
  const probe = checkups(attempts, checks, item.at).probe;
  if (
    !probe ||
    probe.at !== item.read ||
    probe.index !== item.index ||
    ![item.hits, item.skipped].every((n) => Number.isInteger(n) && n >= 0) ||
    item.hits + item.skipped > 2
  )
    return false;
  save(owner, {
    checks: [...checks, item],
    practiceTimes: [...new Set([...practiceTimes, item.at])].sort((a, b) => a - b),
  });
  return true;
}
