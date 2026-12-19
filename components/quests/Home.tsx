import { SerialLink } from './SerialLink';
import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  Pressable,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { challenge, expeditionXP } from '../../lib/expedition';
import { QUESTS } from '../../constants/quests';
import { valleySelection } from '../../lib/valleyMap';
import { ValleyMap } from './ValleyMap';
import { optionOrder, summary } from '../../lib/trail';
import { activityReport } from '../../lib/activity';
import { useTrail } from '../../store/useTrail';
import { useSessionStore } from '../../store/useSessionStore';
import { Button, Link, Meter, Reveal, font, ink, sub, teal, u, useNow, useReduced } from './ui';
import { useReader } from '../../store/useReaderSettings';
import { Week } from './Week';
import { Valley } from './Valley';
import { Guide } from './Guide';
import { Intro } from './Intro';
import { Practice, Shortcuts } from './Practice';
import { Mission } from './Mission';
import { Collection } from './Collection';
import { useAppearance } from './useAppearance';

import { CoastHome } from './CoastHome';
export function Home() {
  const { owner, ready, trail, send } = useTrail();
  if (!ready || !owner) return <ActivityIndicator color={teal} />;
  if (owner !== 'guest' && !trail.introduced && !trail.draft && !Object.keys(trail.records).length)
    return <Intro welcome={false} done={() => send({ type: 'introDone' })} />;
  return <CoastHome key={owner} valley={(close) => <ValleyHome onBack={close} />} />;
}

