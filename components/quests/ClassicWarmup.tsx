import { ExerciseDemo } from './ExerciseDemo';
import { PracticeMoment } from './PracticeMoment';
import type { MascotKey } from '../ui/MascotChar';
import { dailyPalace } from '../../lib/dailyPalace';
import { usePracticeLog } from '../../store/useReaderSettings';
import { Coach, Segment, useLevel } from './Coach';
import { RoundControl } from './StoryReader';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  practiceGame,
  buildClue,
  games,
  gridMove,
  matches,
  shuffled,
  toggleTile,
  type Build,
} from '../../lib/warmups';
import { Dictation } from '../ui/Dictation';
import { choiceProps, Button, Link, Reveal, font, ink, serif, teal, u, useReduced } from './ui';

type Done = (note: string, correct?: boolean, assisted?: boolean) => void;
type Props = {
  guide?: MascotKey;
  prompt?: string;
  id: string;
  defaultOpen?: boolean;
  sessionRound?: number;
};

export function ClassicWarmup(props: Props) {
  return Object.prototype.hasOwnProperty.call(games, props.id) ? (
    <Warmup key={props.id} {...props} />
  ) : null;
}

function Warmup({ id, guide, prompt, defaultOpen = false, sessionRound }: Props) {
  const [begun, setBegun] = useState(false);
  const [open, show] = useState(defaultOpen);
  const [attempt, setAttempt] = useState(0);
  const [step, move] = useState(0);
  const [result, report] = useState<{ note: string; correct: boolean; assisted: boolean }>();
  const reduced = useReduced();
  const [saved, save] = useLevel(id);
  const [local, set] = useState(0);
  const level = defaultOpen ? saved : local;
  const [round] = useState(sessionRound);
  const game = useMemo(
    () =>
      id === 'loci' && round !== undefined
        ? dailyPalace(round + attempt, level)
        : practiceGame(id, level, ((round ?? 0) + attempt) % 2 === 1),
    [id, level, attempt, round],
  );
  const details: Record<string, string> = {
    focus_circle: level + 2 + ' cambios de atención',
    wordspan: 3 + level * 2 + ' palabras en orden',
    reading: 'Bloques cada ' + [1.9, 1.4, 1.05][level] + ' s',
    loci:
      round !== undefined
        ? level + 3 + ' lugares'
        : level === 1
          ? 'Un objeto adicional'
          : level === 2
            ? 'Dos objetos adicionales'
            : 'Tres lugares',
    reading_test: ['Un dato clave', 'Un dato que distrae', 'Varios datos que distraen'][level],
    comprehension: 4 + level + ' pistas posibles',
    freereading: level + 2 + ' ideas para recordar',
    boss: 3 + level + ' palabras y una decisión',
  };
  const drill = game.drills[step];
  const last = step === game.drills.length - 1;
  const log = usePracticeLog();
  const finish: Done = (note, correct = true, assisted = false) => {
    if (last && defaultOpen && correct) log({ kind: 'practice', exercise: id, level });
    report({ note, correct, assisted });
  };
  const next = () => {
    move(step + 1);
    report(undefined);
  };
  const setLevel = (i: number) => {
    setBegun(false);
    if (defaultOpen) save(i);
    else set(i);
    move(0);
    report(undefined);
    setAttempt(attempt + 1);
  };
  const reset = () => {
    setBegun(false);
    move(0);
    report(undefined);
    setAttempt(attempt + 1);
  };
  if (!open)
    return <Link icon="hand-left-outline" label="Probar sin puntuar" run={() => show(true)} />;
  return (
    <>
      {guide && prompt && !result && step === 0 && <Coach name={guide} message={prompt} />}
      <View style={[u.card, s.panel]}>
        <View style={[u.between, { flexWrap: 'wrap' }]}>
          <Text style={u.label}>
            {round !== undefined ? 'Sesión de hoy' : 'Ensayo · Sin puntos'}
          </Text>
          {!defaultOpen && (
            <Link
              label="Cerrar"
              icon="close"
              run={() => {
                show(false);
                reset();
              }}
            />
          )}
        </View>
        {defaultOpen && id !== 'schulte' && step === 0 && !result && (
          <>
            <Segment
              values={['Nivel 1', 'Nivel 2', 'Nivel 3']}
              selected={level}
              onChange={setLevel}
            />
            <Text style={u.note}>{details[id]}</Text>
            {!begun && <ExerciseDemo id={id} />}
          </>
        )}
        <Text accessibilityRole="header" style={u.h2}>
          {game.title}
        </Text>
        {game.drills.length > 1 && (
          <View style={u.row}>
            {game.drills.map((d, i) => (
              <View
                key={i}
                style={{
                  flex: 1,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: i <= step ? teal : '#D8E1D2',
                }}
              />
            ))}
            <Text style={u.note}>
              {step + 1} de {game.drills.length}
            </Text>
          </View>
        )}
        <Reveal key={attempt + '-' + step + '-' + !!result} reduced={reduced} style={{ gap: 12 }}>
          {result ? (
            <>
              {last && defaultOpen && guide ? (
                <PracticeMoment
                  name={guide}
                  mood={result.correct ? 'success' : 'think'}
                  outcome={{
                    label: 'Nivel ' + (level + 1),
                    value: result.assisted
                      ? 'Lo has corregido'
                      : result.correct
                        ? 'Ensayo completado'
                        : 'Repasa la explicación',
                  }}
                >
                  <Text style={u.body}>{result.note}</Text>
                </PracticeMoment>
              ) : (
                <View accessibilityLiveRegion="polite" style={[s.box, !result.correct && s.amber]}>
                  <Text style={[u.body, s.bold]}>
                    {result.assisted
                      ? 'Lo has corregido'
                      : result.correct
                        ? last
                          ? 'Ensayo completado'
                          : 'Paso completado'
                        : 'Repasa la explicación'}
                  </Text>
                  <Text style={u.body}>{result.note}</Text>
                </View>
              )}
              {last && defaultOpen && result.correct && !result.assisted && level < 2 && (
                <Button label={'Subir al nivel ' + (level + 2)} run={() => setLevel(level + 1)} />
              )}
              {last && defaultOpen && level > 0 && (
                <Link label="Bajar un nivel" icon="arrow-down" run={() => setLevel(level - 1)} />
              )}
              {last ? (
                <Button icon="refresh" label="Otro ensayo" run={reset} secondary />
              ) : (
                <Button label="Continuar" run={next} />
              )}
            </>
          ) : drill.kind === 'page' ? (
            <Passage
              onBegin={() => setBegun(true)}
              body={drill.body}
              clock={drill.clock}
              next={next}
            />
          ) : drill.kind === 'focus' ? (
            <Focus onBegin={() => setBegun(true)} count={2 + level} finish={finish} />
          ) : drill.kind === 'grid' ? (
            <Grid reverse={drill.reverse} finish={finish} />
          ) : drill.kind === 'series' ? (
            <Series
              onBegin={() => setBegun(true)}
              cards={drill.cards}
              auto={drill.auto}
              level={level}
              next={next}
            />
          ) : drill.kind === 'number' ? (
            <Counter {...drill} finish={finish} />
          ) : drill.kind === 'recall' ? (
            <Recall
              {...drill}
              repeat={reset}
              onCompare={() => {
                if (defaultOpen) log({ kind: 'practice', exercise: id, level });
              }}
            />
          ) : (
            <BuildAnswer drill={drill} finish={finish} />
          )}
        </Reveal>
      </View>
    </>
  );
}

