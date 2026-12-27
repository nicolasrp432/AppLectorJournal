import React, { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { probes, scenes, storyTitle, type Quiz } from '../../../constants/routineStory';
import { wordCount } from '../../../lib/assessment';
import {
  choices,
  isRushed,
  questionsFor,
  routineState,
  understood,
  wordsIn,
  type Entry,
  type RoutineState,
} from '../../../lib/routine';
import { ladder, sequence, sizesFor, stageAt } from '../../../lib/training';
import { shuffled } from '../../../lib/warmups';
import {
  recordRoutine,
  usePracticeLog,
  useReader,
  useReaderSettings,
} from '../../../store/useReaderSettings';
import { Icon } from '../../ui/Icon';
import { SchulteBoard } from '../SchulteBoard';
import { useAppearance } from '../useAppearance';
import { Button, font, ink, Link, serif, sub, u } from '../ui';
import { Results } from './Results';
import { StoryArt } from './StoryArt';

export const formatSeconds = (s: number) => s.toFixed(1).replace('.', ',') + ' s';

function Warmup({ done }: { done: (seconds?: number) => void }) {
  const { width } = useWindowDimensions();
  const log = usePracticeLog();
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
  const [time, finish] = useState<number>();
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
    const seconds = Math.max(0.01, Math.round((Date.now() - s.start) / 10) / 100);
    log({ kind: 'schulte', size, direction, seconds, errors: s.errors, guided: true });
    finish(seconds);
  };
  return (
    <>
      <ScrollView contentContainerStyle={{ gap: 18, paddingBottom: 16 }}>
        <Text accessibilityRole="header" style={u.h2}>
          {direction === 2
            ? `Alterna los extremos: ${order.slice(0, 4).join(', ')}…`
            : `Toca los números en orden, del ${order[0]} al ${order[order.length - 1]}`}
        </Text>
        <View style={u.between}>
          <Text accessibilityLiveRegion="polite" style={u.body}>
            {time ? `Hecho en ${formatSeconds(time)}` : `Busca el ${order[count]}`}
          </Text>
          <Text style={u.note}>Reto {stage + 1} de 15</Text>
        </View>
        <SchulteBoard
          size={size}
          cells={cells}
          order={order}
          count={count}
          miss={miss}
          touch={touch}
        />
        <Text style={u.note}>Es un calentamiento de atención. Tu lectura la medimos aparte.</Text>
      </ScrollView>
      {time ? (
        <Button label="Ahora, a leer" run={() => done(time)} />
      ) : (
        <Link label="Saltar calentamiento" run={() => done()} />
      )}
    </>
  );
}

// Counts only the time the text was on screen. A call or a locked phone pauses it.
function useReadingClock() {
  const clock = useRef({ since: Date.now(), spent: 0 });
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      const c = clock.current;
      if (state === 'active') c.since ||= Date.now();
      else if (c.since) {
        c.spent += Date.now() - c.since;
        c.since = 0;
      }
    });
    return () => sub.remove();
  }, []);
  return () => {
    const { since, spent } = clock.current;
    const total = spent + (since ? Date.now() - since : 0);
    return Math.min(86400, Math.max(0.1, Math.round(total / 100) / 10));
  };
}

function Reading({
  title,
  goal,
  text,
  done,
}: {
  title: string;
  goal?: string;
  text: string;
  done: (seconds: number) => void;
}) {
  const reader = useReader();
  const { tint } = useAppearance();
  const elapsed = useReadingClock();
  return (
    <>
      <View style={{ backgroundColor: tint, borderRadius: 16, padding: 14 }}>
        <Text style={[u.body, { fontSize: 15, lineHeight: 22 }]}>
          {goal ? (
            <>
              <Text style={{ fontFamily: font.bodyBold }}>Mientras lees, busca: </Text>
              {goal}
            </>
          ) : (
            'Prueba de lectura. Lee a tu ritmo, como lees siempre. Después habrá cinco preguntas.'
          )}
        </Text>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 15, paddingBottom: 24 }}>
        <Text accessibilityRole="header" style={{ fontFamily: serif, fontSize: 27, color: ink }}>
          {title}
        </Text>
        {text.split('\n\n').map((p, i) => (
          <Text
            key={i}
            style={{
              fontFamily: serif,
              color: ink,
              fontSize: reader.size,
              lineHeight: reader.size * (reader.spaced ? 1.86 : 1.58),
            }}
          >
            {p}
          </Text>
        ))}
      </ScrollView>
      <Button label="He terminado" run={() => done(elapsed())} />
    </>
  );
}

