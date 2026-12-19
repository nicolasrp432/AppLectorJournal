import { asLocalDate, calendarDay } from './activity';

export const serialWorlds = [1, 2, 3, 4, 5, 6] as const;
export type SerialWorld = (typeof serialWorlds)[number];
export const skillLabels = {
  detail: 'Detalles',
  sequence: 'Orden de los hechos',
  inference: 'Inferencias',
  main: 'Idea principal',
};
export type Skill = keyof typeof skillLabels;
export type Task = { skill: Skill; ask: string; options: [string, string, string]; why: string };
export type Episode = {
  title: string;
  story: string;
  transfer: string;
  tasks: [Task, Task, Task, Task];
};
export type Answer = { index: number; right: boolean; assisted: boolean };
export const stages = [1, 2, 3, 4] as const;
export type Stage = (typeof stages)[number];
export type Recall = {
  due: number | null;
  streak: number;
  last: 'miss' | 'hint' | 'solo';
  reviewed?: boolean;
  // Only keep the previous judgement, never a choice or the passage itself.
  at?: number;
  previous?: { at?: number; last: Recall['last'] };
};
type Chapter = { read: number; answers: Record<number, Recall>; reviews: number };
type Season = { stories: Record<number, Chapter>; seals: number; retries: number };
export type Journal = Partial<Record<SerialWorld, Season>>;
export const totalEpisodes = stages.length * 2;
export function season(journal: Journal | undefined, world: SerialWorld): Season {
  return journal?.[world] ?? { stories: {}, seals: 0, retries: 0 };
}
export function progress(series: Season) {
  const completed = Object.keys(series.stories).length;
  const sealed = series.seals === stages.length;
  const nextLab =
    !sealed && completed === (series.seals + 1) * 2 ? stages[series.seals] : undefined;
  return { completed, sealed, nextLab, next: sealed || nextLab ? undefined : completed + 1 };
}
export function recallAfter(answer: Answer, day: number, old?: Recall): Recall {
  // These intervals are product defaults. A hint is recorded separately from an error.
  const last = !answer.right ? 'miss' : answer.assisted ? 'hint' : 'solo';
  const streak = last === 'solo' ? (old?.streak ?? 0) + 1 : 0;
  const gap = last === 'miss' ? 1 : last === 'hint' ? 2 : [0, 5, 14, 35][streak];
  return { last, streak, reviewed: !!old, due: gap === undefined ? null : day + gap };
}
export type Due = {
  world: SerialWorld;
  number: number;
  index: number;
  day: number;
  last: Recall['last'];
};
export function schedule(journal: Journal | undefined, only?: SerialWorld) {
  const all: Due[] = [];
  for (const world of serialWorlds) {
    if (only && only !== world) continue;
    for (const [key, story] of Object.entries(season(journal, world).stories)) {
      for (const [id, card] of Object.entries(story.answers)) {
        if (card.due !== null)
          all.push({
            world,
            number: Number(key),
            index: Number(id),
            day: card.due,
            last: card.last,
          });
      }
    }
  }
  const rank = { miss: 0, hint: 1, solo: 2 };
  return all.sort(
    (a, b) =>
      a.day - b.day ||
      rank[a.last] - rank[b.last] ||
      a.world - b.world ||
      a.number - b.number ||
      a.index - b.index,
  );
}
// Keep one short context per session. A reader can stop between stories without losing other due items.
export function reviewBatch(queue: Due[], day: number) {
  const first = queue[0];
  if (!first || first.day > day) return;
  const indices = queue
    .filter((q) => q.world === first.world && q.number === first.number && q.day <= day)
    .map((q) => q.index);
  return { world: first.world, number: first.number, indices, reason: first.last };
}
export type Reading = {
  world: SerialWorld;
  number: number;
  mode: 'story' | 'review' | 'mastery';
  indices: number[];
  seed: number;
};
export type ReadingResult = { kind: 'reading'; session: Reading; answers: Answer[] };
export type LabResult = { kind: 'lab'; world: SerialWorld; stage: Stage; passed: boolean };
export type Outcome = ReadingResult | LabResult;

export function record(journal: Journal = {}, result: Outcome, now: number): Journal {
  const day = calendarDay(now);
  const world = result.kind === 'lab' ? result.world : result.session.world;
  const current = season(journal, world);
  const { next, nextLab } = progress(current);
  if (result.kind === 'lab') {
    if (result.stage !== nextLab) return journal;
    return {
      ...journal,
      [world]: {
        ...current,
        seals: current.seals + Number(result.passed),
        retries: result.passed ? 0 : current.retries + 1,
      },
    };
  }
  const { number, mode, indices } = result.session;
  const old = current.stories[number];
  if (
    !indices.length ||
    indices.length !== result.answers.length ||
    new Set(indices).size !== indices.length ||
    result.answers.some((a, i) => a.index !== indices[i] || ![0, 1, 2, 3].includes(a.index))
  )
    return journal;
  if (mode === 'story' ? number !== next || indices.length !== 4 || old : !old) return journal;
  const answers = { ...old?.answers };
  let changed = false;
  for (const a of result.answers) {
    const prior = answers[a.index];
    // Free retries do not erase errors or move a scheduled review forward.
    if (prior && (prior.due === null || prior.due > day || mode !== 'review')) continue;
    answers[a.index] = {
      ...recallAfter(a, day, prior),
      at: now,
      previous: prior
        ? { last: prior.last, at: prior.at ?? (prior.reviewed ? undefined : old.read) }
        : undefined,
    };
    changed = true;
  }
  if (!changed) return journal;
  const chapter = { read: old?.read ?? now, answers, reviews: old ? old.reviews + 1 : 0 };
  return {
    ...journal,
    [world]: { ...current, stories: { ...current.stories, [number]: chapter } },
  };
}
export function reviewLabel(due: number, day: number) {
  if (due <= day) return 'Hoy';
  if (due === day + 1) return 'Mañana';
  return asLocalDate(due).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}
// Count the latest delayed answer to each distinct question once. A transfer
// exercise has its own visible prompt, so it is excluded from delayed recall.
export function delayedRecall(journal: Journal | undefined, only?: SerialWorld) {
  let solo = 0,
    checked = 0;
  for (const world of serialWorlds) {
    if (only && world !== only) continue;
    for (const story of Object.values(season(journal, world).stories)) {
      for (const i of [0, 1, 2]) {
        const answer = story.answers[i];
        if (!answer?.reviewed) continue;
        checked++;
        if (answer.last === 'solo') solo++;
      }
    }
  }
  return { checked, solo };
}
export function overview(journal: Journal | undefined, day: number) {
  const weekStart = day - ((asLocalDate(day).getDay() + 6) % 7);
  let completed = 0,
    seals = 0,
    week = 0,
    reviews = 0;
  for (const world of serialWorlds) {
    const series = season(journal, world);
    seals += series.seals;
    for (const item of Object.values(series.stories)) {
      completed++;
      reviews += item.reviews;
      const read = calendarDay(item.read);
      if (read >= weekStart && read <= day) week++;
    }
  }
  const queue = schedule(journal);
  return { completed, seals, week, reviews, queue, due: queue.filter((c) => c.day <= day).length };
}
