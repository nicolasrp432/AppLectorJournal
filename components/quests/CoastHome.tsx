import { progress, season } from '../../lib/serials';
import { SerialLink, openSeries } from './SerialLink';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { coastState, coastXP } from '../../lib/coast';
import { useTrail } from '../../store/useTrail';
import { addAttempts, useReader, useReaderSettings } from '../../store/useReaderSettings';
import { dueAt } from '../../lib/trail';
import { useAdventure, useAppearance } from './useAppearance';
import { Guide, Wordmark } from './Guide';
import { Week } from './Week';
import { Intro } from './Intro';
import { AdventureBar, useAdventureWeek } from './AdventureBar';
import { CoastChallenge } from './CoastChallenge';
import { CoastReward } from './CoastReward';
import { lessonAt } from '../../constants/lessons';
import { VideoLesson } from './VideoLesson';
import { Practice } from './Practice';
import { HarborMap } from './HarborMap';
import { chapters, isDetour, type Detour } from '../../lib/harbor';
import { worldState, worldExercise } from '../../lib/worlds';
import { type MapWorld, worldThemes } from './worldKit';
import { WorldStage, routes } from './WorldStage';
import { coastSteps } from './coastSteps';
import { Meter, Button, Link, font, ink, serif, u, useNow, useReduced, Reveal } from './ui';
import * as haptics from '../../lib/haptics';

type Panel = Detour | 'detail' | 'worlds' | 'tour' | 'valley' | 'exercise' | 'reward';
const destinations = [1, 2, 3, 4, 5, 6] as const;
const pad = (n: number) => String(n).padStart(2, '0');
const hair = '#DEDCCF';
function Sheet({ children, close }: { children: React.ReactNode; close: () => void }) {
  const { paper } = useAppearance();
  const reduced = useReduced();
  const t = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  const wide = useWindowDimensions().width >= 980;
  useEffect(() => {
    if (reduced) {
      t.setValue(1);
      return;
    }
    const animation = Animated.timing(t, {
      toValue: 1,
      duration: 265,
      easing: Easing.bezier(0.16, 0.84, 0.24, 1),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [reduced, t]);
  return (
    <Modal visible transparent onRequestClose={close}>
      <SafeAreaView
        style={{ flex: 1, justifyContent: wide ? 'center' : 'flex-end', alignItems: 'center' }}
        edges={['top', 'left', 'right']}
      >
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: '#0C281E77', opacity: t }]}
        >
          <Pressable
            accessibilityLabel="Cerrar panel"
            accessibilityRole="button"
            onPress={close}
            style={{ flex: 1 }}
          />
        </Animated.View>
        <Animated.View
          style={{
            width: '100%',
            maxWidth: 540,
            maxHeight: '95%',
            backgroundColor: paper,
            borderRadius: wide ? 28 : 0,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            opacity: t,
            transform: [
              {
                translateY: t.interpolate({
                  inputRange: [0, 1],
                  outputRange: [wide ? 22 : 140, 0],
                }),
              },
            ],
          }}
        >
          <SafeAreaView edges={['bottom']} style={{ flexShrink: 1 }}>
            <View style={[u.between, { paddingHorizontal: 14, paddingTop: 4 }]}>
              <View style={{ width: 44 }} />
              <View style={{ width: 54, height: 4, borderRadius: 4, backgroundColor: '#A7AC9C' }} />
              <Pressable
                onPress={close}
                accessibilityLabel="Cerrar"
                accessibilityRole="button"
                style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <Ionicons name="close" size={23} color={ink} />
              </Pressable>
            </View>
            <ScrollView
              contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 24, gap: 12 }}
            >
              {children}
            </ScrollView>
          </SafeAreaView>
        </Animated.View>
      </SafeAreaView>
    </Modal>
  );
}