function ValleyHome({ onBack }: { onBack: () => void }) {
  const { trail, ready, send, error, owner } = useTrail();
  const stats = summary(trail);
  const scroll = useRef<ScrollView>(null);
  const [selected, setSelected] = useState<string>();
  const [quick, pick] = useState('schulte');
  const [panel, setPanel] = useState<'play' | 'tour' | 'shop' | 'practice'>();
  const { width, height } = useWindowDimensions();
  const desktop = width >= 980 || (height < 510 && width >= 580);
  const compact = height < 660;
  const reduced = useReduced();
  const now = useNow();
  const look = useAppearance();
  const { accent, tint, paper, guest } = look;
  const sessions = useSessionStore((s) => s.sessions);
  const reader = useReader();
  const report = activityReport(
    trail,
    owner,
    sessions,
    Math.max(now, Date.now()),
    reader.practiceTimes,
  );
  const selection = valleySelection(trail, now, selected);
  const { quest, index: idx, review, entry, status, suggested } = selection;
  const id = quest.id;
  const [list, showList] = useState(false);
  const pendingCount = status.filter((s) => s.pending).length;
  const reviewLink = id === suggested ? 'Empezar repaso' : 'Ver el primero';
  const resume = !!trail.draft;
  const start = () => {
    if (!resume)
      send({ type: 'start', id, now: Date.now(), order: optionOrder(quest.options.length) });
    setPanel('play');
  };
  if (!ready) return <ActivityIndicator color={teal} />;
  if (!guest && !trail.introduced && !resume && !stats.completed)
    return <Intro welcome={false} done={() => send({ type: 'introDone' })} />;
  const choose = (qid: string) => {
    if (qid === id) {
      start();
      return;
    }
    setSelected(qid);
    if (desktop) scroll.current?.scrollTo({ y: 0, animated: !reduced });
  };

  const note = resume
    ? error
      ? 'La sesión es temporal.'
      : 'Termina o descarta esta misión para elegir otra.'
    : review
      ? '¿Qué recuerdas de esta historia sin volver a leerla?'
      : quest.hook;
  const title = resume
    ? review
      ? 'Continuar repaso'
      : 'Continuar misión'
    : review
      ? 'Recordar sin mirar'
      : entry
        ? 'Practicar otra vez'
        : 'Empezar misión';
  const details = (
    <Reveal key={id} reduced={reduced} style={{ gap: desktop ? 13 : 5 }}>
      {desktop && (
        <View style={{ borderRadius: 18, overflow: 'hidden' }}>
          <Valley id={id} height={Math.min(205, Math.max(108, height * 0.22))} />
        </View>
      )}
      <View style={u.between}>
        <Text style={[u.label, { flexShrink: 1 }]}>
          {resume
            ? 'En curso'
            : review
              ? 'Repaso de memoria'
              : entry
                ? 'Práctica libre'
                : 'Misión 0' + (idx + 1) + ' · Nivel ' + challenge(id).level}
        </Text>
        <Text style={u.note}>{review ? '1 min · +25 XP' : entry ? '3 min' : '3 min · +50 XP'}</Text>
      </View>
      <Text
        accessibilityRole="header"
        style={[
          u.h2,
          desktop && { fontSize: 32, lineHeight: 37 },
          !desktop && { fontSize: 21, lineHeight: 24 },
        ]}
      >
        {quest.title}
      </Text>
      {(desktop || !compact || resume) && <Text style={desktop ? u.body : u.note}>{note}</Text>}
      <Button run={start} label={title} />
      {error && (
        <Text accessibilityRole="alert" style={u.note}>
          No se pudo guardar. Esta partida es temporal.
        </Text>
      )}
    </Reveal>
  );
  const extras = (
    <>
      <Shortcuts
        choose={(id) => {
          pick(id);
          setPanel('practice');
        }}
        all={() => router.navigate('/(tabs)/ejercicios')}
      />
      <View style={u.card}>
        <Week report={report} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ver mi progreso"
          onPress={() => router.navigate('/(tabs)/progreso')}
          style={[u.between, { backgroundColor: tint, padding: 15, borderRadius: 18 }]}
        >
          <Guide name={report.streak ? 'joy' : 'calm'} size={49} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={u.label}>Tu actividad</Text>
            <Text style={[u.body, { fontFamily: font.bodyBold }]}>
              {report.streak
                ? report.streak + (report.streak === 1 ? ' día de racha' : ' días de racha')
                : 'Ver mi progreso'}
            </Text>
          </View>
          <Ionicons name="stats-chart-outline" size={22} color={accent} />
        </Pressable>
      </View>

      <Text style={u.note}>
        {expeditionXP(stats)} XP del valle · Cada misión suma 50 XP y cada repaso programado, 25.
      </Text>
      <View style={[u.row, { flexWrap: 'wrap', justifyContent: 'space-between' }]}>
        <Link
          label="Tienda"
          icon="color-palette-outline"
          run={() => (guest ? setPanel('shop') : router.navigate('/(tabs)/tienda'))}
        />
        <Link label="Ver tour" icon="play-circle-outline" run={() => setPanel('tour')} />
        <Link
          label="Mi perfil"
          icon="person-outline"
          run={() => router.navigate('/(tabs)/perfil')}
        />
        {guest ? (
          <>
            <Link label="Entrar" run={() => router.push('/(auth)/login')} />
            <Link
              label="Crear cuenta"
              icon="person-add-outline"
              run={() => router.push('/(auth)/register')}
            />
          </>
        ) : (
          <>
            <Link
              label="Ruta clásica"
              icon="map-outline"
              run={() => router.navigate('/(tabs)/clasica')}
            />
          </>
        )}
      </View>
    </>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }} edges={['top', 'left', 'right']}>
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: desktop ? 1280 : 680,
          alignSelf: 'center',
          flexDirection: desktop ? 'row' : 'column',
        }}
      >
        <View style={{ flex: desktop ? 1.35 : 1 }}>
          <View style={{ paddingHorizontal: width < 360 ? 10 : 17, paddingBottom: 8, gap: 3 }}>
            <View style={u.between}>
              <Link icon="arrow-back" label="Mi ruta" run={onBack} />
              <View style={[u.row, { gap: 3 }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Mis tarjetas"
                  onPress={() => router.push('/flashcards')}
                  style={({ pressed }) => ({
                    width: 44,
                    height: 44,
                    justifyContent: 'center',
                    alignItems: 'center',
                    opacity: pressed ? 0.5 : 1,
                  })}
                >
                  <Ionicons name="albums-outline" size={21} color={accent} />
                </Pressable>
                <Link
                  icon={list ? 'map-outline' : 'list-outline'}
                  label={list ? 'Mapa' : 'Lista'}
                  run={() => showList(!list)}
                />
              </View>
            </View>
            <View style={u.between}>
              <Text style={u.label}>
                Mundo 05 · {stats.completed === QUESTS.length ? 'Valle explorado' : 'El valle'}
              </Text>
              <View style={u.row}>
                <Ionicons name="star" color="#AB610C" size={16} />
                <Text style={u.note}>{stats.stars}</Text>
              </View>
            </View>
            <Text
              accessibilityRole="header"
              style={[
                u.h1,
                {
                  fontSize: width < 360 || compact ? 23 : desktop ? 39 : 30,
                  lineHeight: width < 360 || compact ? 28 : desktop ? 45 : 36,
                },
              ]}
            >
              El valle de las pistas
            </Text>
            <View style={[u.row, {gap: width < 400 ? 5 : 9}]}>
              <Text style={[u.note,{flexShrink:0}]}>
                {stats.completed}{width < 400 ? '/' : ' de '}{QUESTS.length}
              </Text>
              <Meter value={stats.completed / QUESTS.length} />
              <Link label="Hoy" icon="timer-outline" run={()=>router.push('/entrenamiento')} />
              <SerialLink world={5} />
            </View>
            {!compact && !resume && !pendingCount && (
              <Text style={u.note}>Elige una historia en cualquiera de las dos orillas.</Text>
            )}
            {!!pendingCount && !resume && suggested && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={reviewLink + ', el más antiguo'}
                onPress={() => choose(suggested)}
                style={[u.row, { minHeight: 44 }]}
              >
                <Ionicons name="time-outline" size={18} color="#94460F" />
                <Text style={[u.note, { color: '#94460F', fontFamily: font.bodyBold, flex: 1 }]}>
                  {pendingCount} {pendingCount === 1 ? 'repaso pendiente' : 'repasos pendientes'} ·{' '}
                  {reviewLink}
                </Text>
                <Ionicons name="arrow-forward" size={16} color="#94460F" />
              </Pressable>
            )}
          </View>
          {list ? (
            <ScrollView
              contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 24, gap: 10 }}
            >
              <View style={u.card}>
                {QUESTS.map((q, i) => {
                  const { active, pending, done, disabled } = status[i];
                  return (
                    <Pressable
                      key={q.id}
                      accessibilityRole="button"
                      disabled={disabled}
                      accessibilityState={{ selected: active, disabled }}
                      accessibilityLabel={
                        'Misión ' +
                        (i + 1) +
                        ', ' +
                        q.title +
                        (pending ? ', repaso pendiente' : done ? ', completada' : '')
                      }
                      onPress={() => choose(q.id)}
                      style={({ pressed }) => [
                        u.row,
                        {
                          gap: 11,
                          paddingVertical: 5,
                          paddingHorizontal: 9,
                          minHeight: 49,
                          borderRadius: 14,
                          backgroundColor: active || pressed ? tint : 'transparent',
                          opacity: disabled ? 0.65 : 1,
                        },
                      ]}
                    >
                      <View
                        style={{
                          borderRadius: 18,
                          width: 34,
                          height: 34,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: pending
                            ? '#FFE8A2'
                            : active || done
                              ? accent
                              : '#ECEEE6',
                        }}
                      >
                        {done ? (
                          <Ionicons
                            name={pending ? 'time' : 'checkmark'}
                            size={19}
                            color={pending ? ink : 'white'}
                          />
                        ) : (
                          <Text
                            style={{
                              fontFamily: font.bodyBold,
                              color: active ? 'white' : sub,
                              fontSize: 15,
                            }}
                          >
                            {i + 1}
                          </Text>
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontFamily: font.body, fontSize: 15, color: ink }}>
                          {q.title}
                        </Text>
                        <Text style={{ fontFamily: font.bodyLight, color: accent, fontSize: 13 }}>
                          {pending ? 'Repaso disponible' : q.skill}
                        </Text>
                      </View>
                      {active && <Ionicons name="play" size={17} color={accent} />}
                    </Pressable>
                  );
                })}
              </View>
              {!desktop && extras}
            </ScrollView>
          ) : (
            <ValleyMap selection={selection} onChoose={choose} paused={!!panel} reduced={reduced} />
          )}
          {!desktop && (
            <View
              style={{
                paddingHorizontal: 16,
                paddingTop: 6,
                paddingBottom: 8,
                borderTopWidth: 1,
                borderColor: '#DBD8C8',
              }}
            >
              {details}
            </View>
          )}
        </View>
        {desktop && (
          <ScrollView
            ref={scroll}
            style={{ flex: 1, borderLeftWidth: 1, borderColor: '#DBD8C8' }}
            contentContainerStyle={{
              paddingHorizontal: width >= 1100 ? 34 : 16,
              paddingVertical: 18,
              gap: 20,
            }}
          >
            {details}
            {extras}
          </ScrollView>
        )}
      </View>
      {(panel === 'tour' || panel === 'shop') && (
        <Modal
          visible
          animationType={reduced ? 'none' : 'fade'}
          onRequestClose={() => setPanel(undefined)}
        >
          {panel === 'tour' ? (
            <Intro welcome={false} done={() => setPanel(undefined)} />
          ) : (
            <Collection onBack={() => setPanel(undefined)} />
          )}
        </Modal>
      )}
      {panel === 'practice' && (
        <Practice initial={quick} origin="Inicio" key={owner} onClose={() => setPanel(undefined)} />
      )}
      {panel === 'play' && (
        <Mission
          key={owner}
          reduced={reduced}
          onClose={() => {
            setPanel(undefined);
            setSelected(undefined);
          }}
        />
      )}
    </SafeAreaView>
  );
}
