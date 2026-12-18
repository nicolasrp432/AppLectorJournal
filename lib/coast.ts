import type { Attempt } from './training';

const reviewDelay = 24 * 60 * 60 * 1000;
const rewards = [10, 10, 10, 10, 20, 10, 10, 10, 10, 10, 10, 30];

export function coastXP(step: number) {
  return rewards[step - 1] ?? 0;
}

function qualifies(step: number, a: Attempt, due: number | null): boolean {
  switch (step) {
    case 1:
      // The starting point is a measurement, even when every answer was missed.
      return a.kind === 'baseline';
    case 2:
    case 7:
      return (
        a.kind === 'schulte' &&
        a.direction === (step === 2 ? 0 : 1) &&
        a.size >= 3 &&
        a.errors === 0
      );
    case 3:
    case 6:
      return (
        a.kind === 'attention' &&
        a.total === 5 &&
        a.mode === (step === 3 ? 'shapes' : 'center') &&
        a.hits >= (step === 3 ? 4 : 3) &&
        a.hits <= a.total
      );
    case 4:
      return a.kind === 'rhythm' && a.right;
    case 8:
      // Older attempts saved the preferred span regardless of the mode actually used.
      return (
        a.kind === 'rhythm' &&
        a.right &&
        a.mode === 'guide' &&
        a.guidedFinish === true &&
        a.span >= 2 &&
        a.span <= 4
      );
    case 5:
    case 9:
    case 10:
    case 11:
    case 12:
      return (
        a.kind === 'practice' &&
        a.exercise === 'coast' + step &&
        a.level === 0 &&
        (step !== 11 || (due !== null && a.at >= due))
      );
    default:
      return false;
  }
}

// Replay one reader's events. As in training_events, a timestamp identifies one attempt.
// Replaying after a sync cannot pay a step twice or consume a future step out of order.
export function coastState(attempts: readonly Attempt[]) {
  const unordered = attempts.some((a, i) => i > 0 && a.at < attempts[i - 1].at);
  const log = unordered ? [...attempts].sort((a, b) => a.at - b.at) : attempts;
  let completed = 0;
  let xp = 0;
  let due: number | null = null;
  let previous: number | undefined;
  for (const a of log) {
    if (!Number.isSafeInteger(a.at) || a.at < 0 || a.at === previous) continue;
    previous = a.at;
    if (!qualifies(completed + 1, a, due)) continue;
    completed++;
    xp += coastXP(completed);
    if (completed === 9) due = a.at + reviewDelay;
    if (completed === 11) due = null;
    if (completed === rewards.length) break;
  }
  return { completed, xp, chest: completed >= 5, finished: completed === rewards.length, due };
}
