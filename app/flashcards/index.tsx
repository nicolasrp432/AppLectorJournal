import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon as Ionicons } from '../../components/ui/Icon';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTrail } from '../../store/useTrail';
import { useProfileStore } from '../../store/useProfileStore';
import { useFlashcardStore } from '../../store/useFlashcardStore';
import {
  guestCardKey as key,
  personalCard,
  pendingCards,
  withMemory,
  readCards,
  type PersonalCard,
} from '../../lib/personalCards';
import { MemoInsight } from '../../components/flashcards/MemoInsight';
import { ReviewSession } from '../../components/flashcards/ReviewSession';
import { migrateMemory } from '../../lib/cardScheduler';
import { recordReview, removeReviews, latestReviews } from '../../lib/cardHistory';
import { nextReviewText } from '../../lib/cardSession';
import { Daylight } from '../../components/quests/Daylight';
import { Guide } from '../../components/quests/Guide';
import { useAppearance } from '../../components/quests/useAppearance';
import {
  Button,
  Link,
  Reveal,
  choiceProps,
  font,
  ink,
  u,
  useNow,
  useReduced,
} from '../../components/quests/ui';
import { Dictation } from '../../components/ui/Dictation';

const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/libros'));
const nextDate = (at: number) =>
  at <= Date.now()
    ? 'Pendiente'
    : new Date(at).toLocaleDateString('es-ES', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });

export default function Cards() {
  const { owner, ready } = useTrail();
  const id = useProfileStore((s) => s.profile?.id);
  if (!ready || !owner) return <ActivityIndicator />;
  if (owner === 'guest' || owner === 'local') return <LocalCards />;
  if (owner !== id)
    return (
      <SafeAreaView>
        <Link label="Volver" run={back} />
        <Text style={u.body}>Cargando mazos de tu cuenta…</Text>
      </SafeAreaView>
    );
  return <AccountDecks key={owner} owner={owner} />;
}

