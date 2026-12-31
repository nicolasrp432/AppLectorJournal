import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { probes, scenes, type Quiz } from '../../../constants/routineStory';
import { wordCount } from '../../../lib/assessment';
import {
  choices,
  isRushed,
  questionsFor,
  routineState,
  speed,
  understood,
  wordsIn,
  type Entry,
  type RoutineState,
} from '../../../lib/routine';
import type { Warm } from '../../../lib/routineWarmups';
import { recordRoutine, useReader, useReaderSettings } from '../../../store/useReaderSettings';
import { Icon } from '../../ui/Icon';
import { useAppearance } from '../useAppearance';
import { Button, font, ink, serif, sub, u } from '../ui';
import { OwnBook, TellIt } from './OwnBook';
import { Reading } from './Reading';
import { Results } from './Results';
import { StoryArt } from './StoryArt';
import { formatMark, Warmup } from './Warmup';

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
  if (after.story !== before.story)
    return `Has terminado «${before.story.title}». La próxima vez empieza «${after.story.title}».`;
  if (!after.left)
    return `Has terminado «${before.story.title}» y todas las historias. A partir de ahora la rutina sigue con tus propios libros.`;
  if (isRushed(entry))
    return 'Has pasado el texto a más de 600 palabras por minuto. La sesión cuenta, pero no suma para subir de nivel.';
  const higher = wordsIn(after.next, Math.min(after.level + 2, after.story.end - after.next));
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

function paceNote(entry: Entry, before: RoutineState, after: RoutineState) {
  const change = after.pace - entry.pace!;
  if (change > 0) return `Lo has entendido, así que la guía empezará mañana a ${after.pace}.`;
  if (change < 0) return `La guía bajará a ${after.pace} para que no se te escapen los detalles.`;
  if (after.level > before.level)
    return `La guía sigue en ${after.pace}: primero te acostumbras al texto más largo.`;
  return understood(entry) === 'good'
    ? `La guía sigue en ${after.pace}.`
    : `La guía se queda en ${after.pace}. Subirá cuando recuerdes más.`;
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
  const book = entry.kind === 'book';
  const spent = Math.max(1, Math.round(entry.seconds / 60));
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
        ) : book ? (
          <>
            <View accessible accessibilityRole="header">
              <Text style={{ fontFamily: font.bodyBold, fontSize: 68, lineHeight: 76, color: ink }}>
                {spent}
              </Text>
              <Text style={[u.body, { fontSize: 20 }]}>
                {spent === 1 ? 'minuto con tu libro' : 'minutos con tu libro'}
              </Text>
            </View>
            <Text style={[u.body, { color: sub }]}>
              {entry.hits
                ? 'Y has sabido contarlo. Deja el libro donde vayas a leer mañana.'
                : 'Mañana vuelve una página atrás antes de seguir. A todo el mundo le pasa.'}
            </Text>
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
            {entry.pace !== undefined && !extra && (
              <Text style={[u.body, { color: sub }]}>{paceNote(entry, before, after)}</Text>
            )}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <Fact label="Recordaste" value={`${entry.hits} de ${entry.total}`} />
              {!isRushed(entry) && <Fact label="Tu ritmo" value={`${speed(entry)} ppm`} />}
              {entry.warmup ? (
                <Fact label="Calentar" value={formatMark(entry.warmup)} />
              ) : (
                <Fact label="Llevas leídas" value={`${after.total} palabras`} />
              )}
            </View>
            <Text style={u.note}>ppm son palabras por minuto, con tus pausas incluidas.</Text>
          </>
        )}
        {after.left > 0 ? (
          <View style={{ backgroundColor: '#0F342C', borderRadius: 24, overflow: 'hidden' }}>
            <StoryArt read={after.next} ratio={2.2} />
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
      <Button label="Hasta mañana" run={close} />
    </>
  );
}
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={[u.card, { flexGrow: 1, flexBasis: 96, gap: 3, padding: 12 }]}>
      <Text style={u.note}>{label}</Text>
      <Text style={[u.body, { fontFamily: font.bodyBold, fontSize: 18 }]}>{value}</Text>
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
  // The very first session goes straight to the story.
  const first = extra || !before.sessions ? 1 : 0;
  const [step, go] = useState(first);
  const { routine } = useReader();
  const [warm, setWarm] = useState<{ warmup: Warm; warm: number }>();
  const [reading, setReading] = useState<{ seconds: number; pace?: number }>({ seconds: 0 });
  const [entry, save] = useState<Entry>();
  const kind = extra ? 'extra' : before.mode;
  const book = kind === 'book';
  const probe = kind === 'test' ? probes[before.tests.length] : undefined;
  const count = extra ? 1 : before.count;
  const read = scenes.slice(before.next, before.next + count);
  const quiz = book ? [] : (probe?.quiz ?? questionsFor(before.next, count));
  const finish = (hits: number) => {
    if (entry) return;
    const result: Entry = {
      at: Date.now(),
      kind,
      from: probe ? before.tests.length : book ? 0 : before.next,
      count: probe || book ? 1 : count,
      words: book ? 0 : probe ? wordCount(probe.text) : wordsIn(before.next, count),
      ...reading,
      hits,
      total: book ? 1 : quiz.length,
      ...warm,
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
              accessibilityLabel={`Paso ${step - first + 1} de ${3 - first}`}
              style={{ flex: 1, flexDirection: 'row', gap: 6 }}
            >
              {[0, 1, 2].slice(first).map((i) => (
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
            id={before.agenda[0].id}
            log={routine?.log ?? []}
            done={(warmup, seconds) => {
              setWarm({ warmup, warm: seconds });
              go(1);
            }}
          />
        )}
        {step === 1 && book && (
          <OwnBook
            minutes={before.minutes}
            close={close}
            done={(seconds) => {
              setReading({ seconds });
              go(2);
            }}
          />
        )}
        {step === 1 && !book && (
          <Reading
            title={probe?.title ?? before.story.title}
            goal={probe ? undefined : read[0].ask}
            text={probe?.text ?? read.map((s) => s.text).join('\n\n')}
            guide={probe ? undefined : { pace: before.pace, on: before.guided }}
            done={(seconds, pace) => {
              setReading({ seconds, ...(pace === undefined ? {} : { pace }) });
              go(2);
            }}
          />
        )}
        {step === 2 && (book ? <TellIt done={finish} /> : <Recall quiz={quiz} done={finish} />)}
        {step === 3 && entry && (
          <Finish entry={entry} before={before} anchor={anchor} close={close} />
        )}
      </View>
    </SafeAreaView>
  );
}
const center = { alignItems: 'center', justifyContent: 'center' } as const;
