import { coastXP } from './coast';
import type { Attempt } from './training';

// El despertar y El valle conservan sus propios historiales y sus reglas de repaso.
export const extraWorlds = [2, 3, 4, 6] as const;
export type ExtraWorld = (typeof extraWorlds)[number];
const lastStep = 12;

export function worldExercise(world: ExtraWorld, step: number): string {
  if (!extraWorlds.includes(world) || !Number.isInteger(step) || step < 1 || step > lastStep) {
    throw new RangeError('Paso de aventura desconocido');
  }
  return 'world' + world + 'step' + step;
}

const emptyWorld = () => ({ completed: 0, xp: 0, chest: false, finished: false, due: null });
type WorldProgress = ReturnType<typeof emptyWorld>;

// Un solo recorrido por lector. Cada mundo avanza por separado y conserva el
// orden de sus pasos aunque lleguen resultados de varios dispositivos.
export function worldStates(attempts: readonly Attempt[]): Record<ExtraWorld, WorldProgress> {
  const worlds = { 2: emptyWorld(), 3: emptyWorld(), 4: emptyWorld(), 6: emptyWorld() };
  const unordered = attempts.some((a, i) => i > 0 && a.at < attempts[i - 1].at);
  const log = unordered ? [...attempts].sort((a, b) => a.at - b.at) : attempts;
  let previous = 0;
  for (const a of log) {
    if (!Number.isSafeInteger(a.at) || a.at <= previous || a.at > 8640000000000000) continue;
    previous = a.at;
    if (a.kind !== 'practice' || a.level !== 0 || typeof a.exercise !== 'string') continue;
    const match = /^world([2346])step([1-9]|1[0-2])$/.exec(a.exercise);
    if (!match) continue;
    const progress = worlds[Number(match[1]) as ExtraWorld];
    const step = Number(match[2]);
    if (step !== progress.completed + 1) continue;
    progress.completed = step;
    progress.xp += coastXP(step);
    progress.chest = step >= 5;
    progress.finished = step === lastStep;
  }
  return worlds;
}

export function worldState(world: ExtraWorld, attempts: readonly Attempt[]) {
  return worldStates(attempts)[world];
}

// Seed a new device from completed activities. Browsing a different map locally
// must not navigate another device away from an exercise already in progress.
export function latestWorld(attempts: readonly Attempt[]): 1 | ExtraWorld | undefined {
  for (let i = attempts.length - 1; i >= 0; i--) {
    const event = attempts[i];
    if (event.kind !== 'practice') continue;
    if (/^coast(5|9|10|11|12)$/.test(event.exercise)) return 1;
    const step = /^world([2346])step([1-9]|1[0-2])$/.exec(event.exercise);
    if (step && event.level === 0) return Number(step[1]) as ExtraWorld;
  }
}
