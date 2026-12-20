import AsyncStorage from '@react-native-async-storage/async-storage';
import { QUESTS } from '../constants/quests';
import { useLibraryStore } from '../store/useLibraryStore';
import { useTrail } from '../store/useTrail';
import { useProfileStore } from '../store/useProfileStore';
import { guestLibraryKey } from './personalCards';
import { contextText } from './memoLearning';
import type { Origin } from './cardScheduler';

// Resolve on demand. No extra copy of a book in the review log or the cards.
export async function readingContext(owner: string, origin: Origin) {
  const guest = owner === 'guest';
  const active = () => {
    const current = useTrail.getState().owner;
    return guest
      ? current === 'guest' || current === 'local'
      : current === owner &&
          useProfileStore.getState().profile?.id === owner &&
          useLibraryStore.getState().get(origin.bookId)?.user_id === owner;
  };
  if (!active()) return null;
  let source: string | null | undefined;
  if (guest) {
    if (origin.bookId.startsWith('guest-')) {
      const shelf = JSON.parse((await AsyncStorage.getItem(guestLibraryKey)) ?? '[]');
      if (Array.isArray(shelf)) source = shelf.find((b) => b?.id === origin.bookId)?.story;
    } else source = QUESTS.find((q) => q.id === origin.bookId)?.story;
  } else {
    source = await useLibraryStore.getState().ensureContent(origin.bookId);
  }
  return active() && typeof source === 'string' ? contextText(origin, source) : null;
}
