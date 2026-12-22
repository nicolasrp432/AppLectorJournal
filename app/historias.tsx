import React, { useState, useRef } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon as Ionicons } from '../components/ui/Icon';
import { extended, included } from '../lib/learningPlan';
import { usePlan, PlanLink } from '../components/quests/LearningPlan';
import { serials } from '../constants/serials';
import { calendarDay } from '../lib/activity';
import {
  overview,
  progress,
  reviewBatch,
  reviewLabel,
  schedule,
  season,
  serialWorlds,
  skillLabels,
  stages,
  type Reading,
  type SerialWorld,
  type Stage,
  type Outcome,
  delayedRecall,
} from '../lib/serials';
import { useTrail } from '../store/useTrail';
import { useReader, useReaderSettings } from '../store/useReaderSettings';
import { saveOutcome } from '../store/serialProgress';
import { StoryAccess } from '../components/quests/StoryAccess';
import { MasteryLab } from '../components/quests/MasteryLab';
import { SerialResult } from '../components/quests/SerialResult';
import { worldThemes } from '../components/quests/worldKit';
import { useAppearance } from '../components/quests/useAppearance';
import {
  Button,
  Link,
  font,
  ink,
  Reveal,
  u,
  useReduced,
  useNow,
  type Icon,
} from '../components/quests/ui';

const themes = {
  ...worldThemes,
  5: {
    title: 'El valle de las pistas',
    color: '#83440B',
    art: require('../assets/quests/bakery.jpg'),
  },
};
const kinds = ['Ordena la secuencia', 'Relaciona las pistas', 'Elige las pruebas'];
type Launch =
  | { kind: 'reading'; session: Reading }
  | { kind: 'lab'; world: SerialWorld; stage: Stage };
type Screen = Launch | { kind: 'result'; result: Outcome; practice: boolean; retried: boolean };
export default function Stories() {
  const owner = useTrail((s) => s.owner);
  const ready = useTrail((s) => s.ready);
  const { mundo } = useLocalSearchParams<{ mundo?: string }>();
  const world = serialWorlds.find((w) => String(w) === mundo);
  return ready && owner ? (
    <Shelf key={owner} owner={owner} initial={world} />
  ) : (
    <ActivityIndicator color={ink} />
  );
}