function Recall({ quiz, done }: { quiz: readonly Quiz[]; done: (hits: number) => void }) {
  const { accent, tint } = useAppearance();
  const [picked, pick] = useState<Record<number, number>>({});
  const all = quiz.map(choices);
  const ready = Object.keys(picked).length === quiz.length;
  return (
    <>
      <ScrollView contentContainerStyle={{ gap: 24, paddingBottom: 20 }}>
        <Text accessibilityRole="header" style={u.h2}>
          Sin mirar el texto
        </Text>
        {all.map((options, q) => (
          <View key={q} style={{ gap: 9 }}>
            <Text style={[u.body, { fontFamily: font.bodyBold, fontSize: 18 }]}>{quiz[q][0]}</Text>
            {options.map((o, i) => {
              const answered = picked[q] !== undefined;
              const mine = picked[q] === i;
              const mark = answered && o.right ? 'Correcta' : mine ? 'Tu respuesta' : '';
              return (
                <Pressable
                  key={o.text}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: answered, selected: mine }}
                  disabled={answered}
                  onPress={() => pick((p) => (p[q] === undefined ? { ...p, [q]: i } : p))}
                  style={({ pressed }) => [
                    u.between,
                    {
                      minHeight: 54,
                      paddingVertical: 9,
                      paddingHorizontal: 16,
                      borderRadius: 16,
                      borderWidth: 2,
                      borderColor: !mark ? '#E4E3D8' : o.right ? accent : '#A64622',
                      backgroundColor: mark && o.right ? tint : pressed ? tint : '#FFFFFF',
                    },
                  ]}
                >
                  <Text style={[u.body, { fontSize: 15, lineHeight: 21, flex: 1 }]}>{o.text}</Text>
                  {!!mark && (
                    <Text
                      style={[
                        u.note,
                        { fontFamily: font.bodyBold, color: o.right ? accent : '#A64622' },
                      ]}
                    >
                      {mark}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
      <Button
        label="Terminar"
        disabled={!ready}
        run={() => done(all.filter((options, q) => options[picked[q]].right).length)}
      />
    </>
  );
}

function progress(entry: Entry, before: RoutineState, after: RoutineState) {
  if (!after.left) return 'Has llegado al final de la historia.';
  if (isRushed(entry))
    return 'Has pasado el texto a más de 600 palabras por minuto. La sesión cuenta, pero no suma para subir de nivel.';
  const higher = wordsIn(after.next, Math.min(after.level + 2, after.left));
  if (after.level > before.level)
    return `Subes al nivel ${after.level}. La próxima vez leerás ${wordsIn(after.next, after.count)} palabras seguidas.`;
  if (after.level < before.level)
    return 'La próxima lectura será un poco más corta, para que vuelvas a cogerle el hilo.';
  if (after.level === 4) return 'Estás en el nivel más alto. Ahora toca mantenerlo.';
  const n = after.missing;
  const pending = `${n === 1 ? 'Te falta una sesión bien entendida' : `Te faltan ${n} sesiones bien entendidas`} para pasar a unas ${Math.round(higher / 10) * 10}.`;
  return understood(entry) === 'good'
    ? (before.sessions ? '' : 'Esta es tu marca de salida. ') + pending
    : 'Hoy se escaparon detalles. ' + pending;
}

function Finish({
  entry,
  before,
  anchor,
  close,
}: {
  entry: Entry;
  before: RoutineState;
  anchor?: string;
  close: () => void;
}) {
  const reader = useReader();
  const failed = useReaderSettings((s) => s.failed);
  const after = routineState(reader.routine, entry.at);
  const extra = entry.kind === 'extra';
  const test = entry.kind === 'test';
  return (
    <>
      <ScrollView contentContainerStyle={{ gap: 18, paddingBottom: 20 }}>
        <Text style={u.note}>{extra ? 'Escena extra' : `Sesión ${before.number} terminada`}</Text>
        {test ? (
          <>
            <Text accessibilityRole="header" style={u.h2}>
              Tu prueba de lectura
            </Text>
            {isRushed(entry) && (
              <Text style={u.body}>
                Has pasado el texto muy deprisa, así que este ritmo no dice mucho de cómo lees.
              </Text>
            )}
            <Results tests={after.tests} />
          </>
        ) : (
          <>
            <View accessible accessibilityRole="header">
              <Text style={{ fontFamily: font.bodyBold, fontSize: 68, lineHeight: 76, color: ink }}>
                {entry.words}
              </Text>
              <Text style={[u.body, { fontSize: 20 }]}>
                {extra
                  ? 'palabras más'
                  : isRushed(entry)
                    ? 'palabras, muy deprisa'
                    : 'palabras seguidas'}
              </Text>
            </View>
            {!extra && (
              <Text style={[u.body, { color: sub }]}>{progress(entry, before, after)}</Text>
            )}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Fact label="Recordaste" value={`${entry.hits} de ${entry.total}`} />
              {entry.warm ? (
                <Fact label="Calentaste en" value={formatSeconds(entry.warm)} />
              ) : (
                <Fact label="Llevas leídas" value={`${after.total} palabras`} />
              )}
            </View>
          </>
        )}
        {after.left > 0 ? (
          <View style={{ backgroundColor: '#0F342C', borderRadius: 24, overflow: 'hidden' }}>
            <StoryArt height={130} />
            <View style={{ padding: 20, gap: 6 }}>
              <Text style={[u.note, { color: '#C9D8C9' }]}>
                {'Mañana' + (anchor ? ', ' + anchor[0].toLowerCase() + anchor.slice(1) : '')}
              </Text>
              <Text style={{ fontFamily: serif, fontSize: 22, lineHeight: 30, color: '#F9F8F2' }}>
                {scenes[after.next].ask}
              </Text>
            </View>
          </View>
        ) : null}
        {failed && (
          <Text accessibilityRole="alert" style={u.body}>
            No se pudo guardar la sesión en este dispositivo.
          </Text>
        )}
      </ScrollView>
      <Button label={after.left ? 'Hasta mañana' : 'Volver'} run={close} />
    </>
  );
}
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={[u.card, { flex: 1, gap: 3, padding: 14 }]}>
      <Text style={u.note}>{label}</Text>
      <Text style={[u.body, { fontFamily: font.bodyBold, fontSize: 20 }]}>{value}</Text>
    </View>
  );
}

export function Session({
  owner,
  plan,
  extra,
  anchor,
  close,
}: {
  owner: string;
  plan: RoutineState;
  extra: boolean;
  anchor?: string;
  close: () => void;
}) {
  const { paper, accent } = useAppearance();
  // The plan moves on as soon as the session is saved. Keep the one we started with.
  const [before] = useState(plan);
  const [step, go] = useState(extra ? 1 : 0);
  const [warm, setWarm] = useState<number>();
  const [seconds, setSeconds] = useState(0);
  const [entry, save] = useState<Entry>();
  const kind = extra ? 'extra' : before.mode === 'test' ? 'test' : 'read';
  const probe = kind === 'test' ? probes[before.tests.length] : undefined;
  const count = extra ? 1 : before.count;
  const read = scenes.slice(before.next, before.next + count);
  const quiz = probe?.quiz ?? questionsFor(before.next, count);
  const finish = (hits: number) => {
    if (entry) return;
    const result: Entry = {
      at: Date.now(),
      kind,
      from: probe ? before.tests.length : before.next,
      count: probe ? 1 : count,
      words: probe ? wordCount(probe.text) : wordsIn(before.next, count),
      seconds,
      hits,
      total: quiz.length,
      ...(warm ? { warm } : {}),
    };
    recordRoutine(owner, result);
    save(result);
    go(3);
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <View
        style={{ flex: 1, width: '100%', maxWidth: 620, alignSelf: 'center', padding: 20, gap: 16 }}
      >
        {step < 3 && (
          <View style={[u.row, { gap: 14 }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Salir de la sesión"
              onPress={close}
              style={{ width: 44, height: 44, marginLeft: -10, ...center }}
            >
              <Icon name="close" size={24} color={ink} />
            </Pressable>
            <View
              accessible
              accessibilityLabel={`Paso ${step + 1} de 3`}
              style={{ flex: 1, flexDirection: 'row', gap: 6 }}
            >
              {[0, 1, 2].map((i) => (
                <View
                  key={i}
                  style={{
                    flex: 1,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: i <= step ? accent : '#DCE1D5',
                  }}
                />
              ))}
            </View>
          </View>
        )}
        {step === 0 && (
          <Warmup
            done={(s) => {
              setWarm(s);
              go(1);
            }}
          />
        )}
        {step === 1 && (
          <Reading
            title={probe?.title ?? storyTitle}
            goal={probe ? undefined : read[0].ask}
            text={probe?.text ?? read.map((s) => s.text).join('\n\n')}
            done={(s) => {
              setSeconds(s);
              go(2);
            }}
          />
        )}
        {step === 2 && <Recall quiz={quiz} done={finish} />}
        {step === 3 && entry && (
          <Finish entry={entry} before={before} anchor={anchor} close={close} />
        )}
      </View>
    </SafeAreaView>
  );
}
const center = { alignItems: 'center', justifyContent: 'center' } as const;
