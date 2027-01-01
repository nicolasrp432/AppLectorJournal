import { ProfileIcon, type ProfileSymbol } from './ProfileIcon';
import { CoachLink } from './CoachLink';
import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon as Ionicons } from '../ui/Icon';
import { useInstall } from '../../lib/install';
import { router } from 'expo-router';
import { useReader, useReaderSettings } from '../../store/useReaderSettings';
import { usePrefsStore } from '../../store/usePrefsStore';
import { useTrail } from '../../store/useTrail';
import { useProfileStore } from '../../store/useProfileStore';
import { useSessionStore } from '../../store/useSessionStore';
import { activityReport } from '../../lib/activity';
import { milestones } from '../../lib/expedition';
import { REWARDS } from '../../constants/rewards';
import { AdventureBadge } from './Collection';
import { extraWorlds } from '../../lib/worlds';
import { worldThemes } from './worldKit';
import { useAdventure, useAppearance, useGuestLook } from './useAppearance';
import {
  Button,
  Link,
  Meter,
  Reveal,
  choiceProps,
  font,
  ink,
  serif,
  u,
  useNow,
  useReduced,
} from './ui';
import { Daylight } from './Daylight';
import { Guide } from './Guide';
import { LegalNote } from './Legal';
import { SyncPanel } from './SyncPanel';
import { Week } from './Week';
import { Dictation } from '../ui/Dictation';

export function ValleyProfile() {
  const {points} = useAdventure();
  return (
    <View style={u.card}>
      <Text style={u.label}>Mi aventura</Text>
      <Text style={u.h2}>{points} XP disponibles</Text>
      <Text style={u.note}>Gana XP en la ruta y úsalos en tu colección.</Text>
      <Link label="Mis premios" icon="gift-outline" run={() => router.navigate('/(tabs)/tienda')} />
      <SyncPanel />
    </View>
  );
}

type AccountTools = {
  classic: () => void;
  logout: () => void;
  avatar: () => void;
  photoStatus?: string;
  goals: () => void;
  reminders: () => void;
  access: () => void;
  plan: () => void;
  about: () => void;
  premium: boolean;
};
type Panel = 'edit' | 'rhythm' | 'access' | 'account' | 'awards';
const titles = {
  edit: 'Editar perfil',
  rhythm: 'Mi ritmo semanal',
  access: 'Lectura y movimiento',
  account: 'Cuenta y privacidad',
  awards: 'Mis logros',
};

function Row({
  icon,
  title,
  sub,
  run,
}: {
  icon: ProfileSymbol;
  title: string;
  sub?: string;
  run: () => void;
}) {
  return (
    <Pressable
      onPress={run}
      accessibilityRole="button"
      style={({ pressed }) => [
        u.row,
        {
          gap: 13,
          minHeight: 63,
          paddingVertical: 11,
          borderBottomWidth: 1,
          borderColor: '#DBDFD5',
          opacity: pressed ? 0.58 : 1,
        },
      ]}
    >
      <ProfileIcon name={icon} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[u.body, { fontFamily: font.bodyBold }]}>{title}</Text>
        {!!sub && <Text style={u.note}>{sub}</Text>}
      </View>
      <Ionicons name="chevron-forward" size={18} color={ink} />
    </Pressable>
  );
}

