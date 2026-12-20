import type { Origin } from './cardScheduler';

// The library stores a bookmark, not a reading transcript. Bound the sample to
// the bookmark and keep offsets, not a second copy of the user's book.
export function passageAtBookmark(bookId: string, content: string | null, progress: number) {
  if (!content || !Number.isFinite(progress) || progress <= 0) return null;
  const words = content.match(/\S+/g) ?? [];
  const endWord = Math.min(words.length, Math.floor(progress * words.length + 1e-8));
  if (endWord < 40) return null;
  const startWord = Math.max(0, endWord - 600);
  const origin: Origin = { bookId, startWord, endWord };
  return { origin, text: words.slice(startWord, endWord).join(' ') };
}

type Draft = { front: string; back: string; hint?: string };
export function distinctCards(candidates: Draft[], existing: { front: string }[], limit: number) {
  const key = (value: string) => value.toLowerCase().replace(/\s+/g, ' ').trim();
  const used = new Set(existing.map((card) => key(card.front)));
  return candidates
    .filter((card) => {
      if (
        typeof card?.front !== 'string' ||
        typeof card.back !== 'string' ||
        !card.front.trim() ||
        !card.back.trim()
      )
        return false;
      const prompt = key(card.front);
      if (used.has(prompt) || prompt === key(card.back)) return false;
      used.add(prompt);
      return true;
    })
    .slice(0, limit);
}

// No quote, title or free-form answer in the synchronized source metadata.
export function sourceCoordinates(value: unknown): Origin | undefined {
  if (!value || typeof value !== 'object') return;
  const { bookId, startWord, endWord, textHash } = value as Origin;
  if (
    typeof bookId !== 'string' ||
    !bookId.length ||
    bookId.length > 128 ||
    !Number.isSafeInteger(startWord) ||
    startWord < 0 ||
    !Number.isSafeInteger(endWord) ||
    endWord <= startWord ||
    endWord - startWord > 600
  )
    return;
  if (textHash != null && (typeof textHash !== 'string' || !/^h_\d{1,10}$/.test(textHash))) return;
  return { bookId, startWord, endWord, ...(textHash ? { textHash } : {}) };
}
