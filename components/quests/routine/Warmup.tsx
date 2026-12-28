import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import {
  compare,
  exposures,
  flashNext,
  flashRounds,
  flashSet,
  flashStart,
  huntPenalty,
  huntRounds,
  huntRung,
  huntSet,
  warmups,
  type Warm,
  type WarmId,
} from '../../../lib/routineWarmups';
import type { Entry } from '../../../lib/routine';
import { ladder, sequence, sizesFor, stageAt } from '../../../lib/training';
import { shuffled } from '../../../lib/warmups';
import { usePracticeLog, useReader } from '../../../store/useReaderSettings';
import { SchulteBoard } from '../SchulteBoard';
import { useAppearance } from '../useAppearance';
import { Button, font, u } from '../ui';

export const formatMark = (w: Pick<Warm, 'id' | 'mark'>) =>
  w.mark.toFixed(w.id === 'flash' ? 2 : 1).replace('.', ',') + ' s';
// Anything over a day would be refused when the account is saved.
const seconds = (since: number) =>
  Math.min(80000, Math.max(0.01, Math.round((Date.now() - since) / 10) / 100));

type Finish = (mark: number, rung: number) => void;
type Props = { log: Entry[]; finish: Finish; finished: boolean };

function Grid({ finish, finished }: Props) {
  const { width } = useWindowDimensions();
  const save = usePracticeLog();
  const reader = useReader();
  const [{ stage, size, direction, order, cells }] = useState(() => {
    const available = sizesFor(width).length * 3;
    const stage = Math.min(ladder(reader.attempts ?? []).stage, available - 1, 14);
    const { size, direction } = stageAt(stage);
    const order = sequence(size, direction);
    return { stage, size, direction, order, cells: shuffled(order.length).map((n) => n + 1) };
  });
  const state = useRef({ start: 0, count: 0, errors: 0 });
  const [{ count, miss }, show] = useState<{ count: number; miss?: number }>({ count: 0 });
  const touch = (n: number) => {
    const s = state.current;
    if (s.count === order.length || order.indexOf(n) < s.count) return;
    // The clock starts on the first tap: nobody is timed while reading the rules.
    if (!s.start) s.start = Date.now();
    if (n !== order[s.count]) {
      s.errors++;
      show({ count: s.count, miss: n });
      return;
    }
    s.count++;
    show({ count: s.count });
    if (s.count < order.length) return;
    const time = seconds(s.start);
    save({ kind: 'schulte', size, direction, seconds: time, errors: s.errors, guided: true });
    finish(time, stage);
  };
  return (
    <>
      <Text style={u.body}>
        {direction === 2
          ? `Alterna los extremos: ${order.slice(0, 4).join(', ')}…`
          : `Toca los números en orden, del ${order[0]} al ${order[order.length - 1]}.`}
      </Text>
      {!finished && (
        <Text accessibilityLiveRegion="polite" style={[u.body, { fontFamily: font.bodyBold }]}>
          {`Busca el ${order[count]}`}
        </Text>
      )}
      <SchulteBoard
        size={size}
        cells={cells}
        order={order}
        count={count}
        miss={miss}
        touch={touch}
      />
    </>
  );
}

function Option({
  label,
  run,
  state,
  disabled,
}: {
  label: string;
  run: () => void;
  state?: 'right' | 'wrong';
  disabled?: boolean;
}) {
  const { accent, tint } = useAppearance();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={run}
      style={({ pressed }) => ({
        minHeight: 50,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 8,
        borderRadius: 14,
        borderWidth: 2,
        borderColor: state === 'right' ? accent : state === 'wrong' ? '#A64622' : '#E4E3D8',
        backgroundColor:
          state === 'wrong' ? '#FCE6DB' : pressed || state === 'right' ? tint : '#FFFFFF',
      })}
    >
      <Text style={[u.body, { textAlign: 'center' }]}>{label}</Text>
    </Pressable>
  );
}

