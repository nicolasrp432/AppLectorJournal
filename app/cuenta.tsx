import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Wordmark, Guide } from '../components/quests/Guide';
import { Button, Link, Reveal, font, ink, u, useReduced } from '../components/quests/ui';
import { useAppearance } from '../components/quests/useAppearance';
import { useTrail } from '../store/useTrail';
import { useProfileStore } from '../store/useProfileStore';
import { supabase } from '../lib/supabase';
import { Account, accountLogin, nextBenefit, readAccount } from '../lib/lectorlab';

type Lesson = { text: string; question: string; choices: string[]; answer: number; why: string };
const title = {
  free: 'Plan gratuito',
  trial: 'Prueba de Premium',
  book: 'Premium con tu libro',
  subscription: 'LectorApp Premium',
};
const unavailable =
  'No se pudo comprobar el plan. Puedes seguir practicando mientras recuperamos la conexión.';
export default function Cuenta() {
  const owner = useTrail((s) => (s.ready ? s.owner : null));
  return owner ? <Portal key={owner} owner={owner} /> : <ActivityIndicator />;
}

function Portal({ owner }: { owner: string }) {
  const guest = owner === 'guest' || owner === 'local';
  const { width } = useWindowDimensions();
  const wide = width >= 860;
  const { paper, accent } = useAppearance();
  const reduced = useReduced();
  const [account, setAccount] = useState<Account | null>(null);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(!guest);
  const [message, setMessage] = useState('');
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [stage, setStage] = useState<'read' | 'question' | number>('read');
  const seq = useRef(0);
  const sending = useRef(false);
  const refresh = useCallback(
    async (note = '') => {
      if (guest) return;
      const token = ++seq.current;
      const current = () => token === seq.current && useTrail.getState().owner === owner;
      setBusy(true);
      try {
        const { data } = await supabase.auth.getSession();
        if (!current()) return;
        if (data.session?.user.id !== owner) throw Error('session');
        setEmail(data.session.user.email ?? '');
        const result = await supabase.rpc('lectorlab_account').single();
        if (!current()) return;
        const next = readAccount(result.data, owner);
        if (result.error || !next) throw Error();
        setAccount(next);
        if (next.origin === 'free') setLesson(null);
        setMessage(note);
        void useProfileStore.getState().refreshEntitlement();
      } catch {
        if (current()) {
          setAccount(null);
          setLesson(null);
          setMessage(unavailable);
        }
      } finally {
        if (current()) setBusy(false);
      }
    },
    [guest, owner],
  );
  useFocusEffect(
    useCallback(() => {
      accountLogin(false);
      void refresh();
      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'active' && !sending.current) void refresh();
      });
      return () => {
        ++seq.current;
        sub.remove();
      };
    }, [refresh]),
  );
  useEffect(() => {
    if (!account?.expires_at) return;
    const left = Date.parse(account.expires_at) - Date.now();
    // Client clocks can drift. Never loop on a stale clock or grant access from it.
    if (left <= 0) return;
    const timer = setTimeout(() => void refresh(), Math.min(left + 250, 2147483000));
    return () => clearTimeout(timer);
  }, [account, refresh]);
  const benefit = account && nextBenefit(account);
  async function activate() {
    if (!benefit || busy || sending.current) return;
    sending.current = true;
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc('activate_lectorlab', {
        p_source: benefit,
        p_expected_owner: owner,
      });
      if (useTrail.getState().owner !== owner) return;
      await refresh(
        error
          ? 'Actualiza la cuenta para confirmar la activación.'
          : data === 'activated'
            ? 'Premium activado. Ya puedes abrir el reto.'
            : data === 'already_active'
              ? 'Ya tienes acceso. Conservas cualquier beneficio pendiente.'
              : 'No se ha podido activar. Comprueba tu correo y tu plan.',
      );
    } catch {
      await refresh('Comprueba tu plan antes de intentarlo de nuevo.');
    } finally {
      sending.current = false;
    }
  }
  async function openLesson() {
    if (busy || sending.current) return;
    sending.current = true;
    setBusy(true);
    const token = ++seq.current;
    try {
      const { data, error } = await supabase.rpc('lectorlab_lesson');
      if (token !== seq.current || useTrail.getState().owner !== owner) return;
      if (error || !data?.text || !Array.isArray(data.choices)) {
        await refresh('Revisa tu acceso para abrir el reto.');
        return;
      }
      setMessage('');
      setStage('read');
      setLesson(data);
    } catch {
      if (token === seq.current) setMessage('No se pudo abrir el reto. Vuelve a intentarlo.');
    } finally {
      sending.current = false;
      if (token === seq.current) setBusy(false);
    }
  }
  function login(create: boolean) {
    accountLogin();
    router.push(create ? '/(auth)/register' : '/(auth)/login');
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingHorizontal: wide ? 44 : 20 }]}>
        <View style={u.between}>
          <Wordmark />
          <Link
            label={guest ? 'Ruta' : 'Perfil'}
            icon="arrow-back"
            run={() => router.replace(guest ? '/(tabs)/ruta' : '/(tabs)/perfil')}
          />
        </View>
        <Reveal
          reduced={reduced}
          style={{
            flexDirection: wide ? 'row' : 'column',
            gap: wide ? 44 : 22,
            alignItems: wide ? 'center' : 'stretch',
          }}
        >
          <View style={{ gap: 14, ...(wide ? { flex: 1 } : {}) }}>
            <View
              style={{ alignItems: 'center', justifyContent: 'center', height: wide ? 250 : 144 }}
            >
              <Image
                source={require('../assets/quests/coast-wide.jpg')}
                style={{
                  ...StyleSheet.absoluteFillObject,
                  width: '100%',
                  height: '100%',
                  borderRadius: 24,
                }}
                resizeMode="cover"
              />
              <Guide
                name="memo"
                size={wide ? 110 : 74}
                interactive
                mood={
                  lesson
                    ? stage === 'read'
                      ? 'read'
                      : stage === 'question'
                        ? 'think'
                        : stage === lesson.answer
                          ? 'success'
                          : 'retry'
                    : account && account.origin !== 'free'
                      ? 'success'
                      : 'idle'
                }
              />
            </View>
            <Text style={u.label}>LectorLab / LectorApp</Text>
            <Text accessibilityRole="header" style={u.h1}>
              {lesson ? 'Memo te guía' : guest ? 'Tu libro sigue aquí.' : 'Mi cuenta'}
            </Text>
            {lesson && (
              <Text style={u.body}>
                {stage === 'read'
                  ? 'Lee despacio. Después, te pediré que relaciones dos detalles sin mirar el texto.'
                  : stage === 'question'
                    ? 'Elige la explicación que mejor encaja con lo que recuerdas.'
                    : 'Una buena inferencia conecta dos pistas sin dar por seguro lo que aún desconocemos.'}
              </Text>
            )}
            {!lesson && (
              <Text style={u.body}>
                {guest
                  ? 'Si ya usas LectorApp, entra con tu cuenta habitual. Tu progreso y los beneficios de tu libro se reúnen aquí.'
                  : 'Consulta tu plan y retoma la práctica desde cualquiera de tus dispositivos.'}
              </Text>
            )}
            {!lesson && !!email && (
              <View style={u.row}>
                <Ionicons name="mail-outline" size={19} color={ink} />
                <Text selectable style={[u.note, { flexShrink: 1 }]}>
                  {email}
                </Text>
              </View>
            )}
          </View>
          <View style={[u.card, styles.box, wide && { flex: 1 }]}>
            {guest ? (
              <>
                <View style={u.between}>
                  <Text style={[u.h2, { flex: 1 }]}>Cuenta LectorLab</Text>
                </View>
                <Text style={u.body}>
                  ¿Compraste Después de leer? Usa el mismo correo que indicaste al pagar.
                </Text>
                <Button label="Iniciar sesión" run={() => login(false)} />
                <Button label="Crear una cuenta" secondary run={() => login(true)} />
                <Link label="Seguir como invitado" run={() => router.replace('/(tabs)/ruta')} />
              </>
            ) : (
              <>
                {!!message && (
                  <Text accessibilityLiveRegion="polite" style={u.note}>
                    {message}
                  </Text>
                )}
                {busy && (
                  <ActivityIndicator accessibilityLabel="Comprobando tu cuenta" color={accent} />
                )}
                {account && lesson ? (
                  <Reveal reduced={reduced} key={String(stage)} style={{ gap: 14 }}>
                    <Text style={u.label}>Reto Premium · Inferencia</Text>
                    <Text style={u.h2}>La biblioteca de Mara</Text>
                    {stage === 'read' ? (
                      <>
                        <Text style={u.body}>{lesson.text}</Text>
                        <Button label="Responder sin mirar" run={() => setStage('question')} />
                      </>
                    ) : (
                      <>
                        <Text style={u.body}>{lesson.question}</Text>
                        {stage === 'question' ? (
                          lesson.choices.map((choice, i) => (
                            <Button key={i} label={choice} secondary run={() => setStage(i)} />
                          ))
                        ) : (
                          <>
                            <Text style={styles.bold}>
                              {stage === lesson.answer
                                ? 'Has unido las dos pistas.'
                                : 'Fíjate en lo que se mojó.'}
                            </Text>
                            <Text style={u.body}>{lesson.why}</Text>
                            <Link label="Volver a leer" run={() => setStage('read')} />
                          </>
                        )}
                      </>
                    )}
                    <Link label="Volver a mi plan" run={() => setLesson(null)} />
                  </Reveal>
                ) : account ? (
                  <>
                    <View style={u.between}>
                      <Text style={[u.h2, { flex: 1 }]}>{title[account.origin]}</Text>
                    </View>
                    {!!account.expires_at && (
                      <Text style={u.body}>
                        Acceso hasta el{' '}
                        {new Date(account.expires_at).toLocaleString('es-ES', {
                          dateStyle: 'long',
                          timeStyle: 'short',
                        })}
                        .
                      </Text>
                    )}
                    {account.origin === 'free' && (
                      <Text style={u.body}>
                        Sigue tu ruta, practica y conserva tus recompensas.
                      </Text>
                    )}
                    {!account.verified ? (
                      <Text style={u.note}>Confirma tu correo para comprobar tus beneficios.</Text>
                    ) : account.book_available && account.origin !== 'free' ? (
                      <Text style={u.body}>
                        Tienes 30 días de Después de leer pendientes. Podrás activarlos aquí cuando
                        termine tu acceso actual.
                      </Text>
                    ) : benefit ? (
                      <View style={styles.offer}>
                        <Text style={styles.bold}>
                          {benefit === 'book'
                            ? 'Después de leer · 30 días incluidos'
                            : 'Prueba Premium durante 7 días'}
                        </Text>
                        <Text style={u.note}>
                          Empieza al activar. Sin tarjeta ni renovación automática.
                        </Text>
                        <Button
                          label={benefit === 'book' ? 'Activar mis 30 días' : 'Empezar mis 7 días'}
                          run={activate}
                          disabled={busy}
                        />
                      </View>
                    ) : account.origin === 'free' ? (
                      <Text style={u.note}>
                        Si compraste el libro, comprueba que usaste este correo al pagar y actualiza
                        tu cuenta.
                      </Text>
                    ) : null}
                    {(account.origin === 'book' || account.origin === 'trial') && (
                      <Text style={u.note}>
                        Tu acceso termina sin cargos. Conservas tus textos, tu progreso y tus
                        premios.
                      </Text>
                    )}
                    {account.origin !== 'free' && (
                      <Button
                        label="Abrir reto Premium"
                        icon="book-outline"
                        run={openLesson}
                        disabled={busy}
                      />
                    )}
                  </>
                ) : null}
                {!lesson && (
                  <>
                    <Button
                      label="Ir al entrenamiento"
                      secondary={!!benefit || account?.origin !== 'free'}
                      run={() => router.push('/entrenamiento')}
                    />
                    <Link
                      label="Actualizar mi cuenta"
                      icon="refresh-outline"
                      run={() => {
                        if (!busy) void refresh();
                      }}
                    />
                  </>
                )}
              </>
            )}
          </View>
        </Reveal>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    maxWidth: 1040,
    alignSelf: 'center',
    paddingTop: 16,
    paddingBottom: 60,
    gap: 26,
  },
  box: { padding: 22, borderRadius: 24, gap: 16 },
  offer: { padding: 14, gap: 12, borderRadius: 16, backgroundColor: '#F3F0DE' },
  bold: { fontFamily: font.bodyBold, fontSize: 17, lineHeight: 24, color: ink },
});
