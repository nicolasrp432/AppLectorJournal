import React, { useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { probes, scenes, storyTitle } from '../../../constants/routineStory';
import { wordCount } from '../../../lib/assessment';
import { routineState, wordsIn } from '../../../lib/routine';
import { warmups } from '../../../lib/routineWarmups';
import { useReader } from '../../../store/useReaderSettings';
import { Icon } from '../../ui/Icon';
import { useAppearance } from '../useAppearance';
import { Button, font, Link, serif, sub, u, useNow, useReduced } from '../ui';
import { Results } from './Results';
import { Session } from './Session';
import { StoryArt } from './StoryArt';
import { Welcome } from './Welcome';

const dayNames: Record<string, string> = {
  L: 'Lun',
  M: 'Mar',
  X: 'Mié',
  J: 'Jue',
  V: 'Vie',
  S: 'Sáb',
  D: 'Dom',
};

export function Today({ owner }: { owner: string }) {
  const reader = useReader();
  const routine = reader.routine;
  const now = Math.max(useNow(), Date.now());
  const plan = routineState(routine, now);
  const [open, launch] = useState<'main' | 'extra'>();
  const [results, showResults] = useState(false);
  const { paper, accent } = useAppearance();
  const reduced = useReduced();
  const { mode, done, week } = plan;
  const test = mode === 'test';
  const words = test ? wordCount(probes[plan.tests.length].text) : wordsIn(plan.next, plan.count);
  const minutes = Math.max(3, Math.ceil(words / 180 + 1.5));
  const asked = test ? 5 : Math.min(3, plan.count);
  const steps = [
    ['Calentar', warmups[plan.agenda[0].id].name],
    [
      test ? 'Prueba de lectura' : 'Leer',
      words + ' palabras' + (!test && plan.guided ? ` · guía a ${plan.pace}` : ''),
    ],
    ['Recordar', asked + (asked === 1 ? ' pregunta' : ' preguntas')],
  ];
  const ended = mode === 'end';
  const waiting = done || ended;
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
        <View style={u.between}>
          <Text style={u.note}>
            {!routine?.anchor
              ? 'LectorApp'
              : waiting
                ? `${plan.sessions} ${plan.sessions === 1 ? 'sesión' : 'sesiones'} · Nivel ${plan.level}`
                : `Sesión ${plan.number} · Nivel ${plan.level}`}
          </Text>
          <Link icon="map-outline" label="Mapa" run={() => router.setParams({ vista: 'mapa' })} />
        </View>
        {!routine?.anchor ? (
          <Welcome owner={owner} />
        ) : (
          <>
            <Text accessibilityRole="header" style={[u.h1, { fontSize: 32, lineHeight: 38 }]}>
              {ended
                ? 'Has terminado la historia'
                : done
                  ? 'Hecho por hoy'
                  : test
                    ? 'Hoy toca prueba'
                    : storyTitle}
            </Text>
            <View style={[u.card, { padding: 0, gap: 0, overflow: 'hidden' }]}>
              <StoryArt read={plan.next} />
              <View style={{ padding: 18, gap: 14 }}>
                {ended ? (
                  <Text style={u.body}>
                    Has leído {plan.total} palabras en {plan.sessions} sesiones.
                  </Text>
                ) : (
                  <View style={{ gap: 4 }}>
                    <Text style={u.note}>
                      {done
                        ? 'Mañana lo sabrás'
                        : test
                          ? 'Después de la prueba, sigue la historia'
                          : 'Hoy lo sabrás'}
                    </Text>
                    <Text
                      style={{ fontFamily: serif, fontSize: 20, lineHeight: 28, color: '#122F29' }}
                    >
                      {scenes[plan.next]?.ask ?? 'Un texto nuevo y cinco preguntas.'}
                    </Text>
                  </View>
                )}
                {!waiting && (
                  <>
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
                    <Button label={`Empezar · ${minutes} min`} run={() => launch('main')} />
                  </>
                )}
                {plan.extra && (
                  <Button label="Leer una escena más" secondary run={() => launch('extra')} />
                )}
              </View>
            </View>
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
            {!ended && (
              <View style={{ gap: 10 }}>
                <Text style={[u.body, { fontFamily: font.bodyBold }]}>
                  Tu plan de calentamiento
                </Text>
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
          </>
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
