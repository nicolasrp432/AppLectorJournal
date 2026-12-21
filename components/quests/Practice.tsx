import { SerialSummary } from './SerialLink';
import React, { useState, useRef } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { coastState } from '../../lib/coast';
import { worldState } from '../../lib/worlds';
import { worldThemes } from './worldKit';
import { Ionicons } from '@expo/vector-icons';
import { editions } from '../../constants/editions';
import { EditionCard, Newsroom } from './Newsroom';
import { useEdition } from './useEdition';
import { QUESTS } from '../../constants/quests';
import { labs } from '../../lib/labs';
import { practiceTutor, routeTutor } from '../../lib/practiceTutor';
import { coastSteps } from './coastSteps';
import { AIChatbot } from '../ui/AIChatbot';
import { ExerciseDemo } from './ExerciseDemo';
import { ClassicWarmup } from './ClassicWarmup';
import { Lab } from './Lab';
import { Tutor } from './Tutor';
import { Attention } from './Attention';
import { Baseline } from './Baseline';
import { ladder } from '../../lib/training';
import { Schulte } from './Schulte';
import { isDetour } from '../../lib/harbor';
import { LearningLink } from './LearningLink';
import { ExerciseTile } from './ExerciseTile';
import { DailyPractice } from './DailyPractice';
import { TextGames } from './TextGames';
import { CoastGames } from './CoastGames';
import { academyLessons } from '../../constants/lessons';
import { VideoLesson } from './VideoLesson';
import { Rhythm } from './StoryReader';
import { Coach } from './Coach';
import { useAppearance } from './useAppearance';
import { Button, Link, font, ink, u, useReduced, type Icon, Reveal } from './ui';
import { useTrail } from '../../store/useTrail';
import { useReader, recordDiscovery } from '../../store/useReaderSettings';
import type { MascotKey } from '../ui/MascotChar';

const classics: Record<string, [string, Icon, MascotKey, string]> = {
  intruder: [
    'El intruso',
    'finger-print-outline',
    'memo',
    'Recuerda un texto y detecta el detalle inventado.',
  ],
  switch: [
    'Cambio de regla',
    'swap-horizontal-outline',
    'focus',
    'Sigue el símbolo, la palabra o la inicial según la consigna.',
  ],
  tray: ['La bandeja', 'boat-outline', 'memo', 'Recuerda qué objeto ha desaparecido.'],
  radar: [
    'Radar del puerto',
    'radio-outline',
    'focus',
    'Localiza las banderas que coinciden con la señal.',
  ],
  schulte: ['Tabla de Schulte', 'grid-outline', 'focus', 'Localiza números en orden.'],
  rhythm: [
    'Ritmo de lectura',
    'speedometer-outline',
    'swift',
    'Ajusta el ritmo y comprueba qué entendiste.',
  ],
  shapes: [
    'Buscar figuras',
    'shapes-outline',
    'focus',
    'Encuentra la única figura igual al modelo.',
  ],
  center: ['Punto central', 'locate-outline', 'calm', 'Observa el centro y recuerda una posición.'],
  baseline: [
    'Punto de partida',
    'timer-outline',
    'swift',
    'Mide tu ritmo y responde tres preguntas.',
  ],
  reading_test: [
    'Ritmo y detalle',
    'stopwatch-outline',
    'swift',
    'Lee una vez y recuerda un dato preciso.',
  ],
  reading: [
    'Lectura por bloques',
    'reorder-three-outline',
    'swift',
    'Une fragmentos para reconstruir una frase.',
  ],
  focus_circle: [
    'Pausa de enfoque',
    'scan-circle-outline',
    'calm',
    'Observa el centro y responde al cambio.',
  ],
  wordspan: [
    'Cadena de palabras',
    'link-outline',
    'memo',
    'Crea una escena para recordar el orden.',
  ],
  loci: ['Palacio de la memoria', 'business-outline', 'loci', 'Asocia cada objeto a un lugar.'],
  comprehension: [
    'Comprensión',
    'search-outline',
    'joy',
    'Encuentra dos pistas que apoyen la misma idea.',
  ],
  freereading: ['Lectura libre', 'mic-outline', 'memo', 'Lee y cuéntame la idea sin mirar.'],
  boss: [
    'Reto combinado',
    'layers-outline',
    'boss',
    'Recuerda la serie y después explica la decisión.',
  ],
};

