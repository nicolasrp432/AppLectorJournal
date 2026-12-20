import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTrail } from '../store/useTrail';
import { Recall } from '../components/quests/Recall';
import { useReader } from '../store/useReaderSettings';
import { checkups, focusLevel, readingLoad, intervals } from '../lib/adaptive';
import { diagnostics } from '../lib/training';
import { asLocalDate } from '../lib/activity';
import { schedule } from '../lib/serials';
import { Button, Link, font, u, ink, useNow, useReduced, Reveal } from '../components/quests/ui';
import { Guide } from '../components/quests/Guide';
import { useAppearance } from '../components/quests/useAppearance';
import { Practice } from '../components/quests/Practice';
import { extended } from '../lib/learningPlan';
import { usePlan, PlanLink } from '../components/quests/LearningPlan';
import { openSeries } from '../components/quests/SerialLink';

const date = (at: number) =>
  new Date(at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const elapsed = (from: number, to: number) => Math.floor((to - from) / 86400000);
type Probe = NonNullable<ReturnType<typeof checkups>['probe']>;
export default function Learning() {
  const owner = useTrail((s) => (s.ready ? s.owner : null));
  return owner ? <Dashboard key={owner} owner={owner} /> : <ActivityIndicator />;
}

function Dashboard({ owner }: { owner: string }) {
  const { width } = useWindowDimensions();
  const wide = width >= 890;
  const { accent, paper, tint } = useAppearance();
  const reduced = useReduced();
  const { attempts = [], checks = [], journal, coachHints } = useReader();
  const now = Math.max(useNow(), Date.now());
  const { weeks, ready, due, latest, results, probe, unlock } = checkups(attempts, checks, now);
  const load = readingLoad(attempts, checks, now);
  const personal = extended(usePlan());
  const bands = personal ? intervals(journal, now) : [];
  const [activity, play] = useState<string>();
  const [quiz, start] = useState<Probe>();
  const [more, expand] = useState(false);
  const [detail, details] = useState(false);
  const previous = weeks.at(-2);
  const isRepeat =
    latest &&
    attempts.some((a) => a.kind === 'baseline' && a.index === latest.index && a.at < latest.at);
  const nextDate = date(asLocalDate(due).getTime());
  const first = schedule(journal)[0];
  const last = results[0];
  const label = probe
    ? 'Comprobar mi recuerdo'
    : ready
      ? latest
        ? 'Hacer diagnóstico'
        : 'Medir mi lectura'
      : 'Practicar con mi guía';
  const go = () => (probe ? start(probe) : play(ready ? 'baseline' : 'rhythm'));
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/ejercicios'));
  if (quiz) return <Recall owner={owner} probe={quiz} close={() => start(undefined)} />;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <ScrollView contentContainerStyle={[s.frame, { padding: wide ? 34 : 17 }]}>
        <View style={u.between}>
          <Link label="Volver" run={back} icon="arrow-back" />
          <Link
            label="Sesión de hoy"
            run={() => router.push('/entrenamiento')}
            icon="timer-outline"
          />
        </View>
        <Text
          accessibilityRole="header"
          style={[u.h1, { fontSize: wide ? 43 : 32, lineHeight: wide ? 51 : 39 }]}
        >
          Mi aprendizaje
        </Text>
        <Reveal reduced={reduced} style={{ gap: 16, flexDirection: wide ? 'row' : 'column' }}>
          <View style={[s.column, wide && { flex: 1 }]}>
            <View style={[s.hero, { backgroundColor: ink }]}>
              <View style={u.row}>
                <View style={{ flex: 1, gap: 7 }}>
                  <Text style={[u.label, { color: '#BDE7D3' }]}>
                    {probe
                      ? 'Recuerdo pendiente'
                      : ready
                        ? 'Lectura · 3 min'
                        : 'Tu siguiente práctica'}
                  </Text>
                  <Text style={[u.h2, { color: '#FFFCED' }]}>
                    {probe
                      ? '¿Qué recuerdas después de ' + elapsed(probe.at, now) + ' días?'
                      : ready
                        ? latest
                          ? 'Diagnóstico semanal'
                          : 'Tu punto de partida'
                        : !personal
                          ? 'Ritmo de lectura'
                          : load.pace +
                            ' ppm · ' +
                            load.span +
                            (load.span === 1 ? ' palabra' : ' palabras')}
                  </Text>
                </View>
                <Guide
                  name={probe ? 'memo' : 'swift'}
                  size={wide ? 82 : 62}
                  mood="think"
                  interactive
                  still={!!activity}
                />
              </View>
              <Text style={[u.body, { color: '#F0F6E9' }]}>
                {probe
                  ? 'Dos preguntas nuevas sobre «' +
                    diagnostics[probe.index].title +
                    '». Intenta responder sin volver al texto.'
                  : ready
                    ? 'Lee a tu ritmo y contesta tres preguntas. En siete días verás dos preguntas nuevas sobre esa lectura, sin releerla.'
                    : !personal || coachHints === false
                      ? 'Puedes cambiar el ritmo y el tamaño de los bloques.'
                      : load.why}
              </Text>
              <Button secondary label={label} run={go} />
              {probe && ready && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => play('baseline')}
                  style={{ minHeight: 44, justifyContent: 'center' }}
                >
                  <Text
                    style={[
                      u.body,
                      { color: 'white', textAlign: 'center', fontFamily: font.bodyBold },
                    ]}
                  >
                    Hacer el diagnóstico semanal
                  </Text>
                </Pressable>
              )}
            </View>
            <View style={[u.card, { gap: 12 }]}>
              <Text style={u.h2}>Lectura semanal</Text>
              <View style={[u.row, { backgroundColor: tint, borderRadius: 14, padding: 12 }]}>
                <Ionicons name="calendar-outline" size={20} color={accent} />
                <Text style={[u.body, { flex: 1, color: accent, fontFamily: font.bodyBold }]}>
                  {ready ? 'Disponible hoy' : 'Próxima medición · ' + nextDate}
                </Text>
              </View>
              {weeks
                .slice(more ? 0 : -3)
                .reverse()
                .map((t) => (
                  <View key={t.at} style={{ gap: 4 }}>
                    <Text style={u.note}>
                      {date(t.at)} · {diagnostics[t.index].title}
                    </Text>
                    <View style={u.between}>
                      <Text style={[u.body, { fontFamily: font.bodyBold }]}>
                        {t.ppm} palabras/min
                      </Text>
                      <View style={[u.row, { gap: 5 }]}>
                        {[0, 1, 2].map((n) => (
                          <View
                            key={n}
                            style={[s.dot, { backgroundColor: n < t.hits ? accent : '#DBDFD7' }]}
                          />
                        ))}
                        <Text style={u.note}> {t.hits}/3</Text>
                      </View>
                    </View>
                  </View>
                ))}
              {weeks.length > 3 && (
                <Link
                  label={more ? 'Mostrar menos' : 'Ver todas las semanas'}
                  run={() => expand(!more)}
                />
              )}
              {latest && previous && (
                <Text style={u.body}>
                  {isRepeat
                    ? 'Ya habías leído el último texto. La familiaridad puede influir.'
                    : latest.hits < previous.hits
                      ? 'Esta vez hubo menos aciertos. Prioriza entender la idea antes de acelerar.'
                      : latest.ppm > previous.ppm
                        ? 'En este texto leíste más rápido con tantos aciertos como antes o más.'
                        : 'Compara el ritmo junto con los aciertos de cada texto.'}
                </Text>
              )}
              <Text style={u.note}>
                Solo cuenta la primera medición de cada periodo de siete días. Los textos varían en
                dificultad. Estos resultados son orientativos.
              </Text>
            </View>
          </View>
          <View style={[s.column, wide && { flex: 1 }]}>
            <View style={[u.card, { gap: 12 }]}>
              <Text style={u.h2}>Lo que recuerdas</Text>
              <Text style={[u.label, { color: '#704585' }]}>Lecturas · Después de 7 días</Text>
              {last && (
                <View style={{ gap: 4 }}>
                  <Text style={u.h2}>
                    {last.hits}/2 · {elapsed(last.read, last.at)} días
                  </Text>
                  <Text style={u.note}>
                    {diagnostics[last.index].title} · {date(last.at)}
                    {last.skipped ? ' · Sin recordar ' + last.skipped : ''}
                  </Text>
                </View>
              )}
              {results.length > 1 &&
                results.slice(1, detail ? undefined : 3).map((c) => (
                  <Text key={c.read} style={u.note}>
                    {date(c.at)} · {diagnostics[c.index].title} · {c.hits}/2 a los{' '}
                    {elapsed(c.read, c.at)} días
                  </Text>
                ))}
              {results.length > 3 && (
                <Link
                  label={detail ? 'Ver menos' : 'Ver todos los repasos'}
                  run={() => details(!detail)}
                />
              )}
              <Text style={u.body}>
                {probe
                  ? 'Tienes una prueba disponible.'
                  : unlock
                    ? 'Próxima prueba · ' +
                      new Date(unlock).toLocaleString('es-ES', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'La próxima medición de lectura activará una prueba de recuerdo.'}
              </Text>
              <Text style={u.note}>
                Mide qué detalles reconoces entre opciones sin releer. Está disponible desde el día
                7 hasta antes del día 21. Si repites el texto, se retira la prueba pendiente.
              </Text>
              {personal && (
                <View style={{ borderTopWidth: 1, borderColor: '#DBDFD5', paddingTop: 15, gap: 9 }}>
                  <Text style={[u.label, { color: '#704585' }]}>Historias · Entre repasos</Text>
                  {bands.map((b) => (
                    <View key={b.label} style={{ gap: 4 }}>
                      <View style={u.between}>
                        <Text style={u.body}>{b.label}</Text>
                        <Text style={[u.note, { fontFamily: font.bodyBold }]}>
                          {b.total ? b.solo + ' de ' + b.total + ' sin mirar' : 'Sin datos'}
                        </Text>
                      </View>
                      <View
                        style={{
                          height: 7,
                          borderRadius: 5,
                          overflow: 'hidden',
                          flexDirection: 'row',
                          backgroundColor: '#EAE7E1',
                        }}
                      >
                        {b.total > 0 && (
                          <>
                            <View style={{ backgroundColor: '#704585', flex: b.solo }} />
                            <View style={{ backgroundColor: '#E8AE49', flex: b.hint }} />
                            <View style={{ backgroundColor: '#B9BEC5', flex: b.miss }} />
                          </>
                        )}
                      </View>
                      {!!b.total && (
                        <Text style={u.note}>
                          {b.hint} con relectura · {b.miss} sin acertar
                        </Text>
                      )}
                    </View>
                  ))}
                  <Text style={u.note}>
                    Último repaso por pregunta, según los días completos desde el intento anterior.
                    Se excluyen los casos con el texto visible y los intervalos menores de 24 horas.
                  </Text>
                  <Link
                    label={first ? 'Ver mis repasos' : 'Leer una historia'}
                    run={() => openSeries(first?.world ?? 1)}
                    icon="book-outline"
                  />
                </View>
              )}
              {!personal && (
                <Link
                  label={first ? 'Ver mis repasos' : 'Leer una historia'}
                  run={() => openSeries(first?.world ?? 1)}
                  icon="book-outline"
                />
              )}
            </View>
            {personal ? (
              <View style={[u.card, { gap: 9 }]}>
                <View style={[u.between, { flexWrap: 'wrap' }]}>
                  <Text style={u.h2}>Dificultad sugerida</Text>
                  <Link
                    label="Mis guías"
                    run={() => router.push('/guias')}
                    icon="chatbubbles-outline"
                  />
                </View>
                <Text style={u.note}>
                  Puedes cambiarla al practicar. Tus ajustes del modo libre se guardan por separado.
                </Text>
                {(['rhythm', 'shapes', 'center'] as const).map((id, i) => {
                  const focus = id === 'rhythm' ? null : focusLevel(attempts, id, now);
                  return (
                    <Pressable
                      key={id}
                      onPress={() => play(id)}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        u.between,
                        { minHeight: 56, opacity: pressed ? 0.6 : 1 },
                      ]}
                    >
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text style={[u.body, { fontFamily: font.bodyBold }]}>
                          {['Guía de lectura', 'Buscar figuras', 'Punto central'][i]}
                        </Text>
                        <Text style={[u.note, { color: accent }]}>
                          {focus
                            ? 'Nivel ' + (focus.level + 1)
                            : load.pace +
                              ' ppm · ' +
                              load.span +
                              (load.span === 1 ? ' palabra' : ' palabras')}
                        </Text>
                        {coachHints !== false && (
                          <Text style={u.note}>{focus?.why ?? load.why}</Text>
                        )}
                      </View>
                      <Ionicons name="play-circle-outline" size={26} color={accent} />
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <PlanLink label="Comparar el recuerdo por intervalos y ajustar la dificultad" />
            )}
          </View>
        </Reveal>
        <Text style={u.note}>
          Para compartir tus diagnósticos y repasos, inicia sesión y activa los mundos en Progreso
          en cada dispositivo.
        </Text>
      </ScrollView>
      {activity && (
        <Practice
          adaptive={personal}
          initial={activity}
          origin="Mi aprendizaje"
          onClose={() => play(undefined)}
        />
      )}
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  frame: { width: '100%', maxWidth: 1110, alignSelf: 'center', gap: 16, padding: 20 },
  column: { gap: 16 },
  hero: { borderRadius: 24, gap: 16, padding: 20 },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
