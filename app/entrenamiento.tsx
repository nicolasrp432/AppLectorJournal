import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { refreshTraining } from '../store/useTrainingSync';
import { useTrail } from '../store/useTrail';
import { useReader, useReaderSettings } from '../store/useReaderSettings';
import { saveOutcome } from '../store/serialProgress';
import {
  dailyCoach,
  bonusXP,
  extraPractice,
  practiceWeek,
  durations,
  goals,
  stepTitle,
  type CoachStep,
  type CoachSettings,
} from '../lib/dailyCoach';
import { activities } from '../lib/dailyPractice';
import { asLocalDate, calendarDay } from '../lib/activity';
import { diagnostics } from '../lib/training';
import { serials } from '../constants/serials';
import { extended } from '../lib/learningPlan';
import { usePlan, PlanLink } from '../components/quests/LearningPlan';
import { AfterPractice } from '../components/quests/AfterPractice';
import { Guide } from '../components/quests/Guide';
import { Segment, voices } from '../components/quests/Coach';
import { Practice } from '../components/quests/Practice';
import { Recall } from '../components/quests/Recall';
import { StoryAccess } from '../components/quests/StoryAccess';
import { useAppearance, useAdventure } from '../components/quests/useAppearance';
import {
  Button,
  Link,
  font,
  ink,
  Meter,
  Reveal,
  u,
  useNow,
  useReduced,
} from '../components/quests/ui';

const cast = {
  center: 'focus',
  shapes: 'focus',
  schulte: 'focus',
  loci: 'loci',
  freereading: 'calm',
  wordspan: 'memo',
  baseline: 'swift',
  rhythm: 'swift',
  check: 'memo',
  review: 'memo',
} as const;
type Probe = NonNullable<ReturnType<typeof dailyCoach>['probe']>;
type Open = { step: CoachStep; probe?: Probe; at: number };
export default function Training() {
  const owner = useTrail((s) => (s.ready ? s.owner : null));
  return owner ? <Session key={owner} owner={owner} /> : <ActivityIndicator />;
}

