import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Link, u, useNow } from '../quests/ui';
import { useAppearance } from '../quests/useAppearance';
import { Guide } from '../quests/Guide';
import { ReviewPanel } from './ReviewPanel';
import { answerCard, studyQueue, type StudyCard, nextReviewText } from '../../lib/cardSession';
import { preview, dueLabel, type Grade } from '../../lib/cardScheduler';
import { MemoInsight, SourcePassage, useEvidence } from './MemoInsight';
import { delayedCheck, type ReadingIdea } from '../../lib/memoLearning';
import type { CheckResult, ReviewEvent } from '../../lib/cardHistory';

type Props = {
  owner: string;
  related?: ReadingIdea[];
  deckId: string;
  title: string;
  items: StudyCard[];
  free: boolean;
  exit: () => void;
  save: (event: ReviewEvent) => Promise<void>;
  finish?: (events: ReviewEvent[]) => Promise<number>;
};

export function ReviewSession({
  owner,
  related,
  deckId,
  title,
  items,
  free,
  exit,
  save,
  finish,
}: Props) {
  const [references] = useState(() => (free ? [] : (related ?? items)));
  const history = useEvidence(owner, references);
  const [offered, markOffered] = useState(false);
  const { paper } = useAppearance();
  const [queue, setQueue] = useState(() => studyQueue(items, free, Date.now()));
  const [index, move] = useState(0);
  const [busy, wait] = useState(false);
  const [message, warn] = useState('');
  const [xp, earned] = useState(0);
  const locked = useRef(false);
  const events = useRef<ReviewEvent[]>([]);
  const scroll = useRef<ScrollView>(null);
  const card = queue[index];
  const tick = useNow();
  const now = Math.max(tick, Date.now());
  // Never test a passage after a sibling card has already shown its answer.
  const challenge =
    card &&
    history &&
    !free &&
    !offered &&
    !events.current.some((e) => {
      const prior = references.find((c) => c.id === e.cardId)?.origin;
      return prior && prior.bookId === card.origin?.bookId;
    })
      ? delayedCheck(card, references, history, now, owner === 'guest')
      : undefined;
  const pending = card ? [] : studyQueue(items, false, now);
  const next = card
    ? undefined
    : items.filter((i) => i.memory.due > now).sort((a, b) => a.memory.due - b.memory.due)[0];
  const [, refresh] = useState(0);
  useEffect(() => {
    if (!next || free) return;
    const ms = next.memory.due - Date.now();
    if (ms > 31000) return;
    const timer = setTimeout(() => refresh((n) => n + 1), Math.max(1, ms + 30));
    return () => clearTimeout(timer);
  }, [next, tick, free]);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [index]);

  async function rate(grade: Grade, hint: boolean, check?: CheckResult) {
    if (!card || locked.current) return;
    locked.current = true;
    wait(true);
    warn('');
    try {
      if (!free) {
        const event = answerCard(card, deckId, grade, hint, Date.now());
        if (check && challenge && !hint) event.check = check;
        await save(event);
        if (challenge) markOffered(true);
        events.current.push(event);
        if (index + 1 === queue.length && finish) {
          try {
            earned(await finish(events.current));
          } catch {
            warn('Repaso guardado. No se pudo confirmar la recompensa.');
          }
        }
      }
      move(index + 1);
    } catch {
      warn('No pudimos guardar este repaso. Comprueba el espacio disponible e inténtalo otra vez.');
    } finally {
      wait(false);
      locked.current = false;
    }
  }
  const dates = card && !free ? preview(card.memory, now) : null;
  const label = (n: Grade) => (dates ? dueLabel(dates[n], now) : '');
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{
          width: '100%',
          maxWidth: 650,
          alignSelf: 'center',
          paddingHorizontal: 18,
          paddingTop: 8,
          paddingBottom: 40,
          gap: 12,
        }}
      >
        <View style={u.between}>
          <Link
            icon="arrow-back"
            label="Mis tarjetas"
            run={() => {
              if (!locked.current) exit();
            }}
          />
          <Guide name="memo" size={53} still />
        </View>
        {message ? (
          <Text accessibilityRole="alert" style={u.body}>
            {message}
          </Text>
        ) : null}
        {card && !free && card.origin && card.memory.lastReview != null && !history ? (
          <Text style={u.note}>Preparando el repaso…</Text>
        ) : card ? (
          <ReviewPanel
            key={card.id}
            challenge={challenge}
            source={card.origin && <SourcePassage owner={owner} origin={card.origin} />}
            front={card.front}
            back={card.back}
            hint={card.hint}
            title={card.origin?.title ?? title}
            intervals={{ 1: label(1), 2: label(2), 3: label(3), 4: label(4) }}
            free={free}
            busy={busy}
            index={index}
            total={queue.length}
            onRate={rate}
          />
        ) : (
          <View style={{ gap: 20, paddingTop: 20 }}>
            <Text style={u.label}>{title}</Text>
            <Text accessibilityRole="header" style={u.h1}>
              {free
                ? 'Práctica terminada'
                : pending.length
                  ? 'Seguimos repasando'
                  : index
                    ? 'Repaso completado'
                    : 'Estás al día'}
            </Text>
            {index > 0 && (
              <Text style={u.body}>
                {index === 1 ? 'Has revisado una tarjeta.' : 'Has revisado ' + index + ' tarjetas.'}
                {xp > 0 ? '  +' + xp + ' XP' : ''}
              </Text>
            )}
            {!free && index > 0 && (
              <MemoInsight
                summary
                owner={owner}
                cards={items.filter((c) => events.current.some((e) => e.cardId === c.id))}
              />
            )}
            {free ? (
              <Text style={u.body}>Tus fechas de repaso siguen igual.</Text>
            ) : pending.length ? (
              <Button
                label={
                  pending.length === 1
                    ? 'Repasar una tarjeta'
                    : 'Repasar ' + pending.length + ' tarjetas'
                }
                run={() => {
                  events.current = [];
                  earned(0);
                  warn('');
                  setQueue(pending);
                  move(0);
                }}
              />
            ) : next ? (
              <View style={u.card}>
                <Text style={u.label}>Próximo repaso</Text>
                <Text style={u.h2}>{nextReviewText(next.memory.due, now)}</Text>
                <Text style={u.note}>
                  Puedes salir y volver después. Tu calendario queda guardado.
                </Text>
              </View>
            ) : null}
            <Button
              label="Volver a mis tarjetas"
              secondary={!!pending.length && !free}
              run={exit}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