function Passage({
  onBegin,
  body,
  clock,
  next,
}: {
  onBegin: () => void;
  body: string;
  clock?: boolean;
  next: () => void;
}) {
  const [start, begin] = useState<number>();
  const [elapsed, stop] = useState<number>();
  if (clock && start === undefined)
    return (
      <>
        <Text style={u.body}>Lee a tu ritmo. Detén el reloj al terminar y responde sin mirar.</Text>
        <Button
          label="Empezar lectura"
          run={() => {
            onBegin();
            begin(Date.now());
          }}
          icon="stopwatch-outline"
        />
      </>
    );
  if (elapsed !== undefined)
    return (
      <>
        <Text style={u.h2} accessibilityLiveRegion="polite">
          {elapsed < 1 ? 'Menos de 1 s' : elapsed + ' s de lectura'}
        </Text>
        <Text style={u.note}>
          Este fragmento es demasiado breve para estimar tu velocidad habitual.
        </Text>
        <Button label="Continuar" run={next} />
      </>
    );
  return (
    <>
      <Text selectable style={s.prose}>
        {body}
      </Text>
      <Button
        label="Terminé de leer"
        run={() => (start === undefined ? next() : stop(Math.floor((Date.now() - start) / 1000)))}
      />
    </>
  );
}

function Counter({
  question,
  unit,
  answer,
  why,
  finish,
}: {
  question: string;
  unit: string;
  answer: number;
  why: string;
  finish: Done;
}) {
  const [value, set] = useState(5);
  const [missed, miss] = useState(false);
  return (
    <>
      <Text style={u.body}>{question}</Text>
      <View style={[s.box, u.between]}>
        <Link icon="remove" label="Menos" run={() => set(value === 1 ? 12 : value - 1)} />
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={u.note}>{unit}</Text>
          <Text accessibilityLiveRegion="polite" style={u.h2}>
            {value}
          </Text>
        </View>
        <Link icon="add" label="Más" run={() => set(value === 12 ? 1 : value + 1)} />
      </View>
      {missed && (
        <Text accessibilityLiveRegion="polite" style={u.body}>
          Piensa qué suceso corresponde a cada número del relato. Ajusta tu elección y vuelve a
          probar.
        </Text>
      )}
      <Button
        label="Comprobar"
        run={() => (value === answer ? finish(why, true, missed) : miss(true))}
      />
      {missed && <Link label="Ver solución" icon="eye-outline" run={() => finish(why, false)} />}
    </>
  );
}

