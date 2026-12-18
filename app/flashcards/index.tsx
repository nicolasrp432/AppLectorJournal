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
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTrail } from '../../store/useTrail';
import { useProfileStore } from '../../store/useProfileStore';
import { useFlashcardStore } from '../../store/useFlashcardStore';
import {
  personalCard,
  pendingCards,
  rateCard,
  readCards,
  type PersonalCard,
} from '../../lib/personalCards';
import FlashCard from '../../components/flashcards/FlashCard';
import { Guide } from '../../components/quests/Guide';
import { useAppearance } from '../../components/quests/useAppearance';
import {
  Button,
  Link,
  Reveal,
  Meter,
  choiceProps,
  font,
  ink,
  u,
  useNow,
  useReduced,
} from '../../components/quests/ui';
import { Dictation } from '../../components/ui/Dictation';

const key = 'lectorapp:guest-cards:v1';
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
            <View style={u.between}>
              <Text
                accessibilityRole="header"
                style={[u.h1, { flex: 1 }, wide && { fontSize: 47, lineHeight: 52 }]}
              >
                {title}
              </Text>
              <Guide name="memo" size={wide ? 86 : 62} interactive />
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
  const { accent } = useAppearance();
  const tick = useNow();
  useEffect(() => {
    let live = true;
    void fetchDecks().then(() => {
      if (live && useTrail.getState().owner === owner)
        useFlashcardStore
          .getState()
          .decks.filter((d) => d.user_id === owner)
          .forEach((d) => void fetchCards(d.id));
    });
    return () => {
      live = false;
    };
  }, [fetchCards, fetchDecks, owner]);
  const list = decks.filter((d) => d.user_id === owner || d.id.startsWith('deck-starter-'));
  const due = (id: string) =>
    (flashcards[id] ?? []).filter((c) => Date.parse(c.next_due) <= Math.max(tick, Date.now()))
      .length;
  const first = list.find((d) => due(d.id) > 0);
  return (
    <Shell title="Mis tarjetas">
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
  const [index, move] = useState(0);
  const [answer, show] = useState(false);
  const [editing, edit] = useState(false);
  const [front, ask] = useState('');
  const [reverse, reply] = useState('');
  const [remove, confirm] = useState<string>();
  const [busy, wait] = useState(false);
  const lock = useRef(false);
  const { accent, tint } = useAppearance();
  const tick = useNow();
  const wide = useWindowDimensions().width >= 980;
  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (live) load(readCards(raw));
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
  const begin = (items: PersonalCard[]) => {
    move(0);
    show(false);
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
              <Dictation value={value} onChangeText={set} maxLength={500} disabled={busy} />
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
    const card = cards.find((c) => c.id === queue[index]);
    if (!card)
      return (
        <Shell title="Repaso terminado" go={exit}>
          <Text style={u.body}>
            {index === 1 ? 'Has revisado una tarjeta.' : 'Has revisado ' + index + ' tarjetas.'}{' '}
            Puedes consultar la próxima fecha en «Todas».
          </Text>
          <Button label="Volver a mis tarjetas" run={exit} />
        </Shell>
      );
    return (
      <Shell title="Repaso" go={exit}>
        <View style={u.row}>
          <Meter value={index / queue.length} />
          <Text style={u.note}>
            {index + 1} de {queue.length}
          </Text>
        </View>
        <FlashCard
          key={card.id}
          front={card.front}
          back={card.back}
          isFlipped={answer}
          disabled={busy}
          onFlip={() => show(!answer)}
        />
        {alert}
        {!answer ? (
          <Button label="Ver respuesta" run={() => show(true)} />
        ) : (
          <>
            <Text style={[u.body, { fontFamily: font.bodyBold }]}>¿Cuánto recordaste?</Text>
            <View style={[u.row, { flexWrap: 'wrap' }]}>
              {(
                [
                  ['Nada', 1],
                  ['Con esfuerzo', 3],
                  ['Con facilidad', 5],
                ] as const
              ).map(([label, score]) => (
                <Pressable
                  key={score}
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() =>
                    save(
                      cards.map((c) => (c.id === card.id ? rateCard(c, score) : c)),
                      () => {
                        move(index + 1);
                        show(false);
                      },
                    )
                  }
                  style={({ pressed }) => ({
                    flex: 1,
                    minWidth: 90,
                    padding: 12,
                    borderRadius: 15,
                    minHeight: 60,
                    justifyContent: 'center',
                    backgroundColor: pressed ? tint : accent,
                  })}
                >
                  {({ pressed }) => (
                    <Text
                      style={{
                        textAlign: 'center',
                        fontFamily: font.bodyBold,
                        fontSize: 14,
                        color: pressed ? ink : 'white',
                      }}
                    >
                      {label}
                    </Text>
                  )}
                </Pressable>
              ))}
            </View>
          </>
        )}
      </Shell>
    );
  }
  return (
    <Shell title="Mis tarjetas">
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
              Estás al día. En «Todas» puedes consultar las próximas fechas.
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
                  onPress={() => begin([c])}
                  style={[u.row, { flex: 1 }]}
                >
                  <Guide still size={43} name={i % 2 ? 'loci' : 'memo'} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[u.body, { fontFamily: font.bodyBold }]}>{c.front}</Text>
                    <Text style={u.note}>
                      {c.id.startsWith('example-') ? 'Ejemplo' : 'Personal'} · {nextDate(c.due)}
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
                        () => confirm(undefined),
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
