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
import { Icon as Ionicons } from '../ui/Icon';
import { editions } from '../../constants/editions';
import { EditionCard, Newsroom } from './Newsroom';
import { useEdition } from './useEdition';
import { QUESTS } from '../../constants/quests';
import { labs } from '../../lib/labs';
import { practiceTutor, routeTutor } from '../../lib/practiceTutor';
import { coastSteps } from './coastSteps';
import { AIChatbot } from '../ui/AIChatbot';
import { ClassicWarmup } from './ClassicWarmup';
import { Lab } from './Lab';
import { Tutor } from './Tutor';
import { Attention } from './Attention';
import { Baseline } from './Baseline';
import { ladder } from '../../lib/training';
import { Schulte } from './Schulte';
import { maxLevel, levelNames } from '../../lib/levels';
import { isDetour } from '../../lib/harbor';
import { LearningLink } from './LearningLink';
import { ExerciseTile } from './ExerciseTile';
import { DailyPractice } from './DailyPractice';
import { useRoutineMember } from '../../store/useRoutineInvite';
import { TextGames } from './TextGames';
import { CoastGames } from './CoastGames';
import { NextClass } from './NextClass';
import { Rhythm } from './StoryReader';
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
  // The trial replaces the older daily session instead of competing with it.
  const routine = useRoutineMember();
  const [id, choose] = useState<string>();
  const { data, send, temporary } = useEdition();
  const { width, height } = useWindowDimensions();
  const wide = width >= 980;
  const compact = !wide && height < 720;
  const { accent, paper, tint } = useAppearance();
  const reader = useReader();
  const path = ladder(reader.attempts ?? []);
  const world = reader.mapWorld ?? 1;
  const route =
    world === 1 ? coastState(reader.attempts ?? []) : worldState(world, reader.attempts ?? []);
  const [filter, select] = useState<Filter>('Todos');
  const all = filter === 'Todos';
  const skill =
    filter === 'Lectura'
      ? 'Fluidez'
      : filter === 'Atención' || filter === 'Memoria'
        ? filter
        : undefined;
  const pad = wide ? 24 : 18,
    gap = wide ? 16 : 12;
  const room = Math.min(width, wide ? 1170 : 680) - pad * 2;
  const columns = room >= 1000 ? 4 : room >= 620 ? 3 : room >= 300 ? 2 : 1;
  const tile = Math.floor((room - gap * (columns - 1)) / columns);
  // Only games with real steps show bars. The rest keep a plain description.
  const reached = (key: string) => {
    if (isDetour(key)) {
      const value = reader.discoveries?.[key] ?? 0;
      return { value, total: maxLevel, label: value ? levelNames[value - 1] : 'Sin empezar' };
    }
    if (key === 'schulte')
      return {
        value: path.stage,
        total: 15,
        label: path.stage >= 15 ? 'Retos completados' : 'Reto ' + (path.stage + 1) + ' de 15',
      };
    if (key === 'shapes' || key === 'center') {
      const value = (reader.levels?.[key] ?? 0) + 1;
      return { value, total: 3, label: 'Nivel ' + value + ' de 3' };
    }
  };
  const reduced = useReduced();
  const edition = id === 'news' ? data?.current : undefined;
  const close = () => {
    if (edition?.stage === 2 && edition.results.length === 3) send({ type: 'next' });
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
            Practicar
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
        {(all || skill) && (
          <View
            style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 18 : compact ? 8 : 12 }}
          >
            {all && (
              <View style={wide ? { flex: 1.55 } : undefined}>
                {!routine && <DailyPractice />}
              </View>
            )}
            <View style={[wide && all && { flex: 1 }, wide && !all && { width: 430 }, { gap: 10 }]}>
              <NextClass skill={skill} />
              {all && wide && <LearningLink />}
            </View>
          </View>
        )}
        {all && <SerialSummary practice />}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -pad, flexGrow: 0 }}
          contentContainerStyle={{ paddingHorizontal: pad, gap: 7 }}
        >
          {filters.map((label) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === label }}
              onPress={() => select(label)}
              style={({ pressed }) => ({
                minHeight: 44,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: wide ? 22 : 17,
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
                  fontSize: wide ? 16 : 14,
                }}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        <Reveal reduced={reduced} key={filter} style={{ gap: wide ? 38 : 28 }}>
          {groups.map(({ tab, title: name, keys }) =>
            !all && filter !== tab ? null : (
              <View key={name} style={{ gap: 10 }}>
                <View style={[u.between, { flexWrap: 'wrap', gap: 2 }]}>
                  <Text style={[u.h2, { fontSize: wide ? 25 : 22 }]}>{name}</Text>
                  {all && !wide && tab === 'Atención' && <LearningLink compact />}
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
                  {keys.map((key, index) => {
                    const item = classics[key];
                    return (
                      <ExerciseTile
                        key={key}
                        id={key}
                        index={index}
                        icon={item?.[1]}
                        title={item?.[0] ?? labs[key].title}
                        note={
                          key === 'rhythm' && reader.pace
                            ? 'Último ritmo elegido · ' + reader.pace + ' ppm'
                            : (item?.[3] ?? QUESTS.find((q) => q.id === key)?.skill)
                        }
                        level={reached(key)}
                        width={tile}
                        run={() => choose(key)}
                      />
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
          origin="Practicar"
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
      initialLevel: Math.min(maxLevel, (stamps?.[id] ?? 0) + 1),
      best: stamps?.[id] ?? 0,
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
              doneLabel={origin === 'Practicar' ? 'Ver ejercicios' : origin}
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
                  <ClassicWarmup
                    id={id}
                    defaultOpen
                    guide={classics[id][2]}
                    prompt={classics[id][3]}
                    sessionRound={sessionRound}
                  />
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