function Session({ owner }: { owner: string }) {
  const reader = useReader();
  const access = usePlan();
  const personal = extended(access);
  const participated = useRef<number | undefined>(undefined);
  React.useEffect(() => {
    if (reader.trainingSync) refreshTraining();
  }, [reader.trainingSync]);
  const now = Math.max(useNow(), Date.now());
  const { earned: points } = useAdventure();
  const [bonusDay, chooseBonus] = useState<number>();
  const base = dailyCoach(reader, now, personal);
  const extra = !personal ? extraPractice(reader, now, points, base) : undefined;
  const bonus = !!extra && bonusDay === base.day;
  const { goal, minutes, steps, plan, started, count, total, next, day, probe, remaining } = bonus
    ? extra
    : base;
  const week = practiceWeek(reader.attempts ?? [], now);
  const { paper, accent, tint } = useAppearance();
  const failed = useReaderSettings((s) => s.failed);
  const [open, launch] = useState<Open>();
  const reduced = useReduced();
  const { width } = useWindowDimensions();
  const wide = width >= 860;
  const scroll = useRef<ScrollView>(null);
  const [editing, edit] = useState(false);
  const save = (value: CoachSettings) => {
    if (useTrail.getState().owner !== owner || day !== calendarDay(Date.now())) return false;
    if (personal) useReaderSettings.getState().save(owner, { coach: value });
    return true;
  };
  const run = (step: CoachStep) => {
    if (step.done || step.unavailable || !save({ minutes, goal, plan })) return;
    participated.current = day;
    launch({ step, probe, at: Date.now() });
  };
  const close = () => {
    launch(undefined);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const current = open?.step;
  const justDone = current && steps.some((t) => t.id === current.id && t.done);
  const name = next ? cast[next.id] : 'joy';
  const hint =
    next &&
    (reader.coachHints === false && next.id !== 'check' && next.id !== 'review'
      ? activities[next.id][1]
      : next.hint);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/ruta'));
  const profile = (
    <View style={{ gap: 14, flex: wide ? 1 : undefined }}>
      {personal ? (
        <>
          <Segment
            values={durations.map((m) => m + ' min')}
            selected={durations.indexOf(minutes)}
            onChange={(i) =>
              save({ goal, minutes: durations[i], plan: started ? plan : undefined })
            }
          />
          <View style={[u.between, { flexWrap: 'wrap' }]}>
            <Text style={u.body}>Objetivo</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: editing }}
              onPress={() => edit(!editing)}
              style={[u.row, { minHeight: 44, paddingHorizontal: 10 }]}
            >
              <Text style={[u.body, { color: accent, fontFamily: font.bodyBold }]}>{goal}</Text>
              <Ionicons name={editing ? 'chevron-up' : 'chevron-down'} size={17} color={accent} />
            </Pressable>
          </View>
          {editing && (
            <Reveal reduced={reduced} style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {goals.map((g) => (
                  <Pressable
                    key={g}
                    accessibilityRole="button"
                    accessibilityState={{ selected: goal === g }}
                    onPress={() => {
                      if (g !== goal) save({ minutes, goal: g });
                      edit(false);
                    }}
                    style={{
                      backgroundColor: g === goal ? accent : tint,
                      borderRadius: 14,
                      minHeight: 44,
                      width: '48%',
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <Text
                      style={[
                        u.body,
                        { fontFamily: font.bodyBold, color: g === goal ? 'white' : accent },
                      ]}
                    >
                      {g}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Text style={u.note}>
                Cambiar el objetivo reorganiza el plan. Tu actividad de hoy se conserva y los
                repasos pendientes tienen prioridad.
              </Text>
            </Reveal>
          )}
        </>
      ) : (
        <View style={{ gap: 6 }}>
          <Text style={[u.label, { color: accent }]}>
            {bonus ? 'Ronda extra · 5 min' : 'Reto diario · 5 min'}
          </Text>
          <Text style={u.body}>
            {bonus
              ? 'Has completado el reto diario. Ahora tienes dos ejercicios más.'
              : 'Dos ejercicios distintos cada día. También cuentan si los haces en modo libre.'}
          </Text>
        </View>
      )}
      <Reveal
        key={next?.id ?? 'end'}
        reduced={reduced}
        style={{ backgroundColor: ink, borderRadius: 24, padding: wide ? 24 : 18, gap: 15 }}
      >
        <View style={u.row}>
          <View style={{ gap: 6, flex: 1 }}>
            <Text style={[u.label, { color: '#BDE7D3' }]}>
              {next ? voices[name][0] + ' · ' + voices[name][1] : 'Tu día de práctica'}
            </Text>
            <Text style={[u.h2, { color: '#FFFCEF' }]} accessibilityLiveRegion="polite">
              {next ? stepTitle(next) : bonus ? 'Ronda extra completada' : 'Sesión terminada'}
            </Text>
          </View>
          <Guide
            name={name}
            mood={next ? 'think' : 'success'}
            size={wide ? 82 : 62}
            interactive
            still={!!open || reduced}
          />
        </View>
        <Text style={[u.body, { color: '#F4F7EE' }]}>
          {hint ??
            'Has completado ' +
              count +
              (personal
                ? ' actividades. Mañana tendrás una sesión nueva según tus resultados.'
                : ' actividades. Mañana te espera otra combinación.')}
        </Text>
        {next ? (
          <Button
            secondary
            label={count ? 'Continuar sesión' : 'Empezar sesión'}
            run={() => run(next)}
          />
        ) : (
          <Button secondary label="Ver mi aprendizaje" run={() => router.push('/aprendizaje')} />
        )}
      </Reveal>
      {!bonus &&
        (access === 'free' || access === 'legacy') &&
        participated.current === day &&
        !failed &&
        !open &&
        !next &&
        started &&
        count > 0 &&
        count === total && <AfterPractice key={day} owner={owner} />}
      {access === 'free' && !bonus && (
        <View style={{ backgroundColor: '#F7EAD4', padding: 16, borderRadius: 18, gap: 8 }}>
          <View style={u.row}>
            <Ionicons name="sparkles" size={18} color="#783813" />
            <Text style={[u.label, { color: '#783813', flex: 1 }]}>Ronda extra · +5 min</Text>
          </View>
          <Text style={u.body}>
            {points < bonusXP
              ? 'Alcanza 10 XP en tu ruta y completa el reto del día para abrir dos ejercicios más. Conservas tus XP.'
              : extra && !extra.next
                ? 'Has completado la ronda extra de hoy. Mañana tendrás otra.'
                : extra
                  ? 'Tus XP han desbloqueado la ronda de hoy. Se renueva cada día sin gastar puntos.'
                  : 'Ya tienes los 10 XP. Termina el reto de hoy para abrir dos ejercicios más.'}
          </Text>
          {points < bonusXP ? (
            <Link
              icon="map-outline"
              label="Ganar XP en mi ruta"
              run={() => router.navigate('/(tabs)/ruta')}
            />
          ) : (
            extra?.next && (
              <Button
                label={extra.count ? 'Continuar ronda extra' : 'Empezar ronda extra'}
                run={() => {
                  const step = extra.next;
                  if (!step || calendarDay(Date.now()) !== day) return;
                  chooseBonus(day);
                  run(step);
                }}
              />
            )
          )}
        </View>
      )}
      {!personal && (
        <Link
          icon="grid-outline"
          label="Practicar sin límite"
          run={() => router.navigate('/(tabs)/ejercicios')}
        />
      )}
      {failed && (
        <Text accessibilityRole="alert" style={u.body}>
          No se pudo guardar la sesión en este dispositivo.
        </Text>
      )}
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <ScrollView
        ref={scroll}
        contentContainerStyle={{
          width: '100%',
          maxWidth: wide ? 1070 : 570,
          alignSelf: 'center',
          padding: wide ? 32 : 17,
          gap: 16,
          paddingBottom: 40,
        }}
      >
        <View style={u.between}>
          <Link label="Volver" icon="arrow-back" run={back} />
          <Link
            label="Mi aprendizaje"
            icon="pulse-outline"
            run={() => router.push('/aprendizaje')}
          />
        </View>
        <Text
          accessibilityRole="header"
          style={[u.h1, wide ? { fontSize: 44, lineHeight: 52 } : { fontSize: 32 }]}
        >
          Sesión de hoy
        </Text>
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 30 : 18 }}>
          {profile}
          <View style={{ gap: 14, flex: wide ? 1.08 : undefined }}>
            <View style={[u.card, { gap: 10 }]}>
              <View style={u.between}>
                <Text style={[u.body, { fontFamily: font.bodyBold }]}>
                  {count} de {total} pasos
                </Text>
                <Text style={[u.note, { color: accent }]}>
                  {remaining ? 'Quedan ≈ ' + remaining + ' min' : 'Por hoy, listo'}
                </Text>
              </View>
              <Meter value={total ? count / total : 0} />
              {steps.map((step, i) => {
                const active = step === next;
                const blocked = step.done || step.unavailable;
                const detail =
                  step.id === 'review'
                    ? serials[step.world].episodes[step.number - 1].title
                    : step.id === 'check' && probe?.at === step.read
                      ? diagnostics[probe.index].title
                      : voices[cast[step.id]][1];
                return (
                  <Pressable
                    key={step.id}
                    disabled={blocked}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: blocked }}
                    onPress={() => run(step)}
                    style={({ pressed }) => [
                      u.row,
                      {
                        padding: 10,
                        borderRadius: 14,
                        minHeight: 64,
                        gap: 10,
                        backgroundColor: pressed || active ? tint : 'transparent',
                      },
                    ]}
                  >
                    <View
                      style={{
                        height: 31,
                        width: 31,
                        borderRadius: 16,
                        backgroundColor: active ? accent : tint,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    >
                      {blocked ? (
                        <Ionicons
                          name={step.done ? 'checkmark' : 'remove'}
                          color={accent}
                          size={19}
                        />
                      ) : (
                        <Text
                          style={[
                            u.body,
                            { fontFamily: font.bodyBold, color: active ? 'white' : accent },
                          ]}
                        >
                          {i + 1}
                        </Text>
                      )}
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[u.body, { fontFamily: font.bodyBold, lineHeight: 21 }]}>
                        {stepTitle(step)}
                      </Text>
                      <Text style={u.note}>
                        {step.done
                          ? step.summary
                          : step.unavailable
                            ? 'Ya no está disponible'
                            : detail + ' · ' + step.minutes + ' min'}
                      </Text>
                    </View>
                    {!blocked && (
                      <Ionicons
                        name={active ? 'play' : 'chevron-forward'}
                        size={17}
                        color={accent}
                      />
                    )}
                  </Pressable>
                );
              })}
            </View>
            {probe && !steps.some((s) => s.id === 'check' && s.read === probe.at) && (
              <Link
                label="Tienes otra prueba de recuerdo"
                icon="time-outline"
                run={() => router.push('/aprendizaje')}
              />
            )}
            <Text style={u.note}>
              Los tiempos son aproximados. Puedes retomar la sesión hoy. Cada ejercicio terminado
              cuenta una vez.
            </Text>
            {access !== 'legacy' && (
              <View style={{ gap: 10 }}>
                <View style={[u.between, { flexWrap: 'wrap' }]}>
                  <Text style={[u.label, { color: accent }]}>Últimos 7 días</Text>
                  <Text
                    style={[u.note, { fontFamily: font.bodyBold, color: accent }]}
                    accessibilityLiveRegion="polite"
                  >
                    {week.count >= 3
                      ? 'Meta lograda · ' + week.count + ' días'
                      : week.count + ' de 3 días'}
                  </Text>
                </View>
                <View style={u.between}>
                  {week.days.map((d) => {
                    const date = asLocalDate(d.day);
                    return (
                      <View
                        key={d.day}
                        accessible
                        accessibilityLabel={
                          date.toLocaleDateString('es-ES', {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'long',
                          }) + (d.done ? ', con práctica' : ', sin práctica')
                        }
                        style={{ gap: 5, alignItems: 'center', flex: 1 }}
                      >
                        <Text style={u.note}>
                          {d.day === day
                            ? 'Hoy'
                            : ['D', 'L', 'M', 'X', 'J', 'V', 'S'][date.getDay()]}
                        </Text>
                        <View
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 14,
                            justifyContent: 'center',
                            alignItems: 'center',
                            backgroundColor: d.done ? accent : tint,
                            borderWidth: d.day === day ? 1 : 0,
                            borderColor: accent,
                          }}
                        >
                          {d.done ? (
                            <Ionicons name="checkmark" size={18} color="white" />
                          ) : (
                            <Text style={[u.note, { color: accent }]}>{date.getDate()}</Text>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
                <Text style={u.note}>
                  {week.count >= 3
                    ? 'Has alcanzado tu meta de práctica. Puedes descansar o explorar una historia.'
                    : 'Completa un ejercicio en tres días distintos. No hace falta que sean seguidos.'}
                </Text>
              </View>
            )}
            {!personal && next && (
              <PlanLink label="Elegir objetivo, duración y repasos personalizados" />
            )}
          </View>
        </View>
      </ScrollView>
      {open &&
        current &&
        (current.id === 'check' || current.id === 'review' ? (
          <Modal visible animationType={reduced ? 'none' : 'fade'} onRequestClose={close}>
            {current.id === 'check' && open.probe ? (
              <Recall training probe={open.probe} owner={owner} close={close} />
            ) : current.id === 'review' ? (
              <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
                <StoryAccess
                  owner={owner}
                  mode="review"
                  world={current.world}
                  number={current.number}
                  indices={current.indices}
                  seed={open.at}
                  episode={serials[current.world].episodes[current.number - 1]}
                  onClose={close}
                  onFinish={(answers) => {
                    saveOutcome(owner, {
                      kind: 'reading',
                      session: {
                        mode: 'review',
                        world: current.world,
                        number: current.number,
                        indices: current.indices,
                        seed: open.at,
                      },
                      answers,
                    });
                    close();
                  }}
                />
              </SafeAreaView>
            ) : null}
          </Modal>
        ) : (
          <Practice
            key={current.id}
            initial={current.id}
            adaptive={personal}
            origin="Mi sesión"
            sessionRound={
              reader.attempts?.filter(
                (a) => a.kind === 'practice' && a.exercise === current.id && a.at < open.at,
              ).length ?? 0
            }
            sessionDone={
              justDone
                ? next
                  ? { label: 'Seguir con ' + stepTitle(next), run: () => run(next) }
                  : { label: 'Ver sesión terminada', run: close }
                : undefined
            }
            onClose={close}
          />
        ))}
    </SafeAreaView>
  );
}
