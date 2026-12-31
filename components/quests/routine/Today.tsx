import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { probes, scenes } from '../../../constants/routineStory';
import { noteForReminder, pushSupport } from '../../../lib/push';
import { wordCount } from '../../../lib/assessment';
import { anchorHour, routineState, wordsIn } from '../../../lib/routine';
import { warmups } from '../../../lib/routineWarmups';
import { useReader, useReaderSettings } from '../../../store/useReaderSettings';
import { useTrail } from '../../../store/useTrail';
import { Icon } from '../../ui/Icon';
import { useAppearance } from '../useAppearance';
import { Button, font, Link, serif, sub, u, useNow, useReduced } from '../ui';
import { AdoptProgress, Anchor, SaveProgress } from './Onboarding';
import { clock, Reminder, useReminder } from './Reminder';
import { Results } from './Results';
import { Session } from './Session';
import { QuickRead } from '../QuickRead';
import { StoryArt } from './StoryArt';

const dayNames: Record<string, string> = {
  L: 'Lun',
  M: 'Mar',
  X: 'Mié',
  J: 'Jue',
  V: 'Vie',
  S: 'Sáb',
  D: 'Dom',
};
const openMap = () => router.setParams({ vista: 'mapa' });

export function Today({ owner, begin = false }: { owner: string; begin?: boolean }) {
  const reader = useReader();
  const routine = reader.routine;
  const guestLog = useReaderSettings((s) => s.readers.guest?.routine?.log);
  const played = useTrail((s) => Object.keys(s.trail.records).length > 0);
  const now = Math.max(useNow(), Date.now());
  const plan = routineState(routine, now);
  const { mode, done, week, sessions, recap } = plan;
  const [open, launch] = useState<'main' | 'extra' | undefined>(
    begin && !sessions ? 'main' : undefined,
  );
  const [results, showResults] = useState(false);
  const { paper, accent } = useAppearance();
  const reduced = useReduced();
  const test = mode === 'test';
  const book = mode === 'book';
  const fresh = !sessions;
  const remind = !done && mode === 'read' && recap.length > 0;
  const adopt = owner !== 'guest' && fresh && !!guestLog?.length;
  const veteran = fresh && (played || !!reader.attempts?.length);
  const words = test ? wordCount(probes[plan.tests.length].text) : wordsIn(plan.next, plan.count);
  const minutes = book ? plan.minutes + 2 : Math.max(fresh ? 2 : 3, Math.ceil(words / 180 + 1.5));
  const asked = test ? 5 : Math.min(3, plan.count);
  const steps = [
    ...(fresh ? [] : [['Calentar', warmups[plan.agenda[0].id].name]]),
    book
      ? ['Leer tu libro', plan.minutes + ' min']
      : [
          test ? 'Prueba de lectura' : 'Leer',
          words + ' palabras' + (!test && plan.guided ? ` · guía a ${plan.pace}` : ''),
        ],
    book
      ? ['Contarlo', 'en voz alta']
      : ['Recordar', asked + (asked === 1 ? ' pregunta' : ' preguntas')],
  ];
  const teaser = scenes[plan.next]?.ask;
  const [reminder, changeReminder] = useReminder(owner);
  useEffect(() => {
    noteForReminder(teaser ?? 'Hoy toca un rato con tu libro.');
  }, [teaser, reminder]);
  // One question at a time: first when to read, then whether to be told.
  const support = pushSupport();
  const offer =
    owner !== 'guest' &&
    !fresh &&
    !!routine?.anchor &&
    !reader.reminderSkipped &&
    (support === 'install' || (support === 'ready' && reminder === null));
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{
          width: '100%',
          maxWidth: 620,
          alignSelf: 'center',
          padding: 20,
          gap: 18,
          paddingBottom: 36,
        }}
      >
        {owner !== 'guest' && <QuickRead owner={owner} />}
        <View style={u.between}>
          <Text style={u.note}>
            {fresh
              ? 'Una historia por entregas'
              : done
                ? `${sessions} ${sessions === 1 ? 'sesión' : 'sesiones'} · Nivel ${plan.level}`
                : `Sesión ${plan.number} · Nivel ${plan.level}`}
          </Text>
          <Link icon="map-outline" label="Mapa" run={openMap} />
        </View>
        {adopt && <AdoptProgress owner={owner} sessions={guestLog.length} />}
        <Text accessibilityRole="header" style={[u.h1, { fontSize: 32, lineHeight: 38 }]}>
          {done
            ? 'Hecho por hoy'
            : test
              ? 'Hoy toca prueba'
              : book
                ? 'Hoy, tu propio libro'
                : plan.story.title}
        </Text>
        <View style={[u.card, { padding: 0, gap: 0, overflow: 'hidden' }]}>
          {/* A story that has not started yet shows its own cover. */}
          <StoryArt read={plan.next === plan.story.from ? plan.next + 0.5 : plan.next} />
          <View style={{ padding: 18, gap: 14 }}>
            {remind && (
              <View style={{ gap: 6 }}>
                <Text style={[u.body, { fontFamily: font.bodyBold }]}>Sigues donde lo dejaste</Text>
                {recap.map(({ quiz }) => (
                  <Text key={quiz[0]} style={[u.body, { color: sub }]}>
                    {quiz[0]} {quiz[1]}.
                  </Text>
                ))}
              </View>
            )}
            <View style={{ gap: 4 }}>
              <Text style={u.note}>
                {!teaser
                  ? 'Has terminado las historias'
                  : done
                    ? 'Mañana lo sabrás'
                    : test
                      ? 'Después de la prueba, sigue la historia'
                      : 'Hoy lo sabrás'}
              </Text>
              <Text style={{ fontFamily: serif, fontSize: 20, lineHeight: 28, color: '#122F29' }}>
                {teaser ?? 'Ahora la rutina sigue con el libro que tú elijas.'}
              </Text>
            </View>
            {!done && (
              <>
                {/* Whoever comes back needs the thread of the story and the button. */}
                {!remind && (
                  <View>
                    {steps.map(([name, detail]) => (
                      <View
                        key={name}
                        style={[
                          u.between,
                          { paddingVertical: 10, borderTopWidth: 1, borderColor: '#E8E6DB' },
                        ]}
                      >
                        <Text style={u.body}>{name}</Text>
                        <Text style={u.note}>{detail}</Text>
                      </View>
                    ))}
                  </View>
                )}
                <Button label={`Empezar · ${minutes} min`} run={() => launch('main')} />
              </>
            )}
            {plan.extra && (
              <Button label="Leer una escena más" secondary run={() => launch('extra')} />
            )}
          </View>
        </View>
        {veteran && (
          <Text style={[u.body, { color: sub }]}>
            Inicio ahora empieza por una lectura corta. Tu ruta, tus XP y tus ejercicios siguen en
            el mapa y en Practicar.
          </Text>
        )}
        {!fresh && !routine?.anchor && <Anchor owner={owner} />}
        {offer && (
          <Reminder
            start={anchorHour(routine?.anchor)}
            hour={null}
            change={changeReminder}
            skip={() => useReaderSettings.getState().save(owner, { reminderSkipped: true })}
          />
        )}
        {!fresh && owner === 'guest' && <SaveProgress />}
        {!fresh && (
          <>
            <View style={{ gap: 12 }}>
              <Text style={[u.body, { fontFamily: font.bodyBold }]}>
                {plan.active} de los últimos 7 días
              </Text>
              <View style={u.between}>
                {week.map((d) => (
                  <View
                    key={d.day}
                    accessible
                    accessibilityLabel={d.label + (d.done ? ', con sesión' : ', sin sesión')}
                    style={{ alignItems: 'center', gap: 5 }}
                  >
                    <View
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 15,
                        borderWidth: 2,
                        borderColor: d.done ? accent : '#B9C2B4',
                        backgroundColor: d.done ? accent : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {d.done && <Icon name="checkmark" size={17} color="white" />}
                    </View>
                    <Text style={u.note}>{d.label}</Text>
                  </View>
                ))}
              </View>
              {plan.total > 0 && (
                <Text style={[u.body, { color: sub }]}>Llevas leídas {plan.total} palabras.</Text>
              )}
            </View>
            <View style={{ gap: 10 }}>
              <Text style={[u.body, { fontFamily: font.bodyBold }]}>Tu plan de calentamiento</Text>
              <View style={[u.card, { gap: 0, paddingVertical: 6 }]}>
                {plan.agenda.map(({ day, id, label }, i) => (
                  <View
                    key={day}
                    style={[
                      u.row,
                      {
                        gap: 14,
                        paddingVertical: 9,
                        borderTopWidth: i ? 1 : 0,
                        borderColor: '#E8E6DB',
                      },
                    ]}
                  >
                    <Text style={[u.note, { width: 48, fontFamily: font.bodyBold }]}>
                      {i ? dayNames[label] : 'Hoy'}
                    </Text>
                    <Text style={[u.body, { flex: 1, color: i ? sub : '#122F29' }]}>
                      {warmups[id].name}
                    </Text>
                  </View>
                ))}
              </View>
              <Text style={u.note}>
                Cada semana se repite igual, para que puedas comparar tus marcas.
              </Text>
            </View>
          </>
        )}
        {plan.tests.length > 0 && (
          <>
            <Link
              icon="bar-chart-outline"
              label={results ? 'Ocultar mis pruebas' : 'Ver mis pruebas de lectura'}
              run={() => showResults(!results)}
            />
            {results && <Results tests={plan.tests} />}
          </>
        )}
        {typeof reminder === 'number' && (
          <Link
            icon="notifications-outline"
            label={`Aviso diario a las ${clock(reminder)}`}
            run={() => router.push('/avisos')}
          />
        )}
        {done && (
          <View style={{ gap: 4 }}>
            <Text style={[u.body, { fontFamily: font.bodyBold }]}>¿Te queda un rato?</Text>
            <View style={[u.row, { flexWrap: 'wrap', gap: 14 }]}>
              <Link
                icon="grid-outline"
                label="Practicar"
                run={() => router.navigate('/(tabs)/ejercicios')}
              />
              <Link icon="map-outline" label="Seguir mi ruta" run={openMap} />
            </View>
          </View>
        )}
      </ScrollView>
      {open && (
        <Modal
          visible
          animationType={reduced ? 'none' : 'fade'}
          onRequestClose={() => launch(undefined)}
        >
          <Session
            owner={owner}
            plan={plan}
            extra={open === 'extra'}
            anchor={routine?.anchor}
            close={() => launch(undefined)}
          />
        </Modal>
      )}
    </SafeAreaView>
  );
}