function Shell({
  children,
  title,
  go = back,
}: {
  children: React.ReactNode;
  title: string;
  go?: () => void;
}) {
  const { paper } = useAppearance();
  const wide = useWindowDimensions().width >= 980;
  const reduced = useReduced();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            width: '100%',
            maxWidth: wide ? 960 : 640,
            alignSelf: 'center',
            paddingHorizontal: wide ? 36 : 20,
            paddingVertical: 14,
            paddingBottom: 48,
            gap: 12,
          }}
        >
          <View style={u.between}>
            <Link label="Volver" icon="arrow-back" run={go} />
            <Text style={u.label}>Memoria</Text>
          </View>
          <Reveal reduced={reduced} style={{ gap: 20 }}>
            <View style={[u.between,{paddingHorizontal:18,minHeight:wide?148:122,overflow:'hidden',borderRadius:26}]}>
              <Daylight tone="dusk"/>
              <Text
                accessibilityRole="header"
                style={[u.h1, { flex: 1,fontSize:28,lineHeight:34 }, wide && { fontSize: 42, lineHeight: 48 }]}
              >
                {title}
              </Text>
              <Guide name="memo" size={wide ? 122 : 87} interactive />
            </View>
            {children}
          </Reveal>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function AccountDecks({ owner }: { owner: string }) {
  const { decks, flashcards, isLoading, fetchDecks, fetchCards } = useFlashcardStore();
  const [unavailable, fail] = useState(false);
  const { accent } = useAppearance();
  const tick = useNow();
  useEffect(() => {
    let live = true;
    void fetchDecks()
      .then(async () => {
        if (live && useTrail.getState().owner === owner)
          await Promise.all(
            useFlashcardStore
              .getState()
              .decks.filter((d) => d.user_id === owner)
              .map((d) => fetchCards(d.id)),
          );
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [fetchCards, fetchDecks, owner]);
  const list = decks.filter((d) => d.user_id === owner || d.id.startsWith('deck-starter-'));
  const due = (id: string) =>
    (flashcards[id] ?? []).filter((c) => Date.parse(c.next_due) <= Math.max(tick, Date.now()))
      .length;
  const oldest = (id: string) =>
    Math.min(...(flashcards[id] ?? []).map((c) => Date.parse(c.next_due)));
  const first = list
    .filter((d) => due(d.id) > 0)
    .sort(
      (a, b) =>
        Number(a.id.startsWith('deck-starter-')) - Number(b.id.startsWith('deck-starter-')) ||
        oldest(a.id) - oldest(b.id),
    )[0];
  const next = Math.min(...list.map((d) => oldest(d.id)));
  return (
    <Shell title="Mis tarjetas">
      {unavailable && (
        <Text accessibilityRole="alert" style={u.note}>
          No se pudieron actualizar los mazos. Vuelve a abrir la biblioteca.
        </Text>
      )}
      {!first && Number.isFinite(next) && !isLoading && (
        <Text style={u.body}>Estás al día. Próximo repaso · {nextReviewText(next, tick)}</Text>
      )}
      {first && (
        <Button
          label={'Repasar · ' + first.name}
          run={() => router.push(('/flashcards/' + first.id + '/review') as never)}
        />
      )}
      <Button
        label="Crear mazo"
        secondary
        icon="add"
        run={() => router.push('/flashcards/create')}
      />
      {isLoading && <ActivityIndicator color={accent} />}
      {list.map((d) => (
        <Pressable
          key={d.id}
          accessibilityRole="button"
          onPress={() => router.push(('/flashcards/' + d.id) as never)}
          style={[u.row, u.card]}
        >
          <View
            style={{ width: 7, height: 42, borderRadius: 6, backgroundColor: d.color || accent }}
          />
          <View style={{ flex: 1 }}>
            <Text style={[u.body, { fontFamily: font.bodyBold }]}>{d.name}</Text>
            <Text style={u.note}>
              {flashcards[d.id]?.length ?? 0} tarjetas · {due(d.id)} pendientes
            </Text>
          </View>
          <Ionicons name="chevron-forward" color={ink} size={19} />
        </Pressable>
      ))}
    </Shell>
  );
}

function LocalCards() {
  const [cards, load] = useState<PersonalCard[]>();
  const [all, filter] = useState(false);
  const [error, warn] = useState('');
  const [queue, start] = useState<string[]>();
  const [free, practice] = useState(false);
  const [editing, edit] = useState(false);
  const [front, ask] = useState('');
  const [reverse, reply] = useState('');
  const [remove, confirm] = useState<string>();
  const [busy, wait] = useState(false);
  const lock = useRef(false);
  const { tint } = useAppearance();
  const tick = useNow();
  const wide = useWindowDimensions().width >= 980;
  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(key)
      .then(async (raw) => {
        const saved = readCards(raw);
        const logs = await latestReviews(
          'guest',
          saved.map((c) => c.id),
        );
        if (live) load(saved.map((c) => (logs[c.id] ? withMemory(c, logs[c.id].after) : c)));
      })
      .catch(() => {
        if (live) warn('No se pudieron abrir las tarjetas guardadas.');
      });
    return () => {
      live = false;
    };
  }, []);
  const save = async (next: PersonalCard[], done: () => void) => {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    warn('');
    try {
      await AsyncStorage.setItem(key, JSON.stringify(next));
      load(next);
      done();
    } catch {
      warn('No se pudo guardar. Vuelve a intentarlo.');
    } finally {
      lock.current = false;
      wait(false);
    }
  };
  if (!cards)
    return (
      <Shell title="Mis tarjetas">
        {error ? <Text style={u.body}>{error}</Text> : <ActivityIndicator />}
      </Shell>
    );
  const pending = pendingCards(cards, Math.max(Date.now(), tick));
  const begin = (items: PersonalCard[], isFree = false) => {
    practice(isFree);
    start(items.map((c) => c.id));
  };
  const exit = () => {
    if (!busy) {
      edit(false);
      start(undefined);
      warn('');
    }
  };
  const alert = !!error && (
    <Text accessibilityRole="alert" style={u.body}>
      {error}
    </Text>
  );
  if (editing)
    return (
      <Shell title="Crear tarjeta" go={exit}>
        {(
          [
            ['Pregunta', front, ask],
            ['Respuesta', reverse, reply],
          ] as const
        ).map(([label, value, set]) => (
          <View key={label} style={{ gap: 6 }}>
            <View style={u.between}>
              <Text style={u.label}>{label}</Text>
              <Dictation draftField={`card:${label}`} value={value} onChangeText={set} maxLength={500} disabled={busy} />
            </View>
            <TextInput
              accessibilityLabel={label}
              multiline
              textAlignVertical="top"
              maxLength={500}
              editable={!busy}
              value={value}
              onChangeText={set}
              style={[u.card, u.body, { minHeight: 108 }]}
              placeholder={
                label === 'Pregunta' ? '¿Qué quiero recordar?' : 'Explícalo con tus palabras.'
              }
            />
          </View>
        ))}
        {alert}
        <Button
          label="Guardar tarjeta"
          icon="checkmark"
          disabled={busy || !front.trim() || !reverse.trim()}
          run={() =>
            save([personalCard(String(Date.now()), front, reverse), ...cards], () => {
              ask('');
              reply('');
              edit(false);
              filter(false);
            })
          }
        />
      </Shell>
    );
  if (queue) {
    const items = cards
      .filter((c) => queue.includes(c.id))
      .map((c) => ({ ...c, memory: c.memory ?? migrateMemory(c, Date.now()) }));
    return (
      <ReviewSession
        owner="guest"
        related={cards}
        deckId="guest"
        title={free ? 'Práctica libre' : 'Repaso de hoy'}
        items={items}
        free={free}
        exit={exit}
        save={async (event) => {
          await recordReview('guest', event);
          const updated = cards.map((c) =>
            c.id === event.cardId ? withMemory(c, event.after) : c,
          );
          await AsyncStorage.setItem(key, JSON.stringify(updated));
          load(updated);
        }}
      />
    );
  }
  return (
    <Shell title="Mis tarjetas">
      <MemoInsight owner="guest" cards={cards}/>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 38 : 18 }}>
        <View style={[wide && { flex: 1.55 }, { gap: 10 }]}>
          <View style={[u.row, { backgroundColor: tint, padding: 5, borderRadius: 16 }]}>
            {['Pendientes', 'Todas'].map((label, i) => (
              <Pressable
                key={label}
                {...choiceProps(all === !!i)}
                onPress={() => {
                  filter(!!i);
                  confirm(undefined);
                }}
                style={{
                  flex: 1,
                  minHeight: 46,
                  justifyContent: 'center',
                  alignItems: 'center',
                  borderRadius: 13,
                  backgroundColor: all === !!i ? 'white' : 'transparent',
                }}
              >
                <Text style={[u.body, { fontFamily: font.bodyBold }]}>{label}</Text>
              </Pressable>
            ))}
          </View>
          {!all && !pending.length && (
            <Text style={u.body}>
              Estás al día.{' '}
              {cards.length
                ? 'Próximo repaso · ' + nextReviewText(Math.min(...cards.map((c) => c.due)), tick)
                : 'Crea una tarjeta cuando quieras.'}
            </Text>
          )}
          {!cards.length && all && (
            <Text style={u.body}>Crea tu primera tarjeta con una idea de tu lectura.</Text>
          )}
          {(all ? cards : pending).map((c, i) => (
            <View
              key={c.id}
              style={{ borderBottomWidth: 1, borderColor: '#DBDFD5', paddingVertical: 12, gap: 8 }}
            >
              <View style={u.row}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => begin([c], all)}
                  style={[u.row, { flex: 1 }]}
                >
                  <Guide still size={43} name={i % 2 ? 'loci' : 'memo'} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[u.body, { fontFamily: font.bodyBold }]}>{c.front}</Text>
                    <Text style={u.note}>
                      {c.origin?.title ?? (c.id.startsWith('example-') ? 'Ejemplo' : 'Personal')} · {nextDate(c.due)}
                    </Text>
                  </View>
                  {!all && <Ionicons name="chevron-forward" size={18} color={ink} />}
                </Pressable>
                {all && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={'Eliminar ' + c.front}
                    onPress={() => confirm(c.id)}
                    style={{ padding: 13 }}
                  >
                    <Ionicons name="trash-outline" size={19} color={ink} />
                  </Pressable>
                )}
              </View>
              {remove === c.id && (
                <View style={u.between}>
                  <Link label="Cancelar" run={() => confirm(undefined)} />
                  <Link
                    label="Sí, eliminar"
                    run={() =>
                      save(
                        cards.filter((x) => x.id !== c.id),
                        () => {
                          confirm(undefined);
                          void removeReviews('guest', c.id);
                        },
                      )
                    }
                  />
                </View>
              )}
            </View>
          ))}
        </View>
        <View style={[wide && { flex: 1 }, { gap: 14 }]}>
          <View style={[u.card, { backgroundColor: tint, borderWidth: 0 }]}>
            <Text style={u.label}>Repaso espaciado</Text>
            <Text style={u.body}>
              Intenta responder antes de mirar. Tu valoración ajusta el próximo repaso.
            </Text>
            <Text style={u.note}>Tarjetas de invitado · Solo en este dispositivo.</Text>
          </View>
          {alert}
          {!!pending.length && (
            <Button
              label={
                'Repasar ' + pending.length + (pending.length === 1 ? ' tarjeta' : ' tarjetas')
              }
              run={() => begin(pending)}
            />
          )}
          {!!cards.length && (
            <Button
              label="Práctica libre"
              secondary
              icon="shuffle-outline"
              run={() => begin(cards, true)}
            />
          )}
          <Button
            label="Crear tarjeta"
            secondary={!!pending.length}
            icon="add"
            run={() => edit(true)}
          />
        </View>
      </View>
    </Shell>
  );
}