export function ReaderProfile({ account }: { account?: AccountTools }) {
  const { trail, owner } = useTrail();
  const sessions = useSessionStore((s) => s.sessions);
  const local = useReader();
  const save = useReaderSettings((s) => s.save);
  const failed = useReaderSettings((s) => s.failed);
  const profile = useProfileStore((s) => (account && s.profile?.id === owner ? s.profile : null));
  const { accent, paper, avatar, tint, theme, badge } = useAppearance();
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const reduced = useReduced();
  const prefs = usePrefsStore((s) => s.prefs);
  const now = useNow();
  const report = activityReport(trail, owner, sessions, Math.max(now, Date.now()),local.practiceTimes);
  const {coast,worlds,points,earned,valley:stats} = useAdventure();
  const name = profile?.name ?? local.name,
    bio = profile?.bio ?? local.bio;
  const installed = useInstall(s => s.status === 'installed' || s.status === 'accepted');
  const [panel, set] = useState<Panel>();
  const [draft, edit] = useState({ name, bio, avatar });
  const [busy, wait] = useState(false);
  const [error, warn] = useState(false);
  const [goal, choose] = useState(local.goal);
  const [size, resize] = useState(local.size);
  const [reduce, limit] = useState(local.reduce);
  const [spaced, space] = useState(local.spaced);
  const next = Object.entries(milestones).find(([, xp]) => earned < xp);
  const routes = [1, ...extraWorlds] as const;
  const badges = routes.filter(world => world === 1 ? coast.chest : worlds[world].chest);
  const awards = [
    ...routes.map(world => [
      worldThemes[world].title,
      'Completar los doce pasos',
      world === 1 ? coast.finished : worlds[world].finished,
    ] as const),
    ['Primera pista', 'Completar una misión', stats.completed >= 1],
    ['De memoria', 'Completar un repaso', stats.reviewed >= 1],
    ['Tres días seguidos', 'Alcanzar una racha de tres días', report.best >= 3],
    ['Valle explorado', 'Completar las siete misiones', stats.completed === 7],
  ] as const;
  const show = (next: Panel) => {
    edit({ name, bio, avatar });
    choose(local.goal);
    limit(local.reduce);
    space(account ? prefs.dyslexia_font : local.spaced);
    resize(local.size);
    warn(false);
    set(next);
  };
  const submit = async () => {
    if (!owner || busy || useTrail.getState().owner !== owner) return;
    wait(true);
    warn(false);
    try {
      if (panel === 'edit') {
        const patch = { name: draft.name.trim(), bio: draft.bio.trim() };
        if (account) {
          if (useProfileStore.getState().profile?.id !== owner) throw Error();
          await useProfileStore.getState().updateProfile(patch);
        } else {
          save(owner, patch);
          const item = REWARDS.find(
            (r) => r.type === 'avatar' && r.mascot === draft.avatar && !r.locked,
          );
          if (item) useGuestLook.getState().setLook(item);
        }
      }
      if (panel === 'rhythm') save(owner, { goal });
      if (panel === 'access') {
        save(owner, { reduce, spaced, size });
        if(account) await usePrefsStore.getState().update({dyslexia_font:spaced});
      }
      set(undefined);
    } catch {
      warn(true);
    } finally {
      wait(false);
    }
  };
  const choices = (values: number[], value: number, update: (value: number) => void) => (
    <View style={[u.row, { flexWrap: 'wrap', gap: 5 }]}>
      {values.map((v) => (
        <Pressable
          accessibilityLabel={v + (panel === 'rhythm' ? (v === 1 ? ' día' : ' días') : ' puntos')}
          {...choiceProps(v === value)}
          key={v}
          onPress={() => update(v)}
          style={{
            flex: 1,
            minWidth: 34,
            minHeight: 48,
            backgroundColor: value === v ? accent : tint,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={[u.body, { fontFamily: font.bodyBold, color: value === v ? 'white' : ink }]}>
            {v}
          </Text>
        </Pressable>
      ))}
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{
          maxWidth: 1120,
          width: '100%',
          alignSelf: 'center',
          paddingHorizontal: wide ? 36 : 20,
          paddingVertical: wide ? 32 : 15,
          paddingBottom: 45,
        }}
      >
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 62 : 20 }}>
          <View style={[wide && { flex: 1 }, { gap: 18 }]}>
            <View style={[u.between,{padding:18,minHeight:170,overflow:'hidden',borderRadius:27}]}>
              <Daylight tone="bay"/>
              <View style={{ flex: 1, gap: 6, paddingBottom:15 }}>
                <Text style={u.label}>Mi perfil · {account ? 'LectorApp' : 'Invitado'}</Text>
                <Text
                  accessibilityRole="header"
                  style={[u.h1,{fontSize:width<360?24:30,lineHeight:width<360?28:35},wide && { fontSize: 38, lineHeight: 43 }]}
                >
                  {name || 'Mi espacio'}
                </Text>
                <Text style={[u.note,{color:ink}]}>
                  {(bio && bio.length<=60?bio:'') ||
                    'Mi meta · ' +
                      local.goal +
                      (local.goal === 1 ? ' día' : ' días') +
                      ' a la semana'}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cambiar avatar"
                onPress={account?.avatar ?? (() => show('edit'))}
                style={{ backgroundColor:"#FFFFFF96",borderWidth:2,borderColor:"#FFFFFFDE",borderRadius: 65, padding: 6 }}
              >
                {profile?.avatar_url ? (
                  <Image
                    source={{ uri: profile.avatar_url }}
                    style={{ width: width<360?65:84, height: width<360?65:84, borderRadius: 45 }}
                  />
                ) : (
                  <Guide name={avatar} size={wide ? 100 : width<360?60:78} mood="success" />
                )}
                <View
                  style={{
                    position: 'absolute',
                    right: 1,
                    bottom: 3,
                    padding: 7,
                    borderRadius: 20,
                    backgroundColor: accent,
                  }}
                >
                  <Ionicons name="pencil" size={14} color="white" />
                </View>
              </Pressable>
            </View>
            {bio&&bio.length>60?<Text style={u.body}>{bio}</Text>:null}
            {!!account?.photoStatus&&<Text accessibilityLiveRegion="polite" style={u.note}>{account.photoStatus}</Text>}
            {!!badge && <Text style={u.label}>{badge.title}</Text>}
            <CoachLink />
            <View style={[u.card, { gap: 18 }]}>
              <Week report={report} />
              <View style={[u.row, { borderTopWidth: 1, borderColor: '#E2E4DA', paddingTop: 14 }]}>
                {(
                  [
                    [report.streak, 'Racha', 'flame', '#AF512C'],
                    [points, 'XP disponibles', 'flash', '#86601E'],
                    [stats.stars, 'Estrellas', 'star', '#594789'],
                  ] as const
                ).map(([v, label, icon, color]) => (
                  <View key={label} style={{ flex: 1, alignItems: 'center', gap: 3 }}>
                    <View style={u.row}>
                      <Ionicons name={icon} size={18} color={color} />
                      <Text style={u.h2}>{v}</Text>
                    </View>
                    <Text style={[u.note,{textAlign:'center'}]}>{label}</Text>
                  </View>
                ))}
              </View>
              <Button
                secondary
                label="Ver mi progreso"
                icon="stats-chart-outline"
                run={() => router.navigate('/(tabs)/progreso')}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => show('awards')}
              style={[u.card, { backgroundColor: tint, borderWidth: 0, gap: 10 }]}
            >
              <View style={u.between}>
                <Text style={[u.body, { fontFamily: font.bodyBold }]}>
                  Mis logros · {badges.length + awards.filter((a) => a[2]).length} de {routes.length + awards.length}
                </Text>
                <Ionicons name="chevron-forward" color={ink} size={18} />
              </View>
              {badges.length === 1 ? (
                <AdventureBadge world={badges[0]} earned />
              ) : badges.length > 1 ? (
                <View style={[u.row, {flexWrap: 'wrap'}]}>
                  {badges.map(world => (
                    <View key={world} style={[u.row, {gap: 5}]}>
                      <Ionicons name={worldThemes[world].icon} size={19} color={worldThemes[world].color}/>
                      <Text style={u.note}>{worldThemes[world].badge}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
              <View style={u.row}>
                <Meter value={next ? earned / next[1] : 1} />
              </View>
              <Text style={u.note}>
                {next
                  ? 'A ' +
                    (next[1] - earned) +
                    ' XP de desbloquear ' +
                    REWARDS.find((r) => r.id === next[0])?.title
                  : 'Has desbloqueado todos los premios de aventura.'}
              </Text>
            </Pressable>
            {failed && (
              <Text accessibilityRole="alert" style={u.note}>
                No se pudieron guardar los cambios en este dispositivo.
              </Text>
            )}
          </View>
          <View style={wide ? { flex: 1.16 } : undefined}>
            <Text style={u.label}>Tu espacio de lectura</Text>
            {account&&<Row icon="photo" title={profile?.avatar_url?'Cambiar foto':'Añadir foto de perfil'} run={account.avatar}/>}
            <Row icon="reader" title="Editar perfil" run={() => show('edit')} />
            <Row icon="guides" title="Mis guías" sub={local.coachHints===false?'Consejos personalizados desactivados':'Atención, lectura y memoria'} run={()=>router.push('/guias')} />
            <Row
              icon="week"
              title="Mi ritmo semanal"
              sub={local.goal + (local.goal === 1 ? ' día' : ' días') + ' a la semana'}
              run={() => show('rhythm')}
            />
            <Row
              icon="shop"
              title="Tienda y personajes"
              sub={theme?.title}
              run={() => router.navigate('/(tabs)/tienda')}
            />
            {!installed && (
              <Row
                icon="install"
                title="Instalar LectorApp"
                sub="Añadir a la pantalla de inicio"
                run={() => router.push('/instalar')}
              />
            )}
            <Row
              icon="subscription"
              title="Mi suscripción"
              sub="Plan, facturas y renovación"
              run={() => router.push('/suscripcion')}
            />
            <Row
              icon="cards"
              title="Mis tarjetas"
              run={() => router.push('/flashcards')}
            />
            <Row
              icon="preferences"
              title="Lectura y movimiento"
              sub={reduced ? 'Movimiento reducido' : undefined}
              run={account?.access ?? (() => show('access'))}
            />
            {account && (
              <>
                <Row
                  icon={Platform.OS === 'web' ? 'preferences' : 'reminders'}
                  title={Platform.OS === 'web' ? 'Tamaño y tipo de letra' : 'Lectura y recordatorios'}
                  sub={
                    Platform.OS === 'web'
                      ? undefined
                      : prefs.notifications_enabled
                        ? prefs.notifications_time
                        : 'Desactivados'
                  }
                  run={account.reminders}
                />
                {Platform.OS === 'web' && (
                  <Row
                    icon="reminders"
                    title="Aviso diario"
                    sub="Elegir la hora o quitarlo"
                    run={() => router.push('/avisos')}
                  />
                )}
                <Row icon="goals" title="Metas diarias clásicas" run={account.goals} />
                <Row
                  icon="medals"
                  title="Liga, logros y perfil clásico"
                  run={account.classic}
                />
                <Row
                  icon="account"
                  title="Cuenta LectorLab"
                  sub={account.premium ? 'Premium' : 'Gratuito'}
                  run={account.plan}
                />
              </>
            )}
            {!account && <Row icon="account" title="Cuenta LectorLab" sub="Acceso y beneficios de tu libro" run={() => router.push('/cuenta')} />}
            <Row
              icon="privacy"
              title="Cuenta y privacidad"
              sub={account ? 'Sincronización y datos' : 'Solo en este dispositivo'}
              run={() => show('account')}
            />
            <View style={{ marginTop: 18 }}>
              {account ? (
                <Link label="Cerrar sesión" icon="log-out-outline" run={account.logout} />
              ) : (
                <Button label="Entrar en mi cuenta" run={() => router.push('/(auth)/login')} />
              )}
            </View>
          </View>
        </View>
      </ScrollView>
      {panel && (
        <Modal
          visible
          transparent
          animationType="none"
          onRequestClose={() => {
            if (!busy) set(undefined);
          }}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{
              flex: 1,
              backgroundColor: '#07241F73',
              justifyContent: wide ? 'center' : 'flex-end',
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancelar"
              disabled={busy}
              onPress={() => set(undefined)}
              style={{ position: 'absolute', inset: 0 }}
            />
            <Reveal
              reduced={reduced}
              style={{
                alignSelf: 'center',
                width: '100%',
                maxWidth: 560,
                maxHeight: '93%',
                backgroundColor: paper,
                borderRadius: wide ? 26 : 0,
                borderTopLeftRadius: 26,
                borderTopRightRadius: 26,
                overflow: 'hidden',
              }}
            >
              <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ padding: 22, gap: 17, paddingBottom: 38 }}
              >
                <View style={u.between}>
                  <Text accessibilityRole="header" style={[u.h2, { flex: 1 }]}>
                    {titles[panel]}
                  </Text>
                  <Link
                    label="Cerrar"
                    icon="close"
                    run={() => {
                      if (!busy) set(undefined);
                    }}
                  />
                </View>
                {panel === 'edit' && (
                  <>
                    <Text style={u.label}>Nombre</Text>
                    <TextInput
                      value={draft.name}
                      accessibilityLabel="Nombre"
                      onChangeText={(name) => edit({ ...draft, name })}
                      maxLength={40}
                      placeholder="¿Cómo te llamamos?"
                      style={[u.card, u.body, { padding: 13 }]}
                    />
                    <View style={u.between}>
                      <Text style={u.label}>Sobre mí</Text>
                      <Dictation draftField="profile:bio"
                        value={draft.bio}
                        onChangeText={(bio) => edit((prev) => ({ ...prev, bio }))}
                        maxLength={140}
                      />
                    </View>
                    <TextInput
                      value={draft.bio}
                      accessibilityLabel="Sobre mí"
                      placeholder="¿Qué te gustaría conseguir leyendo?"
                      onChangeText={(bio) => edit({ ...draft, bio })}
                      multiline
                      maxLength={140}
                      style={[u.card, u.body, { minHeight: 82, padding: 13 }]}
                    />
                    {!account && (
                      <>
                        <Text style={u.label}>Elige a tu guía</Text>
                        <View style={[u.row, { flexWrap: 'wrap', gap: 6 }]}>
                          {REWARDS.filter((r) => r.mascot && !r.locked).map((r) => (
                            <Pressable
                              key={r.id}
                              accessibilityLabel={r.title}
                              {...choiceProps(r.mascot === draft.avatar)}
                              onPress={() => edit({ ...draft, avatar: r.mascot! })}
                              style={{
                                alignItems: 'center',
                                justifyContent: 'center',
                                minWidth: 60,
                                flex: 1,
                                paddingVertical: 7,
                                borderWidth: 1,
                                borderRadius: 16,
                                borderColor: r.mascot === draft.avatar ? accent : 'transparent',
                                backgroundColor: r.mascot === draft.avatar ? tint : 'transparent',
                              }}
                            >
                              <Guide
                                name={r.mascot}
                                size={48}
                                still={r.mascot !== draft.avatar}
                                mood="success"
                              />
                              <Text style={u.note}>{r.title}</Text>
                            </Pressable>
                          ))}
                        </View>
                      </>
                    )}
                  </>
                )}
                {panel === 'rhythm' && (
                  <>
                    <Text style={u.body}>¿Cuántos días por semana te gustaría practicar?</Text>
                    {choices([1, 2, 3, 4, 5, 6, 7], goal, choose)}
                    <Text style={u.note}>
                      Cada día con un ejercicio, una misión, un repaso o una sesión clásica cuenta una vez. La
                      semana empieza el lunes. La meta se guarda aquí.
                    </Text>
                  </>
                )}
                {panel === 'access' && (
                  <>
                    <Text style={u.label}>Tamaño del texto</Text>
                    {choices([18, 20, 22, 24], size, resize)}
                    <Text
                      style={[
                        u.card,
                        {
                          fontFamily: serif,
                          fontSize: size,
                          lineHeight: size * (spaced ? 1.86 : 1.55),
                          letterSpacing: spaced ? 1.2 : 0,
                          color: ink,
                        },
                      ]}
                    >
                      Al llegar al muelle, Clara vio una luz al otro lado de la bahía.
                    </Text>
                    <View style={u.between}>
                      <Text style={u.body}>Espaciado amplio</Text>
                      <Switch
                        accessibilityLabel="Espaciado amplio"
                        value={spaced}
                        onValueChange={space}
                      />
                    </View>
                    <View style={u.between}>
                      <Text style={u.body}>Reducir movimiento</Text>
                      <Switch
                        accessibilityLabel="Reducir movimiento"
                        value={reduce}
                        onValueChange={limit}
                      />
                    </View>
                    <Text style={u.note}>
                      El tamaño y el espaciado se aplican al leer en la biblioteca y en las
                      misiones. También respetamos el ajuste de movimiento del dispositivo.
                    </Text>
                  </>
                )}
                {panel === 'awards' && (
                  <>
                    <Text style={u.label}>Insignias · {badges.length} de {routes.length}</Text>
                    {routes.map(world => (
                      <AdventureBadge key={world} world={world} earned={badges.includes(world)}/>
                    ))}
                    <Text style={u.label}>Retos completados y pendientes</Text>
                    {awards.map(([title, desc, done]) => (
                      <View key={title} style={u.row}>
                        <Ionicons
                          name={done ? 'ribbon' : 'lock-closed-outline'}
                          size={23}
                          color={accent}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={[u.body, { fontFamily: font.bodyBold }]}>{title}</Text>
                          <Text style={u.note}>
                            {done ? 'Conseguido · ' : ''}
                            {desc}
                          </Text>
                        </View>
                      </View>
                    ))}
                    <Button
                      label="Ver premios"
                      run={() => {
                        set(undefined);
                        router.navigate('/(tabs)/tienda');
                      }}
                    />
                  </>
                )}
                {panel === 'account' &&
                  (account ? (
                    <>
                      <Text style={u.body}>{profile?.email}</Text>
                      <SyncPanel />
                      <Link
                        label="Acerca de LectorApp"
                        run={() => {
                          set(undefined);
                          account.about();
                        }}
                      />
                    </>
                  ) : (
                    <>
                      <Text style={u.body}>
                        Tu perfil, tus tarjetas y tus lecturas de invitado se guardan en este
                        navegador o dispositivo. Si borras sus datos, perderás esta partida.
                      </Text>
                      <Text style={u.note}>
                        Al iniciar sesión tendrás un perfil independiente. Los datos de invitado se
                        quedan aquí.
                      </Text>
                      <Button
                        label="Crear una cuenta"
                        run={() => {
                          set(undefined);
                          router.push('/(auth)/register');
                        }}
                      />
                    </>
                  ))}
                {panel === 'account' && <LegalNote />}
                {error && (
                  <Text accessibilityRole="alert" style={u.note}>
                    No se pudo guardar el perfil. Inténtalo otra vez.
                  </Text>
                )}
                {panel !== 'account' && panel !== 'awards' && (
                  <Button
                    label={busy ? 'Guardando…' : 'Guardar cambios'}
                    disabled={busy || (panel === 'edit' && !!account && !draft.name.trim())}
                    run={() => void submit()}
                  />
                )}
              </ScrollView>
            </Reveal>
          </KeyboardAvoidingView>
        </Modal>
      )}
    </SafeAreaView>
  );
}
