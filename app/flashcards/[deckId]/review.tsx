import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useFlashcardStore } from '../../../store/useFlashcardStore';
import { useTrail } from '../../../store/useTrail';
import { useProfileStore } from '../../../store/useProfileStore';
import { migrateMemory } from '../../../lib/cardScheduler';
import { ReviewSession } from '../../../components/flashcards/ReviewSession';
import { Link, u } from '../../../components/quests/ui';

export default function DeckReview() {
  const { deckId, free } = useLocalSearchParams<{ deckId: string; free?: string }>();
  const owner = useTrail((s) => (s.ready ? s.owner : null));
  const profile = useProfileStore((s) => s.profile?.id);
  const {
    readerId,
    decks,
    flashcards,
    fetchDecks,
    fetchCards,
    updateFlashcardReview,
    finishSession,
  } = useFlashcardStore();
  const deck = decks.find(
    (d) => d.id === deckId && (d.user_id === owner || d.id.startsWith('deck-starter-')),
  );
  const [loaded, ready] = useState('');
  const [error, warn] = useState('');
  const id = owner + ':' + deckId;
  const exit = () => router.replace('/flashcards');
  useEffect(() => {
    if (!owner || owner !== profile || !deckId) return;
    let live = true;
    warn('');
    (async () => {
      await fetchDecks();
      if (live) await fetchCards(deckId);
      if (live) ready(id);
    })().catch(() => {
      if (live) warn('No pudimos recuperar tus fechas de repaso. Vuelve a abrir el mazo.');
    });
    return () => {
      live = false;
    };
  }, [deckId, id, owner, profile, fetchCards, fetchDecks]);
  const cards = flashcards[deckId];
  if (
    !owner ||
    owner !== profile ||
    readerId !== owner ||
    !deck ||
    !cards ||
    loaded !== id ||
    error
  )
    return (
      <SafeAreaView style={{ padding: 24, gap: 20 }}>
        <Link icon="arrow-back" label="Mis tarjetas" run={exit} />
        {error || owner === 'guest' || loaded === id ? (
          <Text style={u.body}>{error || 'Este mazo no está disponible en esta cuenta.'}</Text>
        ) : (
          <ActivityIndicator />
        )}
      </SafeAreaView>
    );
  return (
    <ReviewSession
      key={id + free}
      owner={owner}
      deckId={deckId}
      title={deck.name}
      exit={exit}
      free={free === 'true'}
      items={cards.map((c) => ({ ...c, memory: c.memory ?? migrateMemory(c, Date.now()) }))}
      save={(event) => updateFlashcardReview(owner, event)}
      finish={(events) => finishSession(owner, deckId, events)}
    />
  );
}
