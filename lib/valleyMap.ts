import { QUESTS } from '../constants/quests';
import { dueAt, recommendation, type Trail } from './trail';

// A fork describes the landscape, not a prerequisite. Either bank is always playable.
const stops = [
  { x: 0.47, y: 0, icon: 'storefront-outline', name: 'Panadería' },
  { x: 0.25, y: 1.08, icon: 'boat-outline', name: 'Muelle' },
  { x: 0.72, y: 1.57, icon: 'ticket-outline', name: 'Teatro' },
  { x: 0.48, y: 2.71, icon: 'cafe-outline', name: 'Taller' },
  { x: 0.74, y: 3.73, icon: 'sunny-outline', name: 'Azotea' },
  { x: 0.26, y: 4.26, icon: 'mic-outline', name: 'Estudio' },
  { x: 0.53, y: 5.37, icon: 'briefcase-outline', name: 'Estación' },
] as const;
const paths = [
  [0, 1, 0.47, 0.23],
  [0, 2, 0.61, 0.8],
  [1, 3, 0.18, 0.51],
  [2, 3, 0.75, 0.49],
  [3, 4, 0.63, 0.79],
  [3, 5, 0.46, 0.17],
  [4, 6, 0.83, 0.49],
  [5, 6, 0.22, 0.46],
] as const;

export function valleyLayout(width: number) {
  const pitch = Math.max(130, Math.min(248, width * 0.362));
  const points = stops.map((p) => ({ ...p, x: width * p.x, y: p.y * pitch + 92 }));
  const total = points[points.length - 1].y + 135;
  const curves = paths.map(([from, to, x1, x2]) => {
    const a = points[from],
      b = points[to],
      span = b.y - a.y;
    return {
      from,
      to,
      d: `M${a.x} ${a.y} C${x1 * width} ${a.y + span * 0.43} ${x2 * width} ${b.y - span * 0.61} ${b.x} ${b.y}`,
    };
  });
  return { points, total, curves };
}

export function valleySelection(trail: Trail, now: number, selected?: string) {
  const suggested = recommendation(trail, now);
  const target = trail.draft?.id ?? selected ?? suggested;
  const index = Math.max(
    0,
    QUESTS.findIndex((q) => q.id === target),
  );
  const quest = QUESTS[index];
  const entry = trail.records[quest.id];
  const review = trail.draft ? trail.draft.mode === 'review' : !!entry && dueAt(entry) <= now;
  const status = QUESTS.map((q) => {
    const record = trail.records[q.id];
    const pending = !!record && dueAt(record) <= now;
    const active = q.id === quest.id;
    return { active, pending, done: !!record, disabled: !!trail.draft && !active };
  });
  return { quest, index, review, entry, status, suggested };
}