function Focus({ onBegin, finish, count }: { onBegin: () => void; finish: Done; count: number }) {
  const reduced = useReduced();
  const scale = useRef(new Animated.Value(0.6)).current;
  const [cycle, set] = useState(0);
  const [ready, mark] = useState(false);
  useEffect(() => {
    if (!cycle) return;
    if (reduced) scale.setValue(1);
    const pulse = (toValue: number) =>
      Animated.timing(scale, {
        toValue,
        duration: 1450,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: Platform.OS !== 'web',
      });
    const motion = Animated.sequence([pulse(1), pulse(0.6)]);
    if (!reduced) motion.start();
    const timer = setTimeout(() => mark(true), 3000);
    return () => {
      clearTimeout(timer);
      motion.stop();
    };
  }, [cycle, scale, reduced]);
  const start = () => {
    onBegin();
    mark(false);
    set(cycle + 1);
  };
  return (
    <>
      <Text style={u.body}>
        Mira el centro. Cuando el punto se convierta en un aro, tócalo. Hazlo {count} veces, a tu
        ritmo.
      </Text>
      <Pressable
        accessibilityRole="button"
        disabled={!ready}
        accessibilityState={{ disabled: !ready }}
        accessibilityLabel={ready ? 'Toca el aro' : 'Punto central'}
        style={s.target}
        onPress={() =>
          cycle < count
            ? start()
            : finish(
                'Has seguido ' +
                  count +
                  ' cambios. Si te distraes, vuelve al punto central con calma.',
              )
        }
      >
        <Animated.View style={[s.disk, { transform: [{ scale }] }]} />
        <View style={[s.dot, ready && s.ring]} />
      </Pressable>
      {cycle === 0 ? (
        <Button label="Empezar" run={start} />
      ) : (
        <Text accessibilityLiveRegion="polite" style={[u.body, s.bold, { textAlign: 'center' }]}>
          {cycle} de {count} · {ready ? 'Toca el aro' : 'Observa el punto'}
        </Text>
      )}
    </>
  );
}

