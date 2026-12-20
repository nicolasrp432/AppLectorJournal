import AsyncStorage from '@react-native-async-storage/async-storage';
import { uuid } from 'expo-modules-core';
import { useFlashcardStore } from '../store/useFlashcardStore';
import { useProfileStore } from '../store/useProfileStore';
import { useTrail } from '../store/useTrail';
import type { Deck } from '../types/db';
import type { Origin } from './cardScheduler';
import { guestCardKey, personalCard, readCards } from './personalCards';
import { distinctCards, sourceCoordinates } from './readingCards';
import { enqueueMutation } from './taskQueue';

type Pair = { front: string; back: string };
export async function saveReadingCards(
  owner: string,
  title: string,
  origin: Origin,
  pairs: Pair[],
) {
  const active = () =>
    (useTrail.getState().owner ?? 'guest') === owner &&
    (owner === 'guest' || useProfileStore.getState().profile?.id === owner);
  if (!active()) throw Error('Reader changed');
  const clean = pairs.map((p) => ({ front: p.front.trim(), back: p.back.trim() }));
  if (owner === 'guest') {
    const prior = readCards(await AsyncStorage.getItem(guestCardKey));
    const cards = distinctCards(clean, prior, 5).map((c, i) => ({
      ...personalCard('reading-' + Date.now() + '-' + i, c.front, c.back),
      origin: { ...origin, title },
    }));
    if (!active()) throw Error('Reader changed');
    if (cards.length)
      await AsyncStorage.setItem(guestCardKey, JSON.stringify([...cards, ...prior]));
    return cards.length;
  }

  const get = useFlashcardStore.getState;
  await get().fetchDecks();
  const check = () => {
    if (!active() || get().readerId !== owner) throw Error('Reader changed');
  };
  check();
  const description = 'Lectura · ' + origin.bookId;
  const existing = get().decks.find(
    (d) => d.user_id === owner && d.description === description && !d.id.startsWith('deck-'),
  );
  if (existing) await get().fetchCards(existing.id);
  check();
  const now = new Date().toISOString();
  // Stable ids make interrupted uploads replayable without resetting FSRS data.
  const deck: Deck = existing ?? {
    id: uuid.v5('lectorapp:reading:' + owner + ':' + origin.bookId, uuid.namespace.url),
    user_id: owner,
    name: title,
    description,
    color: '#123E34',
    is_ai_generated: false,
    created_at: now,
  };
  const id = deck.id;
  const cards = distinctCards(clean, get().flashcards[id] ?? [], 5).map(({ front, back }) => ({
    id: uuid.v5(front.toLowerCase().replace(/\s+/g, ' '), id),
    deck_id: id,
    front,
    back,
    hint: '',
    interval: 0,
    repetitions: 0,
    ease_factor: 2.5,
    next_due: now,
    created_at: now,
  }));
  if (!cards.length) return 0;
  await enqueueMutation({
    type: 'insert',
    table: 'flashcards',
    cardOwner: owner,
    readingBatch: {
      deck: { ...deck },
      cards: cards.map((c) => ({ ...c, memo_origin: sourceCoordinates(origin) })),
    },
  });
  check();
  useFlashcardStore.setState((s) => {
    const prior = s.flashcards[id] ?? [];
    return {
      decks: s.decks.some((d) => d.id === id) ? s.decks : [deck, ...s.decks],
      flashcards: {
        ...s.flashcards,
        [id]: [
          ...prior,
          ...cards
            .filter((c) => !prior.some((p) => p.id === c.id))
            .map((c) => ({ ...c, origin: { ...origin, title } })),
        ],
      },
    };
  });
  return cards.length;
}