function Preview({ step, wide }: { step: number; wide: boolean }) {
  const { accent } = useAppearance();
  const item = coastSteps[step - 1];
  const glyphs =
    step === 3 ? (['triangle-outline', 'ellipse-outline', 'square-outline'] as const) : null;
  if (step === 4 || step === 8)
    return (
      <Text
        style={{ textAlign: 'center', fontFamily: serif, fontSize: wide ? 26 : 22, color: ink }}
      >
        Al{' '}
        <Text style={{ backgroundColor: '#F7DD8D' }}>{step === 4 ? 'caer' : 'caer la tarde'}</Text>
        {step === 4 ? ' la tarde' : ''} en el faro…
      </Text>
    );
  return (
    <View style={[u.row, { justifyContent: 'center', gap: 28 }]}>
      {glyphs ? (
        glyphs.map((g) => <Ionicons key={g} name={g} color={accent} size={48} />)
      ) : step === 2 || step === 7 ? (
        (step === 2 ? [1, 2, 3] : [9, 8, 7]).map((n) => (
          <Text
            key={n}
            style={[
              u.h2,
              {
                textAlign: 'center',
                width: 48,
                lineHeight: 48,
                backgroundColor: '#E8EAD9',
                borderRadius: 13,
                overflow: 'hidden',
              },
            ]}
          >
            {n}
          </Text>
        ))
      ) : (
        <>
          <Ionicons name={item.icon} size={32} color={accent} />
          <Text style={[u.body, { color: accent, fontFamily: font.body }]}>
            {step === 1
              ? '1 texto · 3 preguntas'
              : step === 6
                ? '5 rondas'
                : step === 5
                  ? 'Insignia del faro'
                  : step === 12
                    ? '3 de 3 aciertos'
                    : '2 de 3 aciertos'}
          </Text>
        </>
      )}
    </View>
  );
}

function Details({
  world,
  n,
  completed,
  waiting,
  due,
  run,
  reset,
  wide,
  compact,
}: {
  world: MapWorld;
  n: number;
  completed: number;
  waiting: boolean;
  due: number | null;
  run: () => void;
  reset: () => void;
  wide: boolean;
  compact: boolean;
}) {
  const { accent } = useAppearance();
  const reduced = useReduced();
  const item = routes[world][n - 1];
  const theme = worldThemes[world];
  const done = n <= completed,
    locked = n > completed + 1;
  const wait = waiting && n === 11;
  const lesson = !locked && lessonAt(world, n);
  const date = due
    ? new Date(due).toLocaleString('es-ES', {
        weekday: 'long',
        hour: '2-digit',
        minute: '2-digit',
        day: 'numeric',
        month: 'short',
      })
    : '';
  return (
    <Reveal key={n} reduced={reduced} style={{ gap: compact ? 13 : 19 }}>
      <View style={[u.row, { gap: 12 }]}>
        <Guide
          name={item.guide}
          mood={done ? 'success' : 'read'}
          interactive
          size={wide && !compact ? 76 : 60}
        />
        <View style={{ flexShrink: 1, gap: 5 }}>
          <Text style={[u.label, { color: accent, fontSize: 12, letterSpacing: 1.55 }]}>
            {done
              ? 'Completado'
              : locked
                ? 'Por desbloquear'
                : wait
                  ? 'Repaso programado'
                  : 'Tu siguiente paso'}
          </Text>
          <Text style={u.note}>
            {pad(n)} · {item.skill}
            {item.minutes ? ' · ' + item.minutes + ' min' : ''}
          </Text>
        </View>
      </View>
      <Text
        accessibilityRole="header"
        style={[
          u.h1,
          {
            fontSize: wide && !compact ? 44 : 34,
            lineHeight: wide && !compact ? 50 : 39,
            fontWeight: '700',
          },
        ]}
      >
        {item.title}
      </Text>
      <Text
        style={[
          u.body,
          { fontSize: wide && !compact ? 18 : 16, lineHeight: wide && !compact ? 27 : 24 },
        ]}
      >
        {wait
          ? 'Vuelve el ' +
            date +
            '. Dejamos pasar 24 horas desde La caja del faro para que puedas comprobar qué recuerdas.'
          : done && n === 5
            ? 'Ya tienes «' + theme.badge + '» en tu perfil.'
            : item.goal}
      </Text>
      {!wait &&
        (lesson ? (
          <VideoLesson lesson={lesson} run={run} />
        ) : world === 1 ? (
          <Preview step={n} wide={wide} />
        ) : (
          <View style={[u.row, { justifyContent: 'center', paddingVertical: 6 }]}>
            <Ionicons name={n === 5 ? theme.icon : item.icon} color={theme.color} size={24} />
            <Text
              style={[u.body, { fontFamily: font.bodyBold, color: theme.color, flexShrink: 1 }]}
            >
              {n === 5 ? theme.badge : theme.story}
            </Text>
          </View>
        ))}
      <View style={[u.row, { gap: 14 }]}>
        <View style={{ height: 1, backgroundColor: hair, flex: 1 }} />
        <View style={[u.row, { gap: 6 }]}>
          <Ionicons name="star" size={21} color="#CE8909" />
          <Text style={[u.body, { fontFamily: font.bodyBold }]}>
            {done ? '' : '+ '}
            {coastXP(n)} XP{done ? ' ganados' : ''}
          </Text>
        </View>
        <View style={{ height: 1, backgroundColor: hair, flex: 1 }} />
      </View>
      {locked && <Text style={u.note}>Completa el paso {n - 1} para abrir este reto.</Text>}
      <Button
        label={
          locked
            ? 'Ir a mi paso'
            : wait
              ? 'Practicar mientras tanto'
              : n === 5
                ? done
                  ? 'Ver insignia'
                  : 'Abrir cofre'
                : done
                  ? 'Practicar de nuevo'
                  : n === 1
                    ? 'Empezar'
                    : wide
                      ? 'Continuar'
                      : 'Empezar'
        }
        run={locked ? reset : run}
        icon={locked ? 'locate-outline' : wait ? 'grid-outline' : 'arrow-forward'}
      />
      {done && completed < 12 && (
        <Link label="Volver a mi paso" icon="locate-outline" run={reset} />
      )}
    </Reveal>
  );
}

