import { ExerciseDemo } from './ExerciseDemo';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  Modal,
  ScrollView,
  Platform,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { Icon as Ionicons } from '../ui/Icon';
import { frame, wordList, type ReadingMode } from '../../lib/readingModes';
import { readingLoad } from '../../lib/adaptive';
import { readings, paceStep } from '../../lib/practice';
import { usePracticeLog, useReader, useReaderSettings } from '../../store/useReaderSettings';
import { useTrail } from '../../store/useTrail';
import { Button, Link, font, serif, u, useReduced, ink, type Icon } from './ui';
import { useAppearance } from './useAppearance';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Coach } from './Coach';

const options: [ReadingMode, string, Icon, string][] = [
  ['scroll', 'Libre', 'reader-outline', 'Desplázate a tu ritmo.'],
  ['page', 'Páginas', 'book-outline', 'Cambia de página con las flechas.'],
  ['guide', 'Guía', 'color-wand-outline', 'Sigue el resaltado.'],
  ['chunk', 'Bloques', 'reorder-three-outline', 'Lee tres palabras de un vistazo.'],
  ['rsvp', 'Fija', 'locate-outline', 'Mantén la vista en el centro.'],
];
export function RoundControl({
  label,
  icon,
  run,
  main = false,
  disabled = false,
}: {
  label: string;
  icon: Icon;
  run: () => void;
  main?: boolean;
  disabled?: boolean;
}) {
  const { accent, tint } = useAppearance();
  const reduced = useReduced();
  const scale = useRef(new Animated.Value(1)).current;
  const press = (down: boolean) => {
    if (!reduced)
      Animated.spring(scale, {
        toValue: down ? 0.91 : 1,
        stiffness: 810,
        damping: 54,
        mass: 0.9,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
  };
  return (
    <Pressable
      onPress={run}
      onPressIn={() => press(true)}
      onPressOut={() => press(false)}
      disabled={disabled}
      accessibilityState={{ disabled }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 44,
        minHeight: 48,
        opacity: disabled ? 0.32 : pressed ? 0.72 : 1,
      })}
    >
      <Animated.View
        style={{
          width: main ? 54 : 44,
          height: main ? 54 : 44,
          backgroundColor: main ? accent : tint,
          borderRadius: 28,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ scale: reduced ? 1 : scale }],
        }}
      >
        <Ionicons name={icon} color={main ? 'white' : accent} size={main ? 24 : 21} />
      </Animated.View>
    </Pressable>
  );
}

type RouteGuide = {
  pace: number;
  span: number;
  minimumSpan: number;
  setPace: (value: number) => void;
  setSpan: (value: number) => void;
};

