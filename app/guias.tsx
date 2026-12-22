import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Icon as Ionicons } from '../components/ui/Icon';
import { useReader, useReaderSettings } from '../store/useReaderSettings';
import { useTrail } from '../store/useTrail';
import { guidance, priority, signals, strategies } from '../lib/guidance';
import { dailyPractice, activities } from '../lib/dailyPractice';
import { calendarDay } from '../lib/activity';
import { overview, progress, season, serialWorlds } from '../lib/serials';
import { Button, Link, font, ink, Reveal, u, useReduced, useNow } from '../components/quests/ui';
import { Guide } from '../components/quests/Guide';
import { voices } from '../components/quests/Coach';
import { useAppearance } from '../components/quests/useAppearance';
import { Practice } from '../components/quests/Practice';
import { openSeries } from '../components/quests/SerialLink';
import { worldThemes } from '../components/quests/worldKit';

const art = [worldThemes[3].art, worldThemes[2].art, worldThemes[4].art];
const colors = ['#14604D', '#953D17', '#694182'];
export default function Guides() {
  const owner = useTrail((s) => s.owner);
  const ready = useTrail((s) => s.ready);
  return ready && owner ? <Desk key={owner} owner={owner} /> : <ActivityIndicator color={ink} />;
}

function Desk({ owner }: { owner: string }) {
  const reader = useReader();
  const { attempts = [], journal } = reader;
  const personal = reader.coachHints !== false;
  const failed = useReaderSettings((s) => s.failed);
  const { paper, accent, tint } = useAppearance();
  const reduced = useReduced();
  const { width } = useWindowDimensions();
  const wide = width >= 860;
  const now = Math.max(useNow(), Date.now());
  const { tasks, next, count } = dailyPractice(attempts, now, journal);
  const [area, select] = useState(() =>
    Math.max(
      0,
      tasks.findIndex((t) => t === next),
    ),
  );
  const [practice, play] = useState<string>();
  const [reason, show] = useState(false);
  const advice = guidance(personal ? attempts : [], personal ? journal : undefined, now)[area];
  const { guide, message, celebrate, why } = advice;
  const [name, skill, generic] = voices[guide];
  const task = tasks[area];
  const target = personal && area === 2 ? priority(signals(journal, now)) : undefined;
  const exercise = target ? strategies[target.skill].activity : task.id;
  const goal = target
    ? strategies[target.skill].goal
    : personal
      ? task.hint
      : activities[exercise][1];
  const extra = task.id !== exercise;
  const { due, queue } = overview(journal, calendarDay(now));
  const lab = serialWorlds.find((w) => progress(season(journal, w)).nextLab);
  const world = due ? queue[0].world : (lab ?? reader.mapWorld ?? 1);
  const onBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/ejercicios'));
  const toggle = (enabled: boolean) => {
    if (useTrail.getState().owner !== owner) return;
    useReaderSettings.getState().save(owner, { coachHints: enabled });
    show(false);
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <ScrollView
        contentContainerStyle={[
          s.body,
          { maxWidth: wide ? 1040 : 570, paddingHorizontal: wide ? 32 : 16 },
        ]}
      >
        <View style={u.between}>
          <Link label="Volver" run={onBack} icon="arrow-back" />
          <Text style={[u.note, { color: accent, fontFamily: font.bodyBold }]}>
            Áreas de hoy · {count}/3
          </Text>
        </View>
        <Text accessibilityRole="header" style={[u.h1, wide && { fontSize: 47, lineHeight: 52 }]}>
          Mis guías
        </Text>
        <View
          style={[
            u.row,
            { gap: 5, backgroundColor: tint, padding: 4, borderRadius: 18, maxWidth: 530 },
          ]}
        >
          {tasks.map(({ skill, done }, i) => (
            <Pressable
              key={skill}
              accessibilityRole="button"
              accessibilityLabel={skill + (done ? ', completado' : '')}
              accessibilityState={{ selected: area === i }}
              onPress={() => {
                select(i);
                show(false);
              }}
              style={({ pressed }) => [
                s.tab,
                {
                  backgroundColor: area === i ? accent : 'transparent',
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Text
                style={{
                  fontFamily: font.bodyBold,
                  color: area === i ? 'white' : ink,
                  fontSize: width < 360 ? 13 : 15,
                  textAlign: 'center',
                }}
              >
                {skill}
              </Text>
            </Pressable>
          ))}
        </View>
        <Reveal
          key={area + '-' + guide}
          reduced={reduced}
          style={{ gap: wide ? 28 : 12, flexDirection: wide ? 'row' : 'column' }}
        >
          <View style={[s.letter, wide && { flex: 1.04 }]}>
            <Image
              accessible={false}
              source={art[area]}
              resizeMode="cover"
              style={{ width: '100%', height: wide ? 185 : width < 360 ? 88 : 115 }}
            />
            <View style={{ padding: 18, paddingTop: 0, gap: 11 }}>
              <View style={[u.row, { alignItems: 'flex-end', gap: 12 }]}>
                <View style={[s.portrait, { marginTop: wide ? -46 : -34 }]}>
                  <Guide
                    name={guide}
                    mood={celebrate ? 'success' : 'read'}
                    size={wide ? 94 : 72}
                    still={reduced || !!practice}
                    interactive
                  />
                </View>
                <View style={{ flex: 1, paddingTop: 10 }}>
                  <Text style={[u.label, { color: colors[area] }]}>{skill}</Text>
                  <Text style={u.h2}>{name}</Text>
                </View>
              </View>
              <Text
                accessibilityLiveRegion="polite"
                style={[u.body, { fontSize: wide ? 21 : 17, lineHeight: wide ? 31 : 26 }]}
              >
                {personal ? message : generic}
              </Text>
              {personal && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: reason }}
                  onPress={() => show(!reason)}
                  style={({ pressed }) => [u.row, { minHeight: 44, opacity: pressed ? 0.6 : 1 }]}
                >
                  <Ionicons name="bulb-outline" size={18} color={accent} />
                  <Text style={[u.note, { fontFamily: font.bodyBold, color: accent, flex: 1 }]}>
                    ¿Por qué este consejo?
                  </Text>
                  <Ionicons
                    name={reason ? 'chevron-up' : 'chevron-down'}
                    size={17}
                    color={accent}
                  />
                </Pressable>
              )}
              {personal && reason && (
                <Reveal reduced={reduced}>
                  <Text style={u.note}>{why}</Text>
                </Reveal>
              )}
            </View>
          </View>
          <View style={{ gap: 12, flex: wide ? 1 : undefined }}>
            <View style={[u.card, { gap: 10 }]}>
              <Text style={[u.label, { color: colors[area] }]}>
                {extra
                  ? 'Refuerzo opcional'
                  : task.done
                    ? 'Práctica completada'
                    : 'Tu práctica de hoy'}
              </Text>
              <Text style={u.h2}>{activities[exercise][0]}</Text>
              <Text style={u.body}>{goal}</Text>
              <Button
                label={!extra && task.done ? 'Volver a practicar' : 'Practicar ahora'}
                run={() => play(exercise)}
              />
              {extra && !task.done && (
                <Link
                  label={'Práctica · ' + task.title}
                  icon="calendar-outline"
                  run={() => play(task.id)}
                />
              )}
            </View>
            {area === 2 && (
              <Pressable
                accessibilityRole="button"
                onPress={() => openSeries(world)}
                style={({ pressed }) => [
                  u.row,
                  {
                    padding: 14,
                    backgroundColor: tint,
                    borderRadius: 18,
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
              >
                <Guide
                  name={lab && !due ? 'boss' : 'memo'}
                  size={43}
                  still={reduced || !!practice}
                />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={[u.label, { color: accent }]}>Historias · Mundo 0{world}</Text>
                  <Text style={[u.body, { fontFamily: font.bodyBold }]}>
                    {due
                      ? 'Repasar lo pendiente'
                      : lab
                        ? 'Probar el reto de dominio'
                        : 'Leer una historia'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={19} color={accent} />
              </Pressable>
            )}
          </View>
        </Reveal>
        <View style={[u.between, { paddingTop: 14, borderTopWidth: 1, borderColor: '#DBDDD4' }]}>
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={[u.body, { fontFamily: font.bodyBold }]}>Consejos personalizados</Text>
            <Text style={u.note}>
              Los guías usan tu práctica reciente. Si desactivas los consejos,
              mantienes tu rutina y tus repasos.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Consejos personalizados"
            value={personal}
            onValueChange={toggle}
            trackColor={{ true: accent }}
          />
        </View>
        {failed && (
          <Text accessibilityRole="alert" style={u.note}>
            No se pudo guardar la preferencia en este dispositivo.
          </Text>
        )}
      </ScrollView>
      {practice && (
        <Practice adaptive initial={practice} origin="Mis guías" onClose={() => play(undefined)} />
      )}
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  body: { width: '100%', alignSelf: 'center', paddingTop: 6, paddingBottom: 36, gap: 16 },
  tab: { flex: 1, borderRadius: 15, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  letter: {
    borderRadius: 21,
    borderWidth: 1,
    borderColor: '#DCDDD6',
    backgroundColor: '#FFFEFA',
    overflow: 'hidden',
  },
  portrait: { padding: 6, backgroundColor: '#FFFEFA', borderRadius: 60 },
});