function Grid({ reverse, finish }: { reverse: boolean; finish: Done }) {
  const [cells] = useState(() => shuffled(9).map((n) => n + 1));
  const [count, advance] = useState(0);
  const [hint, alert] = useState(false);
  const pick = (n: number) => {
    const value = gridMove(count, n, reverse);
    if (value === 9)
      return finish(
        'Has recorrido las nueve casillas ' + (reverse ? 'de mayor a menor.' : 'de menor a mayor.'),
      );
    alert(value === count);
    advance(value);
  };
  return (
    <>
      <Text style={u.body}>Toca los números del {reverse ? '9 al 1' : '1 al 9'}.</Text>
      <Text style={[u.body, s.bold]} accessibilityLiveRegion="polite">
        {hint ? 'Vuelve a buscar el ' : 'Ahora toca el '}
        {reverse ? 9 - count : count + 1}.
      </Text>
      <View style={s.grid}>
        {[0, 3, 6].map((row) => (
          <View key={row} style={u.row}>
            {cells.slice(row, row + 3).map((n) => {
              const used = reverse ? n > 9 - count : n <= count;
              return (
                <Pressable
                  key={n}
                  accessibilityRole="button"
                  disabled={used}
                  accessibilityState={{ disabled: used }}
                  style={({ pressed }) => [
                    s.tile,
                    { flex: 1, minHeight: 54 },
                    used && s.on,
                    pressed && s.press,
                  ]}
                  onPress={() => pick(n)}
                >
                  <Text style={[u.h2, used && s.white]}>{n}</Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </>
  );
}

function Series({
  onBegin,
  cards,
  auto,
  level,
  next,
}: {
  onBegin: () => void;
  cards: string[];
  level: number;
  auto?: boolean;
  next: () => void;
}) {
  const [index, go] = useState(0);
  const [run, play] = useState(false);
  const [rate, pace] = useState(level);
  const last = index === cards.length - 1;
  const reduced = useReduced();
  useEffect(() => {
    if (!run || last) return;
    const timer = setTimeout(() => go(index + 1), [1900, 1400, 1050][rate]);
    return () => clearTimeout(timer);
  }, [index, last, run, rate]);
  return (
    <>
      <Text style={u.body}>
        {auto
          ? 'Une los bloques para entender la frase.'
          : 'Imagina cada escena y enlázala con la anterior. Recuerda el orden.'}
      </Text>
      <View style={[s.box, { minHeight: 124, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={u.note}>
          {index + 1} / {cards.length}
        </Text>
        <Reveal key={index} reduced={reduced}>
          <Text style={[u.h2, { textAlign: 'center' }]} accessibilityLiveRegion="polite">
            {cards[index]}
          </Text>
        </Reveal>
      </View>
      {auto && !last && (
        <View style={[u.between, { flexWrap: 'wrap' }]}>
          <RoundControl
            label="Más lento"
            icon="remove"
            disabled={rate === 0}
            run={() => pace(rate - 1)}
          />
          <RoundControl
            label={run ? 'Pausa' : 'Reproducir'}
            main
            icon={run ? 'pause' : 'play'}
            run={() => {
              onBegin();
              play(!run);
            }}
          />
          <RoundControl
            label="Más rápido"
            icon="add"
            disabled={rate === 2}
            run={() => pace(rate + 1)}
          />
        </View>
      )}
      {auto && !last && (
        <Text style={[u.note, { textAlign: 'center' }]}>
          Un bloque cada {[1.9, 1.4, 1.05][rate].toLocaleString('es-ES')} s
        </Text>
      )}
      <Button
        label={last ? 'Recordar sin mirar' : 'Siguiente'}
        run={() => {
          play(false);
          if (last) next();
          else go(index + 1);
        }}
      />
    </>
  );
}

function BuildAnswer({ drill, finish }: { drill: Build; finish: Done }) {
  const [order] = useState(() =>
    drill.unordered ? drill.tiles.map((_, i) => i) : shuffled(drill.tiles.length),
  );
  const [selected, set] = useState<number[]>([]);
  const [retry, revise] = useState(false);
  const [hint, hintAt] = useState('');
  const complete = selected.length === drill.correct.length;
  const preview = selected.map((n) => drill.tiles[n]).join(' → ');
  return (
    <>
      <Text style={u.body}>{drill.task}</Text>
      {!drill.unordered && (
        <View style={s.box} accessibilityLiveRegion="polite">
          {drill.places ? (
            drill.places.map((place, i) => (
              <Text key={place} style={[u.body, i === selected.length && s.bold]}>
                {i === selected.length ? '→ ' : ''}
                {place} · {drill.tiles[selected[i]] ?? '…'}
              </Text>
            ))
          ) : (
            <Text style={[u.body, s.bold]}>{preview || 'Toca las fichas para empezar.'}</Text>
          )}
        </View>
      )}
      <View style={[u.row, { flexWrap: 'wrap' }]}>
        {order.map((index) => {
          const active = selected.includes(index);
          return (
            <Pressable
              key={index}
              {...choiceProps(active, true)}
              disabled={complete && !active}
              onPress={() => {
                hintAt('');
                set((prev) => toggleTile(drill, prev, index));
              }}
              style={({ pressed }) => [
                s.tile,
                drill.unordered && { width: '100%' },
                active && s.on,
                pressed && s.press,
              ]}
            >
              <Text style={[u.body, active && s.white]}>{drill.tiles[index]}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={u.note}>
        {selected.length} de {drill.correct.length} · Vuelve a tocar una ficha para quitarla.
      </Text>
      {!!hint && (
        <Text
          style={[u.body, s.amber, { padding: 12, borderRadius: 12 }]}
          accessibilityLiveRegion="polite"
        >
          {hint}
        </Text>
      )}
      <Button
        label="Comprobar"
        disabled={!complete || !!hint}
        run={() => {
          if (matches(drill, selected)) finish(drill.why, true, retry);
          else {
            revise(true);
            hintAt(buildClue(drill, selected));
          }
        }}
      />
      {!!hint && (
        <Link
          label="Ver solución"
          icon="eye-outline"
          run={() => finish('Tu selección · ' + preview + '\n\n' + drill.why, false)}
        />
      )}
    </>
  );
}

function Recall({
  question,
  ideas,
  repeat,
  onCompare,
}: {
  question: string;
  ideas: string[];
  repeat: () => void;
  onCompare: () => void;
}) {
  const [draft, write] = useState('');
  const [compare, show] = useState(false);
  const [marked, mark] = useState<string[]>([]);
  return (
    <>
      <Text style={u.body}>{question}</Text>
      {compare ? (
        <View style={s.box}>
          <Text style={u.label}>Tu explicación</Text>
          <Text style={u.body}>{draft}</Text>
          <Text style={u.note}>
            Marca las ideas que ya incluía tu respuesta, aunque las contaras con otras palabras.
          </Text>
          {ideas.map((idea) => (
            <Pressable
              key={idea}
              {...choiceProps(marked.includes(idea), true)}
              onPress={() =>
                mark((old) => (old.includes(idea) ? old.filter((x) => x !== idea) : [...old, idea]))
              }
              style={[s.tile, marked.includes(idea) && s.on]}
            >
              <Text style={[u.body, marked.includes(idea) && s.white]}>{idea}</Text>
            </Pressable>
          ))}
          <Text accessibilityLiveRegion="polite" style={u.body}>
            Autoevaluación · {marked.length} de {ideas.length} ideas.
          </Text>
          <Button icon="refresh" label="Otro ensayo" run={repeat} secondary />
        </View>
      ) : (
        <>
          <TextInput
            style={[u.card, u.body, { minHeight: 110 }]}
            multiline
            textAlignVertical="top"
            maxLength={500}
            value={draft}
            onChangeText={write}
            accessibilityLabel="Tu explicación"
            placeholder="Escribe o dicta tu explicación…"
          />
          <Dictation draftField={JSON.stringify(["warmup",question,ideas])} value={draft} onChangeText={write} maxLength={500} />
          <Button
            label="Comparar ideas"
            disabled={!draft.trim()}
            run={() => {
              show(true);
              onCompare();
            }}
          />
        </>
      )}
    </>
  );
}

const s = StyleSheet.create({
  panel: { padding: 14, maxWidth: 650, width: '100%', alignSelf: 'center', gap: 12 },
  box: { padding: 14, gap: 9, borderRadius: 14, backgroundColor: '#EAF1E4' },
  amber: { backgroundColor: '#FAECDC' },
  bold: { fontFamily: font.bodyBold },
  white: { color: 'white' },
  prose: { fontFamily: serif, fontSize: 21, lineHeight: 31, color: ink },
  target: { height: 150, alignItems: 'center', justifyContent: 'center' },
  disk: { position: 'absolute', height: 144, width: 144, borderRadius: 72, backgroundColor: teal },
  dot: { width: 16, height: 16, borderRadius: 8, backgroundColor: 'white' },
  ring: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 7,
    borderColor: 'white',
    backgroundColor: teal,
  },
  grid: { gap: 9, width: '100%', maxWidth: 300, alignSelf: 'center' },
  tile: {
    borderRadius: 13,
    minHeight: 48,
    paddingHorizontal: 13,
    paddingVertical: 9,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#BFCCC3',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
  },
  on: { backgroundColor: teal, borderColor: teal },
  press: { opacity: 0.64 },
});