function Shelf({ owner, initial }: { owner: string; initial?: SerialWorld }) {
  const { width } = useWindowDimensions();
  const desktop = width >= 950;
  const { accent, paper, tint } = useAppearance();
  const { journal, mapWorld } = useReader();
  const failed = useReaderSettings((s) => s.failed);
  const today = calendarDay(useNow());
  const reduced = useReduced();
  const all = overview(journal, today);
  const [startingWorld] = useState(() => (all.due ? all.queue[0].world : (mapWorld ?? 1)));
  const world = initial ?? startingWorld;
  const [browse, showShelf] = useState(false);
  const [screen, setScreen] = useState<Screen>();
  const saved = useRef(false);
  const scroll = useRef<ScrollView>(null);
  const current = season(journal, world);
  const { completed, nextLab, next, sealed } = progress(current);
  const access = usePlan();
  const full = extended(access);
  const canRead = (n: number) => included(access, world, n, !!current.stories[n]);
  const canPlay = (stage: Stage) =>
    included(access, world, stage * 2, stage <= current.seals || !!current.stories[stage * 2]);
  const limit = nextLab ? !canPlay(nextLab) : !!next && !canRead(next);
  const series = serials[world];
  const theme = themes[world];
  const due = schedule(journal, world);
  const batch = reviewBatch(due, today);
  const recall = delayedRecall(journal, world);
  const featured = due[0];
  const focus = featured && serials[featured.world].episodes[featured.number - 1];
  const pageTop = () => scroll.current?.scrollTo({ y: 0, animated: false });
  function go(w: SerialWorld) {
    router.setParams({ mundo: String(w) });
    showShelf(false);
    pageTop();
  }
  function close() {
    setScreen(undefined);
    pageTop();
  }
  function launch(item: Launch) {
    if (item.kind === 'reading' ? !canRead(item.session.number) : !canPlay(item.stage)) {
      close();
      return;
    }
    saved.current = false;
    setScreen(item);
  }
  function read(number: number, mode: Reading['mode'] = 'story', indices = [0, 1, 2, 3]) {
    launch({ kind: 'reading', session: { world, number, indices, mode, seed: Date.now() } });
  }
  function lab(stage: Stage) {
    launch({ kind: 'lab', world, stage });
  }
  function finish(result: Outcome) {
    if (saved.current) return;
    saved.current = true;
    const practice =
      result.kind === 'reading' ? result.session.mode === 'mastery' : result.stage <= current.seals;
    if (!practice) saveOutcome(owner, result);
    const retried = result.kind === 'lab' && !practice && current.retries > 0;
    setScreen({ kind: 'result', result, practice, retried });
  }
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/ruta'));
  const toggle = () => {
    showShelf(!browse);
    pageTop();
  };
  const hero = (
    <View style={{ gap: 14 }}>
      <View style={[s.hero, { backgroundColor: theme.color, minHeight: desktop ? 282 : 205 }]}>
        <Image
          accessible={false}
          source={theme.art}
          style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
          resizeMode="cover"
        />
        <LinearGradient
          colors={['#09281A00', '#071D1C77', '#071D1CEC']}
          locations={[0, 0.42, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={{ gap: 7, paddingTop: 52 }}>
          <Text style={[u.label, { color: '#FFF2C9' }]}>
            Mundo 0{world} · {theme.title}
          </Text>
          <Text
            accessibilityRole="header"
            style={[
              u.h1,
              {
                color: 'white',
                fontSize: desktop ? 38 : 29,
                lineHeight: desktop ? 43 : 34,
                letterSpacing: -0.9,
              },
            ]}
          >
            {series.name}
          </Text>
          <View style={[u.row, { gap: 7 }]}>
            {stages.map((i) => (
              <View
                key={i}
                style={{
                  flex: 1,
                  borderRadius: 4,
                  height: 5,
                  backgroundColor: '#FFFFFF55',
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    height: 5,
                    width: completed >= 2 * i ? '100%' : completed === 2 * i - 1 ? '50%' : '0%',
                    backgroundColor: '#F7CE71',
                  }}
                />
              </View>
            ))}
          </View>
          <Text style={{ color: 'white', fontFamily: font.body, fontSize: 13 }}>
            {completed}/8 episodios · {current.seals}/4 sellos
          </Text>
        </View>
      </View>
      {limit ? (
        <>
          <Text style={u.body}>
            Has completado el tramo incluido. Puedes volver a leer tus episodios o seguir en otro
            mundo.
          </Text>
          <Button label="Explorar otras series" icon="albums-outline" run={toggle} />
          <PlanLink
            label={
              next
                ? 'Continuar con «' + series.episodes[next - 1].title + '»'
                : 'Continuar la serie'
            }
          />
        </>
      ) : (
        <>
          <Text style={u.body}>
            {sealed
              ? 'Has conseguido los cuatro sellos. Puedes repetir cualquier episodio o continuar en otro mundo.'
              : nextLab
                ? 'Pon a prueba lo que aprendiste en un caso nuevo. Resuélvelo para ganar el sello de este tramo.'
                : completed
                  ? 'Episodio ' + next + ' · ' + series.episodes[next! - 1].title
                  : series.hook}
          </Text>
          <Button
            icon={sealed ? 'albums-outline' : nextLab ? 'ribbon-outline' : 'arrow-forward'}
            label={
              sealed
                ? 'Explorar otras series'
                : nextLab
                  ? (current.retries ? 'Reintentar reto' : 'Reto de dominio') +
                    ' · ' +
                    nextLab +
                    '/4'
                  : completed
                    ? 'Leer episodio ' + next
                    : 'Leer el primer episodio'
            }
            run={sealed ? toggle : nextLab ? () => lab(nextLab) : () => read(next!)}
          />
        </>
      )}
    </View>
  );
  const revisit = (
    <View style={{ gap: 10 }}>
      {featured && focus && (
        <View style={[s.review, { backgroundColor: tint }]}>
          <View style={u.row}>
            <Ionicons name="timer-outline" size={18} color={accent} />
            <Text style={[u.label, { color: accent }]}>
              {batch ? 'Repaso de hoy' : 'Próximo repaso · ' + reviewLabel(featured.day, today)}
            </Text>
          </View>
          <Text style={[u.body, s.bold]}>{focus.title}</Text>
          {batch ? (
            <>
              <Text style={u.note}>
                {batch.indices[0] === 3
                  ? 'Aplicación'
                  : skillLabels[focus.tasks[batch.indices[0]].skill]}{' '}
                ·{' '}
                {batch.reason === 'miss'
                  ? 'Prueba de nuevo la pregunta que se te escapó.'
                  : batch.reason === 'hint'
                    ? 'La última vez releíste el texto. Intenta recordarlo sin mirar.'
                    : 'Prueba qué recuerdas después de unos días.'}
              </Text>
              <Button
                secondary
                icon="refresh"
                label={
                  'Repasar · ' +
                  batch.indices.length +
                  (batch.indices.length === 1 ? ' pregunta' : ' preguntas')
                }
                run={() => read(batch.number, 'review', batch.indices)}
              />
            </>
          ) : (
            <Text style={u.note}>
              Vuelve en esa fecha para responder sin mirar el texto. Mientras tanto puedes seguir la
              serie.
            </Text>
          )}
        </View>
      )}
    </View>
  );
  const visibleStages = stages.filter((stage) => canRead(stage * 2 - 1) || canPlay(stage));
  const path = (
    <View style={{ gap: 12 }}>
      <Text style={u.h2}>{visibleStages.length === 4 ? 'Los cuatro tramos' : 'Tu recorrido'}</Text>
      <Text style={u.note}>
        {full
          ? 'Cada dos episodios encontrarás un reto de dominio. Superarlo abre el siguiente tramo.'
          : world === 1
            ? 'Serie completa incluida. Gana un sello cada dos episodios.'
            : 'El primer tramo incluye dos episodios y un reto. Conservas los que ya completaste.'}
      </Text>
      {visibleStages.map((stage) => {
        const unlocked = stage <= current.seals + 1;
        return (
          <View key={stage} style={s.segment}>
            {[stage * 2 - 1, stage * 2].map((n) => {
              const item = series.episodes[n - 1];
              const done = !!current.stories[n];
              if (!canRead(n)) return null;
              const available = done || next === n;
              return (
                <Stop
                  key={n}
                  title={item.title}
                  eyebrow={'Episodio ' + n + (done ? ' · Volver a leer' : '')}
                  color={theme.color}
                  enabled={available}
                  icon={done ? 'checkmark' : available ? 'play' : 'lock-closed-outline'}
                  run={() => read(n, done ? 'mastery' : 'story')}
                />
              );
            })}
            {canPlay(stage) && (
              <Stop
                color="#8C510D"
                eyebrow={'Dominio ' + stage + (stage <= current.seals ? ' · Sello ganado' : '')}
                title={kinds[Math.floor((world - 1) / 2)]}
                enabled={unlocked && completed >= stage * 2}
                icon={stage <= current.seals ? 'ribbon' : 'ribbon-outline'}
                run={() => lab(stage)}
              />
            )}
          </View>
        );
      })}
      {!limit && visibleStages.length < 4 && access === 'free' && (
        <Text style={u.note}>
          Premium incluye los tres tramos siguientes. Puedes completar gratis los cuatro del mundo
          1.
        </Text>
      )}
      {!full && world !== 1 && (
        <Link icon="book-outline" label="Ir a la serie completa del mundo 1" run={() => go(1)} />
      )}
    </View>
  );
  const stats = (
    <View style={{ gap: 8 }}>
      <Text style={u.h2}>Tu ritmo semanal</Text>
      <Text style={u.body}>
        {all.week >= 3
          ? all.week + ' episodios esta semana · Meta cumplida'
          : all.week + ' de 3 episodios esta semana'}
      </Text>
      <Text style={u.note}>
        {full
          ? 'A tres episodios por semana, las seis series duran unas 16 semanas. Puedes ir a tu ritmo.'
          : 'Tienes 18 episodios y 9 retos incluidos. Completa la primera serie y prueba un tramo en cada uno de los otros cinco mundos.'}
      </Text>
      <Text style={[u.note, { fontFamily: font.bodyBold }]}>
        {all.completed}/48 episodios · {all.seals}/24 sellos
      </Text>
      <Text style={u.note}>
        Para retomar tus historias en otro dispositivo, activa los mundos en Progreso.
      </Text>
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <View
        style={{ flex: 1 }}
        aria-hidden={!!screen}
        importantForAccessibility={screen ? 'no-hide-descendants' : 'auto'}
      >
        <View style={[s.limit, u.between, { paddingHorizontal: desktop ? 26 : 14 }]}>
          <Link
            label={browse ? 'Volver' : 'Mi ruta'}
            icon="arrow-back"
            run={browse ? toggle : back}
          />
          {!browse && <Link label="Las seis series" icon="albums-outline" run={toggle} />}
        </View>
        <ScrollView
          ref={scroll}
          contentContainerStyle={[
            s.limit,
            {
              paddingHorizontal: desktop ? 32 : 18,
              paddingTop: 6,
              paddingBottom: 40,
              maxWidth: desktop ? 1130 : 630,
            },
          ]}
        >
          {failed && (
            <Text accessibilityRole="alert" style={u.note}>
              No se pudo guardar el progreso en este dispositivo.
            </Text>
          )}
          {browse ? (
            <Reveal reduced={reduced} style={{ gap: 18 }}>
              <Text style={u.h1} accessibilityRole="header">
                Historias
              </Text>
              <View
                style={{ flexDirection: desktop ? 'row' : 'column', flexWrap: 'wrap', gap: 12 }}
              >
                {serialWorlds.map((w) => {
                  const seriesState = season(journal, w);
                  const reading = progress(seriesState);
                  const review = reviewBatch(schedule(journal, w), today);
                  return (
                    <Pressable
                      key={w}
                      accessibilityRole="button"
                      onPress={() => go(w)}
                      style={({ pressed }) => [
                        s.series,
                        { width: desktop ? '49%' : '100%', opacity: pressed ? 0.72 : 1 },
                      ]}
                    >
                      <Image
                        source={themes[w].art}
                        style={{ width: 82, height: '100%', minHeight: 108 }}
                      />
                      <View style={{ flex: 1, gap: 5, paddingVertical: 13 }}>
                        <Text style={[u.label, { color: themes[w].color }]}>
                          0{w} · {themes[w].title}
                        </Text>
                        <Text style={s.bold}>{serials[w].name}</Text>
                        {!full && (
                          <Text style={[u.note, { color: accent }]}>
                            {w === 1 ? 'Serie completa incluida' : 'Primer tramo incluido'}
                          </Text>
                        )}
                        <Text style={u.note}>
                          {reading.completed}/8 episodios ·{' '}
                          {review ? 'Repasar hoy' : seriesState.seals + '/4 sellos'}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" color={ink} size={19} />
                    </Pressable>
                  );
                })}
              </View>
              {stats}
            </Reveal>
          ) : (
            <Reveal
              key={world}
              reduced={reduced}
              style={{ flexDirection: desktop ? 'row' : 'column', gap: desktop ? 40 : 18 }}
            >
              <View style={{ flex: desktop ? 1 : undefined, gap: 16 }}>
                {hero}
                {featured && revisit}
                {recall.checked > 0 && (
                  <View style={{ gap: 6 }}>
                    <Text style={[u.label, { color: theme.color }]}>Recuerdo en esta serie</Text>
                    <Text style={u.body}>
                      {recall.solo} de {recall.checked} sin releer
                    </Text>
                    <Text style={u.note}>
                      Contamos el último repaso de cada pregunta sobre la historia. Los casos con el
                      texto visible quedan fuera.
                    </Text>
                  </View>
                )}
                {desktop && stats}
              </View>
              <View style={{ flex: desktop ? 1 : undefined, gap: 24 }}>
                {path}
                {!desktop && stats}
              </View>
            </Reveal>
          )}
        </ScrollView>
      </View>
      {screen && (
        <Modal visible onRequestClose={close} animationType={reduced ? 'none' : 'fade'}>
          <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
            {screen.kind === 'reading' ? (
              <StoryAccess
                owner={owner}
                {...screen.session}
                episode={serials[screen.session.world].episodes[screen.session.number - 1]}
                onClose={close}
                onFinish={(answers) => finish({ ...screen, answers })}
              />
            ) : screen.kind === 'lab' ? (
              <MasteryLab
                world={screen.world}
                stage={screen.stage}
                onClose={close}
                onFinish={(passed) => finish({ ...screen, passed })}
              />
            ) : (
              <SerialResult limited={limit} {...screen} onClose={close} onLaunch={launch} />
            )}
          </SafeAreaView>
        </Modal>
      )}
    </SafeAreaView>
  );
}

function Stop({
  color,
  icon,
  eyebrow,
  title,
  enabled,
  run,
}: {
  color: string;
  icon: Icon;
  eyebrow: string;
  title: string;
  enabled: boolean;
  run: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={!enabled}
      accessibilityState={{ disabled: !enabled }}
      onPress={run}
      style={({ pressed }) => [
        u.row,
        {
          gap: 13,
          padding: 13,
          minHeight: 74,
          backgroundColor: pressed ? '#EFEDE5' : 'transparent',
        },
      ]}
    >
      <View
        style={{
          padding: 9,
          backgroundColor: enabled ? color + '18' : '#E9EAE5',
          borderRadius: 22,
        }}
      >
        <Ionicons name={icon} color={enabled ? color : '#626D69'} size={19} />
      </View>
      <View style={{ gap: 3, flex: 1 }}>
        <Text style={[u.label, { color: enabled ? color : '#57655F', fontSize: 10 }]}>
          {eyebrow}
        </Text>
        <Text style={[s.bold, { color: enabled ? ink : '#5A6963' }]}>{title}</Text>
      </View>
      {enabled && <Ionicons name="chevron-forward" size={17} color={color} />}
    </Pressable>
  );
}
const s = StyleSheet.create({
  limit: { width: '100%', maxWidth: 1130, alignSelf: 'center' },
  hero: { overflow: 'hidden', borderRadius: 22, padding: 19, justifyContent: 'flex-end' },
  review: { padding: 17, borderRadius: 18, gap: 8 },
  bold: { fontSize: 16, lineHeight: 22, fontFamily: font.bodyBold, color: ink },
  segment: {
    borderRadius: 19,
    backgroundColor: '#FFFEFA',
    borderWidth: 1,
    borderColor: '#DBDDD4',
    overflow: 'hidden',
  },
  series: {
    backgroundColor: '#FFFEFA',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    borderWidth: 1,
    borderColor: '#D8DDD5',
    borderRadius: 17,
    overflow: 'hidden',
    paddingRight: 12,
  },
});
