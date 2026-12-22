import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import type { Origin } from '../../lib/cardScheduler';
import { reviewEvidence } from '../../lib/cardHistory';
import { readingContext } from '../../lib/readingContext';
import {
  advice,
  checkDelay,
  focusIdea,
  longTerm,
  type History,
  type ReadingIdea,
} from '../../lib/memoLearning';
import { Link, Reveal, font, u, useReduced } from '../quests/ui';
import { useAppearance } from '../quests/useAppearance';
import { Icon as Ionicons } from '../ui/Icon';
import { COLORS } from '../../constants/colors';

export function useEvidence(owner: string, cards: ReadingIdea[]) {
  const signature = JSON.stringify([
    owner,
    cards
      .filter((c) => c.origin && c.memory?.lastReview != null)
      .map((c) => [c.id, c.memory?.lastReview]),
  ]);
  const [data, setData] = useState<{ key: string; history: History }>();
  useEffect(() => {
    let live = true;
    const [, pairs] = JSON.parse(signature) as [string, [string, number][]];
    reviewEvidence(
      owner,
      pairs.map(([id]) => id),
    )
      .then((history) => {
        if (live) setData({ key: signature, history });
      })
      .catch(() => {
        if (live) setData({ key: signature, history: new Map() });
      });
    return () => {
      live = false;
    };
  }, [owner, signature]);
  return data?.key === signature ? data.history : undefined;
}

export function SourcePassage({ owner, origin }: { owner: string; origin: Origin }) {
  const [open, show] = useState(false);
  const [text, load] = useState<string | null>();
  const reduced = useReduced();
  const { accent } = useAppearance();
  useEffect(() => {
    if (!open) return;
    let live = true;
    load(undefined);
    readingContext(owner, origin)
      .then((value) => {
        if (live) load(value);
      })
      .catch(() => {
        if (live) load(null);
      });
    return () => {
      live = false;
    };
  }, [open, origin, owner]);
  return (
    <View style={{ gap: 6 }}>
      <Link
        label={open ? 'Cerrar fragmento' : 'Volver al fragmento'}
        icon={open ? 'chevron-up' : 'book-outline'}
        run={() => show(!open)}
      />
      {open && (
        <Reveal reduced={reduced} style={{ gap: 8 }}>
          {text ? (
            <>
              <Text style={u.note}>
                {origin.title ?? 'Lectura'} · Palabras {origin.startWord + 1}–{origin.endWord}
              </Text>
              <Text
                selectable
                style={[u.body, { borderLeftWidth: 3, borderColor: accent, paddingLeft: 14 }]}
              >
                {text}
              </Text>
              {!origin.textHash && (
                <Text style={u.note}>
                  Se muestra la posición guardada en la versión disponible del texto.
                </Text>
              )}
            </>
          ) : (
            <Text style={u.note} accessibilityLiveRegion="polite">
              {text === undefined
                ? 'Buscando el fragmento…'
                : 'El texto ha cambiado o no está disponible. Puedes seguir repasando la tarjeta.'}
            </Text>
          )}
        </Reveal>
      )}
    </View>
  );
}

function Retention({ history, owner }: { history: History; owner: string }) {
  const [open, toggle] = useState(false);
  const stats = longTerm(history, Date.now());
  if (!stats.attempts) return null;
  return (
    <View style={{ gap: 6 }}>
      <Link
        label={open ? 'Ocultar resultados' : 'Resultados a largo plazo'}
        icon="stats-chart-outline"
        run={() => toggle(!open)}
      />
      {open && (
        <>
          <Text style={u.label}>
            Últimos 30 días · {owner === 'guest' ? 'Este dispositivo' : 'Este mazo'}
          </Text>
          <Text style={u.note}>
            Repasos con al menos tres días desde la valoración anterior de la misma tarjeta.
          </Text>
          <Text style={u.body}>
            Recuerdos sin pistas según tu valoración · {stats.recalled} de {stats.attempts}
          </Text>
          {stats.cases > 0 && (
            <Text style={u.body}>
              Casos nuevos resueltos · {stats.applied} de {stats.cases}
            </Text>
          )}
          {stats.self > 0 && (
            <Text style={u.body}>
              Explicaciones que consideraste completas · {stats.explained} de {stats.self}
            </Text>
          )}
        </>
      )}
    </View>
  );
}

export function MemoInsight({
  owner,
  cards,
  summary = false,
}: {
  owner: string;
  cards: ReadingIdea[];
  summary?: boolean;
}) {
  const history = useEvidence(owner, cards);
  const { tint } = useAppearance();
  const reduced = useReduced();
  const focus = history && focusIdea(cards, history);
  if (!focus?.card.origin)
    return history && !summary ? <Retention history={history} owner={owner} /> : null;
  const { card, status, misses } = focus;
  const origin = focus.card.origin;
  const waiting =
    !summary && card.memory && card.memory.due <= Date.now() && Date.now() - focus.at >= checkDelay;
  return (
    <Reveal reduced={reduced} style={{ ...u.card, backgroundColor: tint, gap: 9 }}>
      <View style={u.row}>
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#123E34',
          }}
        >
          <Ionicons name="bookmark" color={COLORS.readerLime} size={17} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={u.label}>
            Memo ·{' '}
            {status === 'applied' || status === 'recovered' || status === 'explained'
              ? 'Tu avance'
              : 'Para reforzar'}
          </Text>
          {origin.title && (
            <Text style={u.note} numberOfLines={1}>
              {origin.title}
            </Text>
          )}
        </View>
      </View>
      <Text style={[u.body, { fontFamily: font.bodyBold }]} numberOfLines={4}>
        {card.front}
      </Text>
      <Text style={u.body}>
        {misses >= 2 && (status === 'again' || status === 'forgot')
          ? 'Has marcado «Otra vez» ' +
            misses +
            ' veces en tus últimos repasos. Prueba a relacionar la respuesta con un ejemplo tuyo.'
          : advice[status]}
      </Text>
      {waiting ? (
        <Text style={u.note}>
          Intenta recordarla primero. Podrás abrir el fragmento al ver la respuesta.
        </Text>
      ) : (
        <SourcePassage key={card.id} owner={owner} origin={origin} />
      )}
      {history && !summary && <Retention history={history} owner={owner} />}
    </Reveal>
  );
}