export function CoastHome({ valley }: { valley: (close: () => void) => React.ReactNode }) {
  const { coast: first, worlds, valley: valleyStats } = useAdventure();
  const { mapWorld, journal } = useReader();
  const world = mapWorld ?? 1;
  const theme = worldThemes[world];
  const route = world === 1 ? first : worlds[world];
  const steps = routes[world];
  const { accent, paper, guest } = useAppearance();
  const report = useAdventureWeek();
  const { width, height } = useWindowDimensions();
  const landscape = height < 510 && width >= 560;
  const wide = width >= 980 || landscape,
    compact = height < 790;
  const trail = useTrail((s) => s.trail);
  const owner = useTrail((s) => s.owner);

  const failed = useReaderSettings((s) => s.failed);
  const now = Math.max(useNow(), Date.now());
  const reduced = useReduced();

  const [panel, set] = useState<Panel>();
  const [selected, select] = useState<number>();
  const [center, recenter] = useState(0);
  const [playing, play] = useState(1);
  const [reward, award] = useState(1);
  const [error, warn] = useState(false);
  const before = useRef(0);
  const [replay, setReplay] = useState(false);
  const active = Math.min(12, route.completed + 1);
  const current = selected ?? active;
  const waiting = active === 11 && !!route.due && route.due > now;
  const pending = Object.values(trail.records).some((r) => r && dueAt(r) <= now);
  const reminder = trail.draft
    ? 'Continuar misión del valle'
    : pending
      ? 'Repaso pendiente en el valle'
      : '';
  const close = () => {
    set(undefined);
    select(undefined);
  };
  const reset = () => {
    close();
    recenter((v) => v + 1);
  };
  const exercises = () => {
    close();
    router.navigate('/(tabs)/ejercicios');
  };
  const shop = () => router.navigate('/(tabs)/tienda');
  function switchWorld(id: MapWorld | 5) {
    if (id === 5) {
      set('valley');
      return;
    }
    if (!owner || owner !== useTrail.getState().owner) return;
    useReaderSettings.getState().save(owner, { mapWorld: id });
    warn(false);
    reset();
  }
  function choose(n: number) {
    select(n);
    if (!wide) set('detail');
  }
  function finish(step: number, checkpoint = false) {
    if (!owner || owner !== useTrail.getState().owner) return;
    const history = () => useReaderSettings.getState().readers[owner]?.attempts ?? [];
    const read = () => (world === 1 ? coastState(history()) : worldState(world, history()));
    if (checkpoint && before.current < step && read().completed === step - 1) {
      // Adjacent steps, particularly a chest after a challenge, can happen in rapid succession.
      const exercise = world === 1 ? 'coast' + step : worldExercise(world, step);
      addAttempts(owner, [{ kind: 'practice', exercise, level: 0, at: Date.now() }]);
    }
    const after = read();
    select(undefined);
    if (before.current < step && after.completed >= step) {
      void haptics.success();
      setReplay(false);
      award(step);
      set('reward');
    } else {
      if (checkpoint && before.current < step) warn(true);
      set(undefined);
    }
  }
  function start(n: number) {
    if (n > active) {
      reset();
      return;
    }
    if (n === 11 && waiting) {
      exercises();
      return;
    }
    if (n === 5 && route.chest) {
      setReplay(true);
      award(n);
      set('reward');
      return;
    }
    before.current = route.completed;
    warn(false);
    select(undefined);
    if (n === 5) {
      finish(n, true);
      return;
    }
    play(n);
    set('exercise');
  }
  const step = steps[playing - 1];
  const details = (
    <Details
      world={world}
      key={world}
      n={current}
      wide={wide}
      compact={compact}
      completed={route.completed}
      waiting={waiting}
      due={route.due}
      run={() => start(current)}
      reset={reset}
    />
  );
  const access = (
    <Link
      label={reminder || 'El valle de las pistas'}
      icon={reminder ? 'time-outline' : 'map-outline'}
      run={() => set('valley')}
    />
  );
  const stacked = !wide || (landscape && width < 880);
  const titleSize = Math.min(
    landscape ? 26 : wide ? 46 : compact ? 32 : 37,
    Math.floor(
      ((landscape ? width / 2 : wide ? width * 0.57 : width) - (stacked ? 40 : 178)) /
        (world === 3 ? 9.5 : 8.3),
    ),
  );
  const finished = route.finished;
  const continueSeries = finished && !progress(season(journal, world)).sealed;
  if (panel === 'valley') return <>{valley(close)}</>;
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: paper }}
      edges={['left', 'right', ...(wide ? [] : ['top' as const])]}
    >
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: 1280,
          alignSelf: 'center',
          flexDirection: wide ? 'row' : 'column',
        }}
      >
        <View
          style={{
            flex: landscape ? 1 : wide ? 1.4 : 1,
            width: wide ? undefined : '100%',
            maxWidth: wide ? undefined : 690,
            alignSelf: 'center',
            height: '100%',
          }}
        >
          {!wide && (
            <View
              style={[
                u.between,
                {
                  paddingHorizontal: width < 360 ? 10 : 17,
                  minHeight: 52,
                  borderBottomWidth: 1,
                  borderColor: hair,
                },
              ]}
            >
              <Wordmark />
              <AdventureBar shop={shop} />
            </View>
          )}
          <View
            style={{
              paddingHorizontal: landscape ? 14 : wide ? 34 : 20,
              paddingTop: landscape ? 3 : wide ? 20 : compact ? 8 : 14,
              paddingBottom: 8,
              gap: compact ? 3 : 6,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={theme.title + '. Ver mundos y opciones'}
              onPress={() => set('worlds')}
              style={({ pressed }) => [u.between, { opacity: pressed ? 0.66 : 1 }]}
            >
              <View style={{ flex: 1, gap: stacked ? 6 : 3 }}>
                <Text
                  style={[
                    u.label,
                    {
                      color: world === 1 ? accent : theme.color,
                      letterSpacing: 2.4,
                      fontSize: wide ? 14 : 12,
                    },
                  ]}
                >
                  Mundo {pad(world)}
                  {!landscape && width >= 360
                    ? ' · ' + chapters[world][Math.floor((active - 1) / 4)]
                    : ''}
                </Text>
                <Text
                  accessibilityRole="header"
                  style={[
                    u.h1,
                    {
                      fontSize: titleSize,
                      lineHeight: titleSize + 6,
                      letterSpacing: -titleSize * 0.045,
                    },
                  ]}
                >
                  {theme.title}
                </Text>
              </View>
              <View
                style={[
                  u.row,
                  { gap: 2, minHeight: 44 },
                  stacked && { position: 'absolute', right: 0, top: -13 },
                ]}
              >
                <Ionicons name="map-outline" size={16} color={accent} />
                <Text style={[u.note, { color: accent, fontFamily: font.bodyBold, fontSize: 13 }]}>
                  Mundos
                </Text>
                <Ionicons name="chevron-forward" size={18} color={accent} />
              </View>
            </Pressable>
            <View style={[u.row, { gap: width < 400 || landscape ? 5 : 12 }]}>
              <Text style={[u.body, { fontFamily: font.body, fontSize: wide && !landscape ? 18 : 15, flexShrink:0 }]}>
                {route.completed}{width < 400 || landscape ? '/12' : ' de 12'}
              </Text>
              <Meter value={route.completed / 12} />
              <Link label="Hoy" icon="timer-outline" run={()=>router.push('/entrenamiento')} />
              <SerialLink world={world} />
            </View>
            {(failed || error) && (
              <Text style={u.note} accessibilityRole="alert">
                {failed
                  ? 'No se pudo guardar en el dispositivo.'
                  : 'No se registró este paso. Vuelve a intentarlo.'}
              </Text>
            )}
          </View>
          <HarborMap
            key={world}
            world={world}
            steps={steps}
            completed={route.completed}
            selected={current}
            waiting={waiting}
            center={center}
            paused={!!panel}
            onChoose={choose}
            onExtra={(game) => {
              select(undefined);
              set(game);
            }}
          />
          {!wide && (
            <View style={{ paddingHorizontal: 16, paddingTop: 5, paddingBottom: 6, gap: 2 }}>
              {!!reminder && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => set('valley')}
                  style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center' }}
                >
                  <Text style={{ color: accent, fontFamily: font.bodyBold }}>{reminder} →</Text>
                </Pressable>
              )}
              <Button
                label={
                  finished
                    ? continueSeries
                      ? 'Continuar con las historias'
                      : 'Mundo completado · Ver mundos'
                    : waiting
                      ? 'Ver mi repaso'
                      : active === 5
                        ? 'Abrir cofre'
                        : (active === 1 ? 'Empezar' : 'Continuar') +
                          ' · ' +
                          steps[active - 1].minutes +
                          ' min'
                }
                run={() =>
                  finished
                    ? continueSeries
                      ? openSeries(world)
                      : set('worlds')
                    : waiting || lessonAt(world, active)
                      ? choose(active)
                      : start(active)
                }
              />
            </View>
          )}
        </View>
        {wide && (
          <ScrollView
            style={{ flex: 1, borderLeftWidth: 1, borderColor: hair }}
            contentContainerStyle={{
              paddingHorizontal: landscape ? 15 : width >= 1150 ? 42 : 26,
              paddingTop: compact ? 16 : 30,
              paddingBottom: 26,
              gap: compact ? 18 : 27,
            }}
          >
            {landscape && width < 980 && <AdventureBar shop={shop} />}
            {continueSeries && (
              <Button label="Continuar con las historias" run={() => openSeries(world)} />
            )}
            {details}
            <View style={{ borderTopWidth: 1, borderColor: hair, paddingTop: 18, gap: 12 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ver mi progreso semanal"
                onPress={() => router.navigate('/(tabs)/progreso')}
              >
                <Week report={report} />
              </Pressable>
              <View style={[u.between, { flexWrap: 'wrap', gap: 3 }]}>
                <Link label="Ver ejercicios" icon="grid-outline" run={exercises} />
                {access}
              </View>
            </View>
          </ScrollView>
        )}
      </View>
      {panel && isDetour(panel) && <Practice initial={panel} onClose={close} />}
      {panel === 'detail' && <Sheet close={close}>{details}</Sheet>}
      {panel === 'worlds' && (
        <Sheet close={close}>
          <Text style={[u.h1, { fontWeight: '700' }]}>Tus mundos</Text>
          <Text style={u.note}>
            Elige dónde entrenar. Cada mundo guarda tu avance por separado.
          </Text>
          <View style={{ gap: 7 }}>
            {destinations.map((id) => {
              const place =
                id === 5
                  ? {
                      title: 'El valle de las pistas',
                      focus: 'Comprensión aplicada',
                      art: require('../../assets/quests/bakery.jpg'),
                      color: ink,
                    }
                  : worldThemes[id];
              const selectedWorld = id === world;
              const count =
                id === 1
                  ? first.completed
                  : id === 5
                    ? valleyStats.completed
                    : worlds[id].completed;
              const total = id === 5 ? 7 : 12;
              const status =
                id === 5 && reminder ? reminder : place.focus + ' · ' + count + '/' + total;
              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: selectedWorld }}
                  onPress={() => switchWorld(id)}
                  style={({ pressed }) => [
                    u.row,
                    {
                      borderWidth: 1,
                      borderRadius: 17,
                      overflow: 'hidden',
                      borderColor: selectedWorld ? place.color : hair,
                      backgroundColor: selectedWorld ? place.color + '0D' : '#FFFDF8',
                      paddingRight: 9,
                      opacity: pressed ? 0.65 : 1,
                    },
                  ]}
                >
                  <Image
                    source={place.art}
                    accessible={false}
                    style={{ width: width < 360 ? 54 : 72, height: 68 }}
                  />
                  <View style={{ flex: 1, gap: 3, paddingVertical: 6 }}>
                    <Text
                      style={[
                        u.body,
                        { fontFamily: font.bodyBold, color: place.color, lineHeight: 20 },
                      ]}
                    >
                      {pad(id)} · {place.title}
                    </Text>
                    <Text style={[u.note, { lineHeight: 17, fontSize: 13 }]}>{status}</Text>
                  </View>
                  <Ionicons
                    name={
                      count === total
                        ? 'checkmark-circle'
                        : selectedWorld
                          ? 'location'
                          : 'chevron-forward'
                    }
                    size={18}
                    color={place.color}
                  />
                </Pressable>
              );
            })}
          </View>
          <View style={[u.row, { flexWrap: 'wrap', gap: 5 }]}>
            <Link
              label="Tienda"
              icon="bag-outline"
              run={() => {
                close();
                shop();
              }}
            />
            <Link label="Ver tour" icon="help-circle-outline" run={() => set('tour')} />
            {guest ? (
              <Link
                label="Entrar"
                icon="log-in-outline"
                run={() => {
                  close();
                  router.push('/(auth)/login');
                }}
              />
            ) : (
              <Link
                label="Ruta clásica"
                icon="map-outline"
                run={() => {
                  close();
                  router.navigate('/(tabs)/clasica');
                }}
              />
            )}
            <Link
              label="Mis tarjetas"
              icon="albums-outline"
              run={() => {
                close();
                router.push('/flashcards');
              }}
            />
          </View>
        </Sheet>
      )}
      {panel === 'tour' && (
        <Modal visible animationType={reduced ? 'none' : 'fade'} onRequestClose={close}>
          <Intro welcome={false} done={close} />
        </Modal>
      )}
      {panel === 'exercise' &&
        (world !== 1 ? (
          <WorldStage
            key={world + '-' + playing}
            step={playing}
            world={world}
            onClose={close}
            onSuccess={() => finish(playing, true)}
          />
        ) : step.exercise ? (
          <Practice
            initial={step.exercise}
            coastStep={playing}
            onClose={() => finish(playing)}
            returnToMap={() => finish(playing)}
          />
        ) : (
          <Modal visible animationType={reduced ? 'none' : 'fade'} onRequestClose={close}>
            <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
              <CoastChallenge
                step={playing}
                onClose={close}
                onSuccess={() => finish(playing, true)}
              />
            </SafeAreaView>
          </Modal>
        ))}
      {panel === 'reward' && (
        <CoastReward
          world={world}
          onWorlds={() => set('worlds')}
          replay={replay}
          step={reward}
          title={steps[reward - 1].title}
          nextTitle={steps[reward]?.title ?? ''}
          waiting={waiting}
          onClose={reset}
          onNext={() => start(active)}
        />
      )}
    </SafeAreaView>
  );
}
