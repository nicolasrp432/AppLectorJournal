import { schedule, type Grade, type Memory, type Origin } from './cardScheduler';
import type { ReviewEvent } from './cardHistory';

export interface StudyCard {
  id: string;
  front: string;
  back: string;
  hint?: string;
  memory: Memory;
  origin?: Origin;
}

export function studyQueue(cards: StudyCard[], free: boolean, now: number) {
  if (free) return [...cards];
  return cards
    .filter((c) => c.memory.due <= now)
    .sort((a, b) => {
      // Reviews that are already due take precedence over introducing new ideas.
      const aNew = Number(a.memory.state === 0),
        bNew = Number(b.memory.state === 0);
      return aNew - bNew || a.memory.due - b.memory.due;
    });
}

export function answerCard(
  card: StudyCard,
  deckId: string,
  grade: Grade,
  usedHint: boolean,
  now: number,
): ReviewEvent {
  if (card.memory.due > now) throw Error('Not due');
  const before = card.memory;
  const rating = usedHint ? 1 : grade;
  return {
    id: [card.id, before.due, before.reps].join(':'),
    cardId: card.id,
    deckId,
    at: now,
    grade: rating,
    usedHint,
    before,
    after: schedule(before, rating, now),
  };
}

export function reviewXP(events: ReviewEvent[]) {
  const credited = new Set<string>();
  for (const { cardId, before, at } of events) {
    if (
      before.lastReview != null &&
      new Date(at).toDateString() === new Date(before.lastReview).toDateString()
    )
      continue;
    credited.add(cardId);
  }
  return Math.min(30, credited.size * 5);
}

export function nextReviewText(time: number, now: number) {
  if (time <= now) return 'Ya puedes repasar';
  const date = new Date(time);
  const hhmm = date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  return (
    (date.toDateString() === new Date(now).toDateString()
      ? 'Hoy'
      : date.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })) +
    ' · ' +
    hhmm
  );
}