function FlashPhrases({ log, finish, finished }: Props) {
  const { tint } = useAppearance();
  const [rounds] = useState(flashSet);
  const [glance, setGlance] = useState(() => flashStart(log));
  const [round, setRound] = useState(0);
  const [phase, go] = useState<'ready' | 'fix' | 'show' | 'ask' | 'told'>('ready');
  const [picked, pick] = useState<string>();
  const { target, options } = rounds[round];
  const exposure = exposures[glance.level];
  useEffect(() => {
    if (phase !== 'fix' && phase !== 'show' && phase !== 'told') return;
    const wait =
      phase === 'fix' ? 600 : phase === 'show' ? exposure : picked === target ? 450 : 1300;
    const timer = setTimeout(() => {
      if (phase === 'fix') go('show');
      else if (phase === 'show') go('ask');
      else {
        const next = flashNext(glance, picked === target);
        if (round + 1 === flashRounds) return finish(exposures[next.level] / 1000, 0);
        setGlance(next);
        setRound(round + 1);
        go('fix');
      }
    }, wait);
    return () => clearTimeout(timer);
    // One timer per phase: the rest cannot change while it runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);
  if (finished) return null;
  return (
    <>
      {phase === 'ready' && (
        <Text style={u.body}>
          Aparece una frase y se va. Elige cuál era. Cuando aciertas dos seguidas, dura menos.
        </Text>
      )}
      <View style={u.between}>
        <Text style={u.note}>
          Frase {round + 1} de {flashRounds}
        </Text>
        <Text style={u.note}>{formatMark({ id: 'flash', mark: exposure / 1000 })} en pantalla</Text>
      </View>
      <View
        style={{
          minHeight: 120,
          borderRadius: 20,
          backgroundColor: tint,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 12,
        }}
      >
        <Text
          accessibilityLiveRegion="polite"
          style={[
            u.body,
            { fontFamily: font.bodyBold, fontSize: 25, lineHeight: 34, textAlign: 'center' },
          ]}
        >
          {phase === 'show' || phase === 'told'
            ? target
            : phase === 'ask'
              ? '• • • • • • • •'
              : phase === 'fix'
                ? '+'
                : ' '}
        </Text>
      </View>
      {phase === 'ready' ? (
        <Button label="Empezar" run={() => go('fix')} />
      ) : (
        // The answers keep their place while hidden, so the phrase never moves.
        <View
          style={{ gap: 9, opacity: phase === 'ask' || phase === 'told' ? 1 : 0 }}
          accessibilityElementsHidden={phase !== 'ask' && phase !== 'told'}
          importantForAccessibility={
            phase === 'ask' || phase === 'told' ? 'auto' : 'no-hide-descendants'
          }
        >
          {options.map((o) => (
            <Option
              key={o}
              label={phase === 'ask' || phase === 'told' ? o : ' '}
              disabled={phase !== 'ask'}
              state={
                phase !== 'told'
                  ? undefined
                  : o === target
                    ? 'right'
                    : o === picked
                      ? 'wrong'
                      : undefined
              }
              run={() => {
                pick(o);
                go('told');
              }}
            />
          ))}
        </View>
      )}
    </>
  );
}

function WordHunt({ log, finish, finished }: Props) {
  const { width } = useWindowDimensions();
  const [rung] = useState(() => huntRung(log));
  const [rounds] = useState(() => huntSet(rung));
  const [round, setRound] = useState(-1);
  const [misses, miss] = useState<string[]>([]);
  const state = useRef({ start: 0, errors: 0 });
  if (finished) return null;
  const columns = width < 360 ? 2 : 3;
  const current = rounds[Math.max(0, round)];
  const touch = (word: string) => {
    if (word !== current.target) {
      if (misses.includes(word)) return;
      state.current.errors++;
      miss([...misses, word]);
      return;
    }
    if (round + 1 === huntRounds)
      return finish(seconds(state.current.start) + state.current.errors * huntPenalty, rung);
    miss([]);
    setRound(round + 1);
  };
  if (round < 0)
    return (
      <>
        <Text style={u.body}>
          Te damos una palabra y la buscas entre otras parecidas, lo más rápido que puedas. Son{' '}
          {huntRounds} tableros de {current.words.length} palabras.
        </Text>
        <Text style={u.body}>Cada fallo suma {huntPenalty} segundos.</Text>
        <Button
          label="Empezar"
          run={() => {
            state.current.start = Date.now();
            setRound(0);
          }}
        />
      </>
    );
  return (
    <>
      <View style={u.between}>
        <Text accessibilityLiveRegion="polite" style={[u.body, { fontSize: 22, lineHeight: 30 }]}>
          Busca <Text style={{ fontFamily: font.bodyBold }}>{current.target}</Text>
        </Text>
        <Text style={u.note}>
          {round + 1} de {huntRounds}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -4 }}>
        {current.words.map((w) => (
          <View key={w} style={{ width: `${100 / columns}%`, padding: 4 }}>
            <Option
              label={w}
              state={misses.includes(w) ? 'wrong' : undefined}
              run={() => touch(w)}
            />
          </View>
        ))}
      </View>
    </>
  );
}

const games = { grid: Grid, flash: FlashPhrases, hunt: WordHunt };

export function Warmup({
  id,
  log,
  done,
}: {
  id: WarmId;
  log: Entry[];
  done: (warmup: Warm, seconds: number) => void;
}) {
  const { tint } = useAppearance();
  const [start] = useState(Date.now);
  const [result, setResult] = useState<{ warmup: Warm; spent: number }>();
  const Game = games[id];
  const past = result && compare(log, result.warmup);
  const mark = result && formatMark(result.warmup);
  return (
    <>
      <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 16 }}>
        <Text accessibilityRole="header" style={u.h2}>
          {warmups[id].name}
        </Text>
        {result && (
          <View
            accessibilityLiveRegion="polite"
            style={{ backgroundColor: tint, borderRadius: 20, padding: 18, gap: 4 }}
          >
            <Text style={[u.body, { fontFamily: font.bodyBold, fontSize: 34, lineHeight: 42 }]}>
              {mark}
            </Text>
            <Text style={u.body}>
              {id === 'flash' ? 'por frase es hasta donde has llegado hoy. ' : ''}
              {!past
                ? 'Es tu primera marca en este nivel.'
                : past.record
                  ? `Tu mejor marca. Antes era ${formatMark({ id, mark: past.best })}.`
                  : `La vez anterior: ${formatMark({ id, mark: past.last })}. Tu mejor marca: ${formatMark({ id, mark: past.best })}.`}
            </Text>
          </View>
        )}
        <Game
          log={log}
          finished={!!result}
          finish={(mark, rung) =>
            setResult({
              warmup: { id, rung, mark: Math.round(mark * 100) / 100 },
              spent: seconds(start),
            })
          }
        />
        <Text style={u.note}>
          Es para entrar en ritmo. Si lees mejor o no, lo dicen la lectura y las preguntas.
        </Text>
      </ScrollView>
      {result && <Button label="Ahora, a leer" run={() => done(result.warmup, result.spent)} />}
    </>
  );
}
