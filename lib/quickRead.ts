import type { LibraryItem } from '../types/db';

export const paperBook = (book: LibraryItem) =>
  book.kind === 'book' && !book.words && /^ll_[a-f0-9]{32}$/.test(book.id);

// Opening a book is a local preference. Only real reading advances the bookmark.
export function readingOrder(items: LibraryItem[], owner: string, picked?: {
  id: string; owner: string; at: number;
}) {
  const recency = (book: LibraryItem) => Math.max(
    Date.parse(book.last_read_at || '') || 0,
    picked?.owner === owner && picked.id === book.id ? picked.at : 0,
  );
  return items.filter(b => b.user_id === owner).sort((a,b) =>
    Number(a.progress >= 1) - Number(b.progress >= 1) ||
    recency(b) - recency(a) ||
    Number(b.progress > 0) - Number(a.progress > 0));
}
