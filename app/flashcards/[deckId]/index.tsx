import { MemoInsight } from '../../../components/flashcards/MemoInsight';
import { COLORS } from '../../../constants/colors';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon as Ionicons } from '../../../components/ui/Icon';
import {
  Button,
  Link,
  Reveal,
  font,
  ink,
  sub,
  teal,
  u,
  useNow,
  useReduced,
} from '../../../components/quests/ui';
import { useAppearance } from '../../../components/quests/useAppearance';
import { useFlashcardStore } from '../../../store/useFlashcardStore';
import { useProfileStore } from '../../../store/useProfileStore';
import { useTrail } from '../../../store/useTrail';
import type { Deck, Flashcard } from '../../../types/db';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/flashcards'));
const cardCount = (n: number) => (n === 1 ? '1 tarjeta' : n + ' tarjetas');
const stages = ['Nueva', 'Aprendiendo', 'En repaso', 'Reaprendiendo'];

function when(due: number, now: number) {
  if (!Number.isFinite(due)) return 'Fecha por confirmar';
  if (due <= now) return 'Ahora';
  const date = new Date(due);
  const time = date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  if (date.toDateString() === new Date(now).toDateString()) {
    const minutes = Math.ceil((due - now) / 60000);
    return minutes < 60 ? 'En ' + minutes + ' min · ' + time : 'Hoy · ' + time;
  }
  return (
    date.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      ...(date.getFullYear() !== new Date(now).getFullYear() && { year: 'numeric' }),
    }) +
    ' · ' +
    time
  );
}

function visibleDeck(decks: Deck[], deckId: string, account: string | null) {
  return account
    ? decks.find(
        (d) => d.id === deckId && (d.user_id === account || d.id.startsWith('deck-starter-')),
      )
    : undefined;
}

export default function DeckDetail() {
  const { deckId } = useLocalSearchParams<{ deckId: string }>();
  const owner = useTrail((s) => (s.ready ? s.owner : null));
  const profile = useProfileStore((s) => s.profile?.id);
  const { paper, accent } = useAppearance();
  const account =
    owner && owner !== 'guest' && owner !== 'local' && owner === profile ? owner : null;
  const deck = useFlashcardStore((s) => visibleDeck(s.decks, deckId, account));
  const cards = useFlashcardStore((s) => s.flashcards[deckId]);
  const [checked, check] = useState('');
  const key = account + '/' + deckId;

  useEffect(() => {
    if (!account || !deckId) return;
    let live = true;
    async function refresh() {
      const store = useFlashcardStore.getState();
      if (!visibleDeck(store.decks, deckId, account)) await store.fetchDecks();
      if (
        !live ||
        useTrail.getState().owner !== account ||
        useProfileStore.getState().profile?.id !== account
      )
        return;
      if (visibleDeck(useFlashcardStore.getState().decks, deckId, account))
        await store.fetchCards(deckId);
    }
    void refresh()
      .catch(() => {})
      .finally(() => {
        if (live) check(key);
      });
    return () => {
      live = false;
    };
  }, [account, deckId, key]);

  const loading = !owner || (!!account && checked !== key);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      {account && deck && cards ? (
        <DeckPage key={key} deck={deck} cards={cards} />
      ) : (
        <View style={styles.message}>
          {loading && <ActivityIndicator color={accent} />}
          <Text style={u.body}>
            {loading
              ? 'Abriendo mazo…'
              : !account
                ? 'Abre tus tarjetas desde tu cuenta.'
                : 'No se pudo abrir este mazo.'}
          </Text>
          <Link icon="arrow-back" label="Mis tarjetas" run={() => router.replace('/flashcards')} />
        </View>
      )}
    </SafeAreaView>
  );
}