const groups = [
  {
    tab: 'Atención',
    title: 'Atención',
    keys: ['schulte', 'shapes', 'switch', 'center', 'radar', 'focus_circle'],
  },
  {
    tab: 'Lectura',
    title: 'Ritmo y lectura',
    keys: ['rhythm', 'baseline', 'reading', 'reading_test'],
  },
  {
    tab: 'Memoria',
    title: 'Memoria y comprensión',
    keys: ['tray', 'intruder', 'wordspan', 'loci', 'comprehension', 'freereading', 'boss'],
  },
  { tab: 'Lógica', title: 'Retos de lógica', keys: QUESTS.map((q) => q.id) },
] as const;
const filters = ['Todos', ...groups.map((g) => g.tab), 'Prensa'] as const;
type Filter = (typeof filters)[number];

export function Shortcuts({ choose, all }: { choose: (id: string) => void; all: () => void }) {
  const { accent, tint } = useAppearance();
  const { width } = useWindowDimensions();
  return (
    <View style={{ gap: 3 }}>
      <View style={u.between}>
        <Text style={u.h2}>Ejercicios</Text>
        <Link label="Ver todos" icon="grid-outline" run={all} />
      </View>
      <View style={u.row}>
        {['schulte', 'rhythm'].map((id, i) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={classics[id][0]}
            onPress={() => choose(id)}
            style={({ pressed }) => [
              u.row,
              {
                flex: 1,
                paddingHorizontal: width < 385 ? 9 : 14,
                gap: 8,
                minHeight: 65,
                borderRadius: 17,
                backgroundColor: pressed ? tint : i ? '#F6E6D6' : '#E4EED6',
              },
            ]}
          >
            <Ionicons name={classics[id][1]} size={23} color={accent} />
            <Text
              style={{
                flex: 1,
                fontSize: 15,
                lineHeight: 19,
                fontFamily: font.bodyBold,
                color: ink,
              }}
            >
              {classics[id][0]}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function ExerciseStudio() {
  const owner = useTrail((s) => s.owner);
  return <Studio key={owner} />;
}
function Studio() {
  const [id, choose] = useState<string>();
  const { data, send, temporary } = useEdition();
  const { width, height } = useWindowDimensions();
  const wide = width >= 980;
  const compact = !wide && height < 720;
  const twoRows = width < 535;
  const { accent, paper, tint } = useAppearance();
  const reader = useReader();
  const path = ladder(reader.attempts ?? []);
  const world = reader.mapWorld ?? 1;
  const route =
    world === 1 ? coastState(reader.attempts ?? []) : worldState(world, reader.attempts ?? []);
  const [fromClass, setFromClass] = useState(false);
  const [filter, select] = useState<Filter>('Todos');
  const all = filter === 'Todos';
  const featured = academyLessons.find(
    (c) => c.skill === (all || filter === 'Lectura' ? 'Fluidez' : filter),
  );
  const reduced = useReduced();
  const edition = id === 'news' ? data?.current : undefined;
  const close = () => {
    if (edition?.stage === 2 && edition.results.length === 3) send({ type: 'next' });
    setFromClass(false);
    choose(undefined);
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{
          width: '100%',
          maxWidth: wide ? 1170 : 680,
          alignSelf: 'center',
          paddingHorizontal: wide ? 24 : 18,
          paddingTop: wide ? 22 : compact ? 6 : 14,
          paddingBottom: 36,
          gap: wide ? 20 : compact ? 8 : 13,
        }}
      >
        <View style={[u.between, { flexWrap: 'wrap', gap: 4 }]}>
          <Text
            style={[
              u.h1,
              wide ? { fontSize: 43, lineHeight: 52 } : width < 375 && { fontSize: 30 },
            ]}
            accessibilityRole="header"
          >
            Ejercicios
          </Text>
          <View style={[u.row, { gap: 14 }]}>
            {wide && (
              <Link
                icon="map-outline"
                label={
                  worldThemes[world].title +
                  (route.finished ? ' · Completado' : ' · Paso ' + (route.completed + 1) + ' de 12')
                }
                run={() => router.navigate('/(tabs)/ruta')}
              />
            )}
            <Link icon="chatbubbles-outline" label="Mis guías" run={() => router.push('/guias')} />
          </View>
        </View>
        {(all || featured) && (
          <View
            style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 18 : compact ? 8 : 12 }}
          >
            {all && (
              <View style={wide ? { flex: 1.55 } : undefined}>
                <DailyPractice />
              </View>
            )}
            <View style={[wide && { flex: 1 }, { gap: 10 }]}>
              {featured && (
                <VideoLesson
                  featured
                  lesson={featured.lesson}
                  run={() => {
                    setFromClass(featured.exercise === 'rhythm');
                    choose(featured.exercise);
                  }}
                />
              )}
              {all && wide && <LearningLink />}
            </View>
          </View>
        )}
        {all && <SerialSummary practice />}
        <View
          style={{
            flexDirection: 'row',
            alignSelf: wide ? 'flex-start' : 'stretch',
            gap: 6,
            flexWrap: 'wrap',
          }}
        >
          {filters.map((label) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === label }}
              onPress={() => select(label)}
              style={({ pressed }) => ({
                flexBasis: wide ? undefined : twoRows ? '30%' : 0,
                flexGrow: wide ? 0 : 1,
                minHeight: 44,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: wide ? 22 : 0,
                borderRadius: 22,
                backgroundColor: filter === label ? accent : pressed ? tint : '#FFFFFF',
                borderWidth: 1,
                borderColor: filter === label ? accent : '#153E3214',
              })}
            >
              <Text
                style={{
                  fontFamily: font.bodyBold,
                  color: filter === label ? 'white' : ink,
                  fontSize: wide ? 16 : 13,
                }}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
        <Reveal reduced={reduced} key={filter} style={{ gap: 22 }}>
          {groups.map(({ tab, title: name, keys }) =>
            !all && filter !== tab ? null : (
              <View key={name} style={{ gap: 10 }}>
                <View style={[u.between, { flexWrap: 'wrap', gap: 2 }]}>
                  <Text style={[u.h2, { fontSize: wide ? 24 : 21 }]}>{name}</Text>
                  {all && !wide && tab === 'Atención' && <LearningLink compact />}
                </View>
                <View style={{ flexDirection: wide ? 'row' : 'column', flexWrap: 'wrap', gap: 10 }}>
                  {keys.map((key, index) => {
                    const item = classics[key];
                    const label = item?.[0] ?? labs[key].title;
                    const skill =
                      isDetour(key) && reader.discoveries?.[key]
                        ? 'Mejor nivel superado · ' + reader.discoveries[key]
                        : key === 'schulte' && reader.schulte
                          ? 'Reto ' +
                            Math.min(15, path.stage + 1) +
                            ' · ' +
                            reader.schulte.rounds +
                            (reader.schulte.rounds === 1
                              ? ' tabla completada'
                              : ' tablas completadas')
                          : key === 'rhythm' && reader.pace
                            ? 'Último ritmo elegido · ' + reader.pace + ' ppm'
                            : (item?.[3] ?? QUESTS.find((q) => q.id === key)?.skill);
                    return (
                      <Pressable
                        key={key}
                        accessibilityRole="button"
                        accessibilityLabel={label}
                        onPress={() => choose(key)}
                        style={({ pressed }) => [
                          u.card,
                          u.row,
                          {
                            width: wide ? '49%' : '100%',
                            padding: 12,
                            paddingRight: 16,
                            gap: 14,
                            backgroundColor: pressed ? tint : '#FFF',
                          },
                        ]}
                      >
                        <ExerciseTile id={key} index={index} icon={item?.[1]} />
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text
                            style={[
                              u.body,
                              { fontFamily: font.bodyBold, fontSize: 16, lineHeight: 21 },
                            ]}
                          >
                            {label}
                          </Text>
                          <Text style={u.note}>{skill}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={17} color={accent} />
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ),
          )}
          {(all || filter === 'Prensa') && data && (
            <View style={{ gap: 10 }}>
              <Text style={u.h2}>Casos de prensa</Text>
              <EditionCard
                archive={data}
                open={() => {
                  send({ type: 'start' });
                  choose('news');
                }}
              />
            </View>
          )}
          {!wide && (
            <Link
              icon="map-outline"
              label={
                worldThemes[world].title +
                (route.finished ? ' · Completado' : ' · Paso ' + (route.completed + 1) + ' de 12')
              }
              run={() => router.navigate('/(tabs)/ruta')}
            />
          )}
          <Text style={u.note}>
            Completa un ejercicio para sumar un día de práctica. Si cumples el objetivo del paso
            actual, también avanzas en tu ruta.
          </Text>
        </Reveal>
      </ScrollView>
      {id && (id !== 'news' || edition) && (
        <Practice
          initial={id}
          lessonSpan={fromClass ? 2 : undefined}
          origin="Ejercicios"
          onClose={close}
          news={edition ? { edition, send, temporary, choose } : undefined}
        />
      )}
    </SafeAreaView>
  );
}

type News = {
  edition: NonNullable<NonNullable<ReturnType<typeof useEdition>['data']>['current']>;
  send: ReturnType<typeof useEdition>['send'];
  temporary: boolean;
  choose: (id: string) => void;
};
export function Practice({
  initial: id,
  adaptive = false,
  sessionDone,
  sessionRound,
  lessonSpan,
  coastStep,
  returnToMap,
  origin = coastStep ? 'Mi ruta' : 'Volver al valle',
  onClose,
  news,
}: {
  initial: string;
  adaptive?: boolean;
  sessionRound?: number;
  sessionDone?: { label: string; run: () => void };
  lessonSpan?: number;
  coastStep?: number;
  returnToMap?: () => void;
  origin?: string;
  onClose: () => void;
  news?: News;
}) {
  const [tutor, chat] = useState(false);
  const stamps = useReader().discoveries;
  const owner = useTrail((s) => s.owner);
  const scroll = useRef<ScrollView>(null);
  const reduced = useReduced();
  const { paper, guest } = useAppearance();
  const quest = QUESTS.find((item) => item.id === (news ? editions[news.edition.index].id : id));
  const completeStep = coastStep ? (returnToMap ?? onClose) : undefined;
  const goBack = () => (tutor ? chat(false) : onClose());
  const top = () => scroll.current?.scrollTo({ y: 0, animated: false });
  if (isDetour(id)) {
    const props = {
      initialLevel: Math.min(3, (stamps?.[id] ?? 0) + 1),
      onExit: onClose,
      onTutor: () => chat(true),
      onWin: (level: number) => {
        if (owner) recordDiscovery(owner, id, level);
      },
    };
    return (
      <Modal visible animationType={reduced ? 'none' : 'fade'} onRequestClose={goBack}>
        <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
          {tutor && (
            <AIChatbot
              mode="modal"
              guest={guest}
              onClose={goBack}
              mission={practiceTutor(id, classics[id][0], 'Práctica', classics[id][3])}
            />
          )}
          <View style={{ flex: 1, display: tutor ? 'none' : 'flex' }}>
            {id === 'switch' || id === 'intruder' ? (
              <TextGames key={owner} game={id} {...props} />
            ) : (
              <CoastGames key={owner} game={id} {...props} />
            )}
          </View>
        </SafeAreaView>
      </Modal>
    );
  }
  return (
    <Modal visible animationType={reduced ? 'none' : 'fade'} onRequestClose={goBack}>
      <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
        <KeyboardAvoidingView
          style={{ flex: 1, display: tutor ? 'none' : 'flex' }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View
            style={[
              u.between,
              {
                paddingHorizontal: 16,
                paddingVertical: 6,
                alignSelf: 'center',
                maxWidth: quest ? 1140 : 660,
                width: '100%',
              },
            ]}
          >
            <Link icon="arrow-back" label={origin} run={goBack} />
            <Link
              icon="chatbubble-ellipses-outline"
              label="Tutor"
              run={() => {
                news?.send({ type: 'assist' });
                chat(true);
              }}
            />
          </View>
          {!!sessionDone && (
            <View
              style={{
                paddingHorizontal: 16,
                paddingBottom: 8,
                width: '100%',
                maxWidth: 640,
                alignSelf: 'center',
              }}
            >
              <Button
                icon="checkmark-circle-outline"
                label={sessionDone.label}
                run={sessionDone.run}
              />
            </View>
          )}
          {news ? (
            <Newsroom
              key={news.edition.index + '-' + news.edition.stage}
              r={news.edition}
              send={news.send}
              temporary={news.temporary}
              close={goBack}
              practice={(key) => {
                onClose();
                news.choose(key);
              }}
              another={() => {
                news.send({ type: 'next' });
                news.send({ type: 'start' });
              }}
            />
          ) : quest ? (
            <Lab
              key={quest.id}
              id={quest.id}
              done={goBack}
              doneLabel={origin === 'Ejercicios' ? 'Ver ejercicios' : origin}
            />
          ) : (
            <ScrollView
              ref={scroll}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                width: '100%',
                maxWidth: 640,
                alignSelf: 'center',
                paddingHorizontal: 17,
                paddingBottom: 36,
                gap: 14,
              }}
            >
              {id === 'schulte' ? (
                <Schulte onTop={top} coastStep={coastStep} returnToMap={completeStep} />
              ) : id === 'center' || id === 'shapes' ? (
                <Attention
                  adaptive={adaptive}
                  mode={id}
                  paused={tutor}
                  onTop={top}
                  returnToMap={completeStep}
                />
              ) : id === 'baseline' ? (
                <Baseline paused={tutor} onTop={top} close={goBack} returnToMap={completeStep} />
              ) : id === 'rhythm' ? (
                <Rhythm
                  adaptive={adaptive}
                  lessonSpan={lessonSpan}
                  paused={tutor}
                  onTop={top}
                  coastStep={coastStep}
                  returnToMap={completeStep}
                />
              ) : (
                <>
                  <Text style={u.h1} accessibilityRole="header">
                    {classics[id][0]}
                  </Text>
                  <Coach name={classics[id][2]} message={classics[id][3]} />
                  <ClassicWarmup id={id} defaultOpen sessionRound={sessionRound} />
                  <ExerciseDemo id={id} />
                </>
              )}
            </ScrollView>
          )}
        </KeyboardAvoidingView>
        {tutor &&
          (quest ? (
            <Tutor quest={quest} step="lab" guest={guest} onClose={goBack} />
          ) : (
            <AIChatbot
              mission={
                coastStep
                  ? routeTutor(1, coastStep, coastSteps[coastStep - 1])
                  : practiceTutor(id, classics[id][0], 'Práctica', classics[id][3])
              }
              mode="modal"
              guest={guest}
              onClose={goBack}
            />
          ))}
      </SafeAreaView>
    </Modal>
  );
}