export function StoryReader({
  text,
  size,
  spaced = false,
  paused = false,
  initial = 'scroll',
  routeGuide,
  sessionGroup,
  initialWord = 0,
  onPosition,
  onFinishReading,
  onMode,
  onEnd,
  onMove,
}: {
  text: string;
  size: number;
  spaced?: boolean;
  paused?: boolean;
  initial?: ReadingMode;
  routeGuide?: RouteGuide;
  initialWord?: number;
  onPosition?: (index: number) => void;
  onFinishReading?: (endWord: number) => void;
  sessionGroup?: Pick<RouteGuide, 'span' | 'setSpan'>;
  onMode?: (mode: ReadingMode) => void;
  onEnd?: (guidedFinish: boolean) => void;
  onMove?: () => void;
}) {
  const [mode, setMode] = useState<ReadingMode>(initial);
  const [cursor, go] = useState(initialWord);
  useEffect(() => {
    onPosition?.(cursor);
  }, [cursor, onPosition]);
  const [playing, play] = useState(false);
  const owner = useTrail((s) => s.owner) ?? 'guest';
  const save = useReaderSettings((s) => s.save);
  const reader = useReader();
  const wpm = routeGuide?.pace ?? reader.pace ?? 180;
  const span = routeGuide?.span ?? sessionGroup?.span ?? reader.span ?? 1;
  const updatePace = (pace: number) =>
    routeGuide ? routeGuide.setPace(pace) : save(owner, { pace });
  const updateSpan = (n: number) =>
    routeGuide
      ? routeGuide.setSpan(n)
      : sessionGroup
        ? sessionGroup.setSpan(n)
        : save(owner, { span: n });
  // The coast challenge only offers qualifying blocks (2–4). Resizing
  // there must not strand the reader with a disabled question at the end.
  // Elsewhere a new block size starts a new measurement.
  const covered = useRef(0);
  const [full, expand] = useState(false);
  const { paper } = useAppearance();
  const toggle = () => {
    play(false);
    expand(!full);
  };
  const viewport = useRef<ScrollView>(null);
  const focused = useIsFocused();
  const { accent, tint } = useAppearance();
  const reduced = useReduced();
  const { width, height } = useWindowDimensions();
  const words = useMemo(() => wordList(text), [text]);
  const { start, end, at, highlight, next, previous, delay } = frame(
    words,
    cursor,
    mode,
    wpm,
    Math.min(
      18,
      Math.max(5, Math.floor((Math.min(width, 620) - 64) / (size * (spaced ? 1.5 : 1)))),
    ),
    span,
  );
  const complete = cursor >= words.length;
  const timed = mode !== 'scroll' && mode !== 'page';
  const fade = useRef(new Animated.Value(1)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const [track, measure] = useState(0);
  const reached = next;
  useEffect(() => {
    viewport.current?.scrollTo({ y: 0, animated: false });
  }, [mode, start, full]);
  const ratio = reached / Math.max(1, words.length);
  useEffect(() => {
    if (reduced) {
      progress.setValue(ratio);
      return;
    }
    Animated.spring(progress, {
      toValue: ratio,
      stiffness: 650,
      damping: 51,
      overshootClamping: true,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [progress, ratio, reduced]);
  useEffect(() => {
    if (!reduced && (mode === 'chunk' || mode === 'page' || (mode === 'rsvp' && wpm <= 240))) {
      fade.setValue(mode === 'rsvp' ? 0.85 : 0.64);
      Animated.timing(fade, {
        toValue: 1,
        duration: mode === 'rsvp' ? 65 : 115,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    } else fade.setValue(1);
  }, [fade, mode, start, reduced, wpm]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') play(false);
    });
    return () => sub.remove();
  }, []);
  const finished = useRef(onEnd);
  finished.current = onEnd;
  useEffect(() => {
    if (!playing) return;
    if (!focused || paused || !timed || complete) {
      play(false);
      return;
    }
    const task = setTimeout(() => {
      if (mode === 'guide' && highlight <= covered.current)
        covered.current = Math.max(covered.current, next);
      go(next);
      if (next >= words.length) {
        play(false);
        finished.current?.(mode === 'guide' && covered.current >= words.length);
      }
    }, delay);
    return () => clearTimeout(task);
  }, [playing, focused, paused, timed, complete, next, delay, words.length, mode, highlight, span]);
  const move = (pos: number) => {
    play(false);
    go(pos);
    if (pos === 0) covered.current = 0;
    onMove?.();
  };
  const style = {
    fontFamily: serif,
    fontSize: size,
    lineHeight: Math.round(size * (spaced ? 1.86 : 1.55)),
    letterSpacing: spaced ? 1.2 : 0,
  };
  const page = words.slice(start, end);
  const single = mode === 'rsvp' || mode === 'chunk';
  const detail = options.find((o) => o[0] === mode)!;
  const short = full && height < 500;
  const surface = (
    <View style={{ gap: short ? 2 : width < 360 ? 6 : 9, flex: full ? 1 : undefined }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {routeGuide ? (
          <View style={[u.row, { flex: 1 }]}>
            <Ionicons name="color-wand-outline" size={18} color={accent} />
            <Text style={u.label}>Lectura guiada</Text>
          </View>
        ) : (
          options.map(([key, label, icon]) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityState={{ selected: mode === key }}
              accessibilityLabel={label}
              onPress={() => {
                if (mode !== key) {
                  move(at);
                  covered.current = 0;
                  setMode(key);
                  onMode?.(key);
                }
              }}
              style={({ pressed }) => ({
                flex: 1,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                paddingVertical: 7,
                gap: 4,
                minHeight: 54,
                backgroundColor: pressed ? tint : 'transparent',
              })}
            >
              <Ionicons name={icon} size={19} color={mode === key ? accent : ink} />
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{
                  fontFamily: font.bodyBold,
                  color: mode === key ? accent : ink,
                  fontSize: width < 360 ? 10 : 12,
                }}
              >
                {label}
              </Text>
              <View
                style={{
                  height: 3,
                  width: 22,
                  borderRadius: 4,
                  backgroundColor: mode === key ? accent : 'transparent',
                }}
              />
            </Pressable>
          ))
        )}
        <Pressable
          onPress={toggle}
          accessibilityRole="button"
          accessibilityLabel={full ? 'Salir de pantalla completa' : 'Pantalla completa'}
          style={{ minWidth: 44, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name={full ? 'contract-outline' : 'expand-outline'} size={21} color={ink} />
        </Pressable>
      </View>
      {mode === 'guide' && (
        <View style={u.between}>
          <Text style={[u.note, { flex: 1 }]}>Palabras por paso</Text>
          <View style={{ flexDirection: 'row' }}>
            {[1, 2, 3, 4]
              .filter((n) => n >= (routeGuide?.minimumSpan ?? 1))
              .map((n) => (
                <Pressable
                  key={n}
                  accessibilityRole="button"
                  accessibilityLabel={n === 1 ? '1 palabra' : n + ' palabras'}
                  accessibilityState={{ selected: n === span }}
                  onPress={() => {
                    play(false);
                    if (n !== span && routeGuide?.minimumSpan !== 2) covered.current = 0;
                    updateSpan(n);
                  }}
                  style={{
                    width: 44,
                    minHeight: 44,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      width: 34,
                      lineHeight: 34,
                      textAlign: 'center',
                      overflow: 'hidden',
                      borderRadius: 17,
                      backgroundColor: n === span ? accent : tint,
                      color: n === span ? 'white' : ink,
                      fontFamily: font.bodyBold,
                      fontSize: 16,
                    }}
                  >
                    {n}
                  </Text>
                </Pressable>
              ))}
          </View>
        </View>
      )}
      {!short && (
        <View style={u.between}>
          <Text style={[u.note, { flex: 1 }]}>
            {complete && timed ? 'Lectura terminada' : detail[3]}
          </Text>
          <Text style={u.note}>
            {mode === 'scroll'
              ? words.length + ' palabras'
              : mode === 'page'
                ? 'Pág. ' + (1 + start / 60) + ' / ' + Math.ceil(words.length / 60)
                : reached + ' / ' + words.length}
          </Text>
        </View>
      )}
      <ScrollView
        ref={viewport}
        scrollEnabled={full}
        style={{ flex: full ? 1 : undefined, flexGrow: full ? 1 : 0, flexShrink: full ? 1 : 0 }}
        contentContainerStyle={{
          gap: 14,
          flexGrow: 1,
          justifyContent: full && timed ? 'center' : 'flex-start',
        }}
      >
        {mode === 'scroll' ? (
          text.split(/\n\s*\n/).map((p, i) => (
            <Text key={i} selectable style={[u.body, style]}>
              {p}
            </Text>
          ))
        ) : (
          <View
            style={[
              !full && u.card,
              {
                minHeight: single ? 160 : mode === 'guide' ? 32 + style.lineHeight * 5 : 0,
                justifyContent: mode === 'guide' ? 'flex-start' : 'center',
                padding: 15,
              },
            ]}
          >
            {mode === 'rsvp' && (
              <View
                style={{ width: 2, height: 14, backgroundColor: accent, alignSelf: 'center' }}
              />
            )}
            <Animated.View
              style={{
                opacity: fade,
                justifyContent: 'center',
                minHeight: single ? 72 : undefined,
              }}
            >
              <Text
                selectable
                style={[
                  u.body,
                  style,
                  single && {
                    textAlign: 'center',
                    fontSize: mode === 'rsvp' ? Math.max(30, size + 8) : size + 3,
                    lineHeight: Math.max(42, size * 1.6),
                  },
                ]}
              >
                {mode === 'guide' ? (
                  <>
                    {highlight > start ? words.slice(start, highlight).join(' ') + ' ' : ''}
                    <Text style={{ backgroundColor: '#FBE49B', color: '#17352B' }}>
                      {words.slice(highlight, next).join(' ')}
                    </Text>
                    {next < end ? ' ' + words.slice(next, end).join(' ') : ''}
                  </>
                ) : (
                  page.join(' ')
                )}
              </Text>
            </Animated.View>
            {mode === 'rsvp' && (
              <View
                style={{ width: 2, height: 14, backgroundColor: accent, alignSelf: 'center' }}
              />
            )}
          </View>
        )}
      </ScrollView>
      {mode !== 'scroll' && (
        <>
          <View
            onLayout={(e) => measure(e.nativeEvent.layout.width)}
            style={{ height: 4, overflow: 'hidden', borderRadius: 3, backgroundColor: tint }}
          >
            <Animated.View
              style={{
                height: 4,
                backgroundColor: accent,
                borderRadius: 3,
                transform: [
                  {
                    translateX: progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-track, 0],
                    }),
                  },
                ],
              }}
            />
          </View>
          <View style={{ gap: 8, alignSelf: 'center', width: '100%', maxWidth: 380 }}>
            <View style={[u.row, { justifyContent: 'space-between', gap: 2 }]}>
              {timed && (
                <RoundControl
                  label="Más lento"
                  icon="remove"
                  disabled={wpm <= 80}
                  run={() => updatePace(paceStep(wpm, -20))}
                />
              )}
              <RoundControl
                label="Anterior"
                icon="play-skip-back"
                disabled={at === 0}
                run={() => move(previous)}
              />
              {timed ? (
                <RoundControl
                  label={playing ? 'Pausa' : complete ? 'Repetir' : 'Reproducir'}
                  icon={playing ? 'pause' : complete ? 'refresh' : 'play'}
                  main
                  run={() => {
                    if (complete) {
                      go(0);
                      covered.current = 0;
                      onMove?.();
                    }
                    play(!playing);
                  }}
                />
              ) : (
                <Text style={u.note}>Página {start / 60 + 1}</Text>
              )}
              <RoundControl
                label={routeGuide || next >= words.length ? 'Volver al inicio' : 'Siguiente'}
                icon={routeGuide || next >= words.length ? 'refresh' : 'play-skip-forward'}
                run={() => move(routeGuide || next >= words.length ? 0 : next)}
              />
              {timed && (
                <RoundControl
                  label="Más rápido"
                  icon="add"
                  disabled={wpm >= 400}
                  run={() => updatePace(paceStep(wpm, 20))}
                />
              )}
            </View>
            {timed && (
              <Text
                style={[u.note, { textAlign: 'center', color: accent, fontFamily: font.bodyBold }]}
                accessibilityLiveRegion="polite"
              >
                Ritmo elegido · {wpm} palabras/min
              </Text>
            )}
          </View>
        </>
      )}
      {onFinishReading && (!full || !short) && (
        <Button
          label={
            mode === 'scroll' && onPosition
              ? 'He leído todo · Recordar'
              : mode === 'scroll' || complete
                ? 'Terminar y recordar'
                : 'Recordar hasta aquí'
          }
          icon="albums-outline"
          disabled={
            playing || !words.length || (timed && !complete && next < Math.min(8, words.length))
          }
          run={() => onFinishReading(mode === 'scroll' ? words.length : next)}
        />
      )}
      {full && !short && !onFinishReading && (
        <Button label={complete ? 'Volver al ejercicio' : 'Salir del lector'} run={toggle} />
      )}
    </View>
  );
  if (!full) return surface;
  return (
    <Modal
      visible
      presentationStyle="fullScreen"
      animationType={reduced ? 'none' : 'fade'}
      onRequestClose={toggle}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
        <View
          style={{
            flex: 1,
            width: '100%',
            maxWidth: 680,
            alignSelf: 'center',
            paddingHorizontal: 14,
            paddingVertical: 8,
          }}
        >
          {surface}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

export function Rhythm({
  adaptive = false,
  lessonSpan,
  paused,
  onTop,
  coastStep,
  returnToMap,
}: {
  paused: boolean;
  onTop: () => void;
  coastStep?: number;
  adaptive?: boolean;
  lessonSpan?: number;
  returnToMap?: () => void;
}) {
  const log = usePracticeLog();
  const compact = useWindowDimensions().height < 750;
  const reader = useReader();
  const personal = adaptive || !!returnToMap;
  const [index, select] = useState(() => {
    const unseen = readings.findIndex((_, i) => reader.readingFirst?.[i] === undefined);
    if (unseen !== -1) return unseen;
    const seen = new Map<number, number>();
    for (const a of reader.attempts ?? [])
      if (a.kind === 'rhythm') seen.set(a.index, Math.max(a.at, seen.get(a.index) ?? 0));
    return readings.map((_, i) => i).sort((a, b) => (seen.get(a) ?? 0) - (seen.get(b) ?? 0))[0];
  });
  const owner = useTrail((s) => s.owner) ?? 'guest';
  const save = useReaderSettings((s) => s.save);
  const [load, setLoad] = useState(() =>
    readingLoad(reader.attempts ?? [], reader.checks ?? [], Date.now()),
  );
  const minimumSpan = coastStep === 8 ? 2 : 1;
  const [routeSpan, setRouteSpan] = useState(() => Math.max(minimumSpan, load.span));
  // Adventure settings are local to the challenge, leaving free practice intact.
  const [routePace, setRoutePace] = useState(load.pace);
  const [mode, setMode] = useState<ReadingMode>('guide');
  const [guidedFinish, setGuidedFinish] = useState(false);
  // Trying a class should not overwrite the reader's preferred group size.
  const [group, setGroup] = useState(lessonSpan);
  const span = personal ? routeSpan : (group ?? reader.span ?? 1);
  const [checking, check] = useState(false);
  const [recovered, celebrate] = useState(false);
  const [answer, choose] = useState<number>();
  const [demo, setDemo] = useState(false);
  const [done, finish] = useState(false);
  const r = readings[index];
  const nextLoad =
    personal && answer !== undefined && guidedFinish && mode === 'guide'
      ? readingLoad(reader.attempts ?? [], reader.checks ?? [], Date.now())
      : undefined;
  const reset = (n: number) => {
    if (nextLoad) {
      setLoad(nextLoad);
      setRoutePace(nextLoad.pace);
      setRouteSpan(Math.max(minimumSpan, nextLoad.span));
    }
    select(n);
    setMode('guide');
    setGuidedFinish(false);
    check(false);
    choose(undefined);
    finish(false);
    onTop();
  };
  const right = r.correct === answer;
  return (
    <>
      {!compact && (
        <Text style={u.label}>
          Ritmo de lectura · Texto {index + 1} de {readings.length}
        </Text>
      )}
      <Text style={compact ? u.h2 : u.h1}>{r.title}</Text>
      {!checking ? (
        <>
          <Coach
            name="swift"
            mood={done ? 'success' : 'read'}
            message={
              done
                ? 'Ya has llegado al final. ¿Se te quedó la idea?'
                : returnToMap
                  ? coastStep === 8
                    ? 'Lee en grupos de dos o más. Pulsa ▶ y sigue la guía hasta el final.'
                    : 'Pulsa ▶ y sigue la guía hasta el final. Ajusta el ritmo con − y +. Luego busca la idea principal.'
                  : compact
                    ? 'Pulsa ▶ y ajusta el ritmo con − y +.'
                    : 'Pulsa ▶ para leer. Con − y + ajustas el ritmo. Después te haré una pregunta.'
            }
          />
          {personal && !done && reader.coachHints !== false && (
            <Text style={u.note}>
              {coastStep === 8 && load.span === 1
                ? 'Este reto requiere grupos de al menos dos palabras.'
                : load.why}
            </Text>
          )}
          {!done && <ExerciseDemo id="rhythm" small onVisibility={setDemo} />}
          <StoryReader
            key={index}
            text={r.text}
            size={reader.size}
            spaced={reader.spaced}
            initial="guide"
            paused={paused || demo}
            sessionGroup={group ? { span: group, setSpan: setGroup } : undefined}
            routeGuide={
              personal
                ? {
                    pace: routePace,
                    span: routeSpan,
                    minimumSpan,
                    setPace: setRoutePace,
                    setSpan: setRouteSpan,
                  }
                : undefined
            }
            onMode={setMode}
            onEnd={(completeGuide) => {
              finish(true);
              setGuidedFinish(completeGuide);
            }}
            onMove={() => {
              finish(false);
              setGuidedFinish(false);
            }}
          />
          <Button
            label={returnToMap ? 'Responder pregunta' : 'Ya lo leí'}
            disabled={!!returnToMap && (!done || (coastStep === 8 && !guidedFinish))}
            run={() => {
              check(true);
              onTop();
            }}
          />
          <Link
            label="Cambiar texto"
            icon="shuffle"
            run={() => reset((index + 1) % readings.length)}
          />
        </>
      ) : (
        <>
          <Text style={u.h2}>{r.question}</Text>
          {r.choices.map((choice, i) => (
            <Pressable
              key={choice}
              disabled={answer !== undefined}
              accessibilityRole="button"
              onPress={() => {
                choose(i);
                const now = Date.now();
                const previous = reader.attempts
                  ?.slice()
                  .reverse()
                  .find(
                    (a) =>
                      a.kind === 'rhythm' &&
                      a.index === index &&
                      a.at <= now &&
                      now - a.at <= 21 * 86400000,
                  );
                celebrate(
                  reader.coachHints !== false &&
                    previous?.kind === 'rhythm' &&
                    !previous.right &&
                    i === r.correct,
                );
                log({
                  kind: 'rhythm',
                  index,
                  right: i === r.correct,
                  span,
                  mode,
                  guidedFinish: mode === 'guide' && guidedFinish,
                  pace: personal ? routePace : (reader.pace ?? 180),
                });
              }}
              style={({ pressed }) => [
                u.card,
                {
                  padding: 15,
                  backgroundColor:
                    answer !== undefined && i === r.correct
                      ? '#E2EED9'
                      : i === answer
                        ? '#FCE6DB'
                        : pressed
                          ? '#EBEDE6'
                          : '#FFFEFA',
                },
              ]}
            >
              <Text style={u.body}>{choice}</Text>
            </Pressable>
          ))}
          {answer !== undefined && (
            <>
              <Coach
                name="swift"
                result={{
                  label: 'Comprensión',
                  value: recovered
                    ? 'Idea recuperada'
                    : right
                      ? 'Respuesta correcta'
                      : 'Revisa la pista',
                }}
                mood={right ? 'success' : 'retry'}
                message={
                  (recovered
                    ? 'Esta vez acertaste la pregunta que se te escapó en este texto. '
                    : right
                      ? 'Bien visto. '
                      : 'Fíjate en esta pista. ') + r.why
                }
                extra={
                  adaptive
                    ? reader.coachHints !== false && nextLoad
                      ? nextLoad.why
                      : 'Sigue la guía de principio a fin para ajustar el nivel.'
                    : returnToMap
                      ? right
                        ? '¿Qué detalle del texto te ayudó a responder? Intenta recordarlo antes de volver al mapa.'
                        : 'Vuelve a leer a un ritmo más cómodo y comprueba la pista en el texto.'
                      : right
                        ? span < 4
                          ? 'En Guía, prueba ' +
                            (span + 1) +
                            ' palabras por paso al mismo ritmo. ¿Puedes resumir la idea?'
                          : 'Ya tienes cuatro palabras por paso. Mantén el ritmo y comprueba el siguiente texto.'
                        : span > 1
                          ? 'Reduce el grupo a ' + (span - 1) + ' y busca qué cambió.'
                          : 'Baja el ritmo y busca qué cambió.'
                }
              />
              {returnToMap ? (
                right ? (
                  <Button label="Volver a la ruta" run={returnToMap} />
                ) : (
                  <>
                    <Button
                      label="Volver a leer"
                      run={() => {
                        setRoutePace(paceStep(routePace, -20));
                        reset(index);
                      }}
                    />
                    <Link
                      label="Probar con otro texto"
                      run={() => reset((index + 1) % readings.length)}
                    />
                  </>
                )
              ) : (
                <>
                  {!personal && ((right && span < 4) || (!right && span > 1)) && (
                    <Button
                      label={
                        right
                          ? 'Probar con ' + (span + 1) + ' palabras'
                          : 'Releer con un grupo menor'
                      }
                      run={() => {
                        const nextSpan = span + (right ? 1 : -1);
                        if (group) setGroup(nextSpan);
                        else save(owner, { span: nextSpan });
                        reset(right ? (index + 1) % readings.length : index);
                      }}
                    />
                  )}
                  <Link
                    label={right ? 'Siguiente texto' : 'Volver a leer'}
                    run={() => reset(right ? (index + 1) % readings.length : index)}
                  />
                  {!right && (
                    <Link
                      label="Siguiente texto"
                      run={() => reset((index + 1) % readings.length)}
                    />
                  )}
                </>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