function DeckPage({ deck, cards }: { deck: Deck; cards: Flashcard[] }) {
  const wide = useWindowDimensions().width >= 980;
  const { accent, tint } = useAppearance();
  const reduced = useReduced();
  const [confirm, showConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(false);
  const [limit, show] = useState(40);
  const ordered = useMemo(
    () =>
      cards.map((card) => ({ card, due: Date.parse(card.next_due) })).sort((a, b) => a.due - b.due),
    [cards],
  );
  const tick = useNow();
  const [wake, setWake] = useState(0);
  const now = Math.max(tick, wake, Date.now());
  const pending = ordered.filter((entry) => entry.due <= now).length;
  const next = ordered.find((entry) => entry.due > now)?.due;
  // Make a short learning step available exactly when it falls due, even
  // between the clock ticks used to update relative labels.
  useEffect(() => {
    if (next === undefined || next - Date.now() > 30000) return;
    const timer = setTimeout(() => setWake(Date.now()), Math.max(1, next - Date.now() + 1));
    return () => clearTimeout(timer);
  }, [next, tick, wake]);

  const base = '/flashcards/' + deck.id;
  const add = () => router.push((base + '/edit') as never);
  const remove = async () => {
    if (deleting) return;
    setDeleting(true);
    setError(false);
    try {
      await useFlashcardStore.getState().deleteDeck(deck.id);
      router.replace('/flashcards');
    } catch {
      setError(true);
      setDeleting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.page, wide && styles.wide]}>
      <View style={u.between}>
        <Link icon="arrow-back" label="Mis tarjetas" run={leave} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Eliminar mazo"
          accessibilityState={{ expanded: confirm }}
          disabled={deleting}
          onPress={() => showConfirm(!confirm)}
          style={styles.icon}
        >
          <Ionicons name="trash-outline" size={20} color={sub} />
        </Pressable>
      </View>
      {confirm && (
        <View style={u.card}>
          <Text accessibilityRole="alert" style={u.body}>
            ¿Eliminar «{deck.name}» y todas sus tarjetas? Esta acción no se puede deshacer.
          </Text>
          {error && (
            <Text accessibilityRole="alert" style={u.note}>
              No se pudo eliminar el mazo.
            </Text>
          )}
          <View style={[u.between, { flexWrap: 'wrap' }]}>
            <Link
              label="Cancelar"
              run={() => {
                if (!deleting) showConfirm(false);
              }}
            />
            <Pressable
              accessibilityRole="button"
              disabled={deleting}
              onPress={remove}
              style={styles.icon}
            >
              <Text style={[u.body, { color: '#A22E2B', fontFamily: font.bodyBold }]}>
                {deleting ? 'Eliminando…' : 'Sí, eliminar'}
              </Text>
            </Pressable>
          </View>
        </View>
      )}
      <Reveal
        reduced={reduced}
        style={{ gap: wide ? 48 : 26, flexDirection: wide ? 'row' : 'column' }}
      >
        <View style={[styles.column, wide && { flex: 1 }]}>
          <View style={u.row}>
            <View style={[styles.dot, { backgroundColor: deck.color || accent }]} />
            <Text style={u.label}>Mazo · {cardCount(cards.length)}</Text>
          </View>
          <Text accessibilityRole="header" style={[u.h1, wide && styles.headline]}>
            {deck.name}
          </Text>
          {!!deck.description && (
            <Text style={u.note}>
              {deck.description.startsWith('Lectura · ') ? 'Ideas de tu lectura' : deck.description}
            </Text>
          )}
          {cards.length ? (
            <>
              <MemoInsight owner={deck.user_id} cards={cards}/>
              <View style={styles.plan}>
                <View style={u.row}>
                  <Ionicons
                    name={pending ? 'time-outline' : 'checkmark-circle-outline'}
                    size={19}
                    color={COLORS.readerLime}
                  />
                  <Text style={[u.label, { color: '#D2E4DA' }]}>Repaso de hoy</Text>
                </View>
                <Text accessibilityLiveRegion="polite" style={[u.h2, { color: 'white' }]}>
                  {pending === 0
                    ? 'Estás al día'
                    : pending === 1
                      ? '1 tarjeta pendiente'
                      : pending + ' tarjetas pendientes'}
                </Text>
                {next !== undefined && (
                  <Text style={[u.note, { color: '#D2E4DA' }]}>
                    Próximo repaso · {when(next, now)}
                  </Text>
                )}
              </View>
              {pending > 0 && (
                <Button
                  label={'Repasar ' + cardCount(pending)}
                  run={() => router.push((base + '/review') as never)}
                />
              )}
              <Button
                secondary
                icon="shuffle-outline"
                label="Práctica libre"
                run={() => router.push((base + '/review?free=true') as never)}
              />
              <Text style={[u.note, { textAlign: 'center' }]}>
                Practica todo el mazo sin cambiar las fechas ni ganar XP.
              </Text>
            </>
          ) : (
            <View style={u.card}>
              <Text style={u.body}>
                Empieza con una idea de tu lectura y conviértela en una pregunta.
              </Text>
              <Button icon="add" label="Crear primera tarjeta" run={add} />
            </View>
          )}
        </View>
        {cards.length > 0 && (
          <View style={wide && { flex: 1.35 }}>
            <View style={[u.between, { flexWrap: 'wrap' }]}>
              <Text accessibilityRole="header" style={u.h2}>
                Tarjetas
              </Text>
              <Link icon="add" label="Añadir tarjeta" run={add} />
            </View>
            {ordered.slice(0, limit).map(({ card, due }) => {
              const stage = stages[card.memory?.state ?? (card.repetitions > 0 ? 2 : 0)];
              const date = when(due, now);
              return (
                <Pressable
                  key={card.id}
                  accessibilityRole="button"
                  accessibilityLabel={'Editar tarjeta. ' + card.front + '. ' + stage + '. ' + date}
                  onPress={() => router.push((base + '/edit?cardId=' + card.id) as never)}
                  style={({ pressed }) => [
                    u.row,
                    styles.item,
                    pressed && { backgroundColor: tint },
                  ]}
                >
                  <View style={{ flex: 1, gap: 6 }}>
                    <Text numberOfLines={3} style={[u.body, { fontFamily: font.body }]}>
                      {card.front}
                    </Text>
                    <View style={[u.row, { flexWrap: 'wrap' }]}>
                      <Text style={u.note}>{stage}</Text>
                      <Text style={[u.note, due <= now && styles.due]}>{date}</Text>
                    </View>
                  </View>
                  <Ionicons name="pencil-outline" size={17} color={sub} />
                </Pressable>
              );
            })}
            {limit < cards.length && (
              <Link label="Ver más tarjetas" run={() => show(limit + 40)} icon="chevron-down" />
            )}
          </View>
        )}
      </Reveal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
  page: {
    width: '100%',
    maxWidth: 650,
    alignSelf: 'center',
    gap: 18,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 50,
  },
  wide: { maxWidth: 1080, paddingHorizontal: 36, paddingTop: 26, gap: 30 },
  column: { gap: 14, minWidth: 0 },
  headline: { fontSize: 42, lineHeight: 48 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  icon: { minWidth: 46, minHeight: 46, justifyContent: 'center', alignItems: 'center' },
  plan: { marginTop: 4, gap: 8, padding: 20, borderRadius: 19, backgroundColor: teal },
  item: {
    minHeight: 70,
    paddingVertical: 16,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderColor: '#DBDFD5',
  },
  due: { fontFamily: font.bodyBold, color: ink },
});
