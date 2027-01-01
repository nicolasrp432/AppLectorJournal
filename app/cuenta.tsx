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
import { Icon as Ionicons } from '../components/ui/Icon';
import { Wordmark, Guide } from '../components/quests/Guide';
import { Button, Link, Reveal, font, ink, u, useReduced } from '../components/quests/ui';
import { useAppearance } from '../components/quests/useAppearance';
import { useTrail } from '../store/useTrail';
import { useProfileStore } from '../store/useProfileStore';
import { supabase } from '../lib/supabase';
import { Account, accountLogin, nextBenefit, readAccount } from '../lib/lectorlab';

type Lesson = {
  id: number;
  title: string;
  skill: string;
  text: string;
  question: string;
  choices: string[];
  hits: number;
  total: number;
  completed: number;
};
type Review = {
  correct: boolean;
  first: boolean;
  first_correct: boolean;
  solution: string;
  why: string;
  following: number | null;
  completed: number;
  hits: number;
};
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
  const [checkingPurchase, setCheckingPurchase] = useState(false);
  const [busy, setBusy] = useState(!guest);
  const [message, setMessage] = useState('');
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [stage, setStage] = useState<'read' | 'question' | Review>('read');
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
  const missingPurchase = account?.origin === 'free' && !account.book_available;
  const resolving = missingPurchase && checkingPurchase;
  async function activate() {
    if (!benefit || busy || sending.current || (resolving && benefit === 'trial')) return;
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
            ? 'Premium activado. Ya puedes abrir el primer caso.'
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
  async function openLesson(id?: number) {
    if (busy || sending.current) return;
    sending.current = true;
    setBusy(true);
    const token = ++seq.current;
    try {
      const { data, error } = await supabase.rpc('lectorlab_case', {
        p_expected_owner: owner,
        p_case: id ?? null,
      });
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
  async function answer(choice: number) {
    if (!lesson || stage !== 'question' || sending.current || busy) return;
    const token = ++seq.current;
    sending.current = true;
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc('lectorlab_answer', {
        p_expected_owner: owner,
        p_case: lesson.id,
        p_choice: choice,
      });
      if (token !== seq.current || useTrail.getState().owner !== owner) return;
      if (error) throw Error();
      if (!data) {
        await refresh('Tu acceso ha cambiado. Revisa tu plan.');
        return;
      }
      setMessage('');
      setLesson({ ...lesson, completed: data.completed, hits: data.hits });
      setStage(data);
    } catch {
      if (token === seq.current)
        setMessage(
          'No he podido confirmar tu respuesta. Vuelve a intentarlo. Solo cuenta el primer intento.',
        );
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
                        : stage.correct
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
                  ? 'Lee a tu ritmo. Después te pediré que respondas sin mirar el texto.'
                  : stage === 'question'
                    ? 'Elige la explicación que mejor encaja con lo que recuerdas.'
                    : 'Si repites el caso, puedes cambiar tu respuesta. Tu primera elección queda guardada.'}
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
                <Link
                  label="Comparar planes Premium"
                  icon="sparkles-outline"
                  run={() => router.push('/premium')}
                />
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
                    <Text style={u.label}>
                      Caso {lesson.id} de {lesson.total} · {lesson.skill}
                    </Text>
                    <Text accessibilityRole="header" style={u.h2}>
                      {lesson.title}
                    </Text>
                    {stage === 'read' ? (
                      <>
                        <Text style={u.body}>{lesson.text}</Text>
                        <Button
                          disabled={busy}
                          label="Responder sin mirar"
                          run={() => setStage('question')}
                        />
                        <Text style={u.note}>
                          {lesson.completed} de {lesson.total} casos resueltos · {lesson.hits}{' '}
                          {lesson.hits === 1 ? 'acierto' : 'aciertos'} al primer intento
                        </Text>
                      </>
                    ) : stage === 'question' ? (
                      <>
                        <Text style={u.body}>{lesson.question}</Text>
                        {lesson.choices.map((choice, i) => (
                          <Button
                            key={i}
                            label={choice}
                            secondary
                            disabled={busy}
                            run={() => void answer(i)}
                          />
                        ))}
                      </>
                    ) : (
                      <>
                        <Text style={styles.bold}>
                          {stage.correct
                            ? 'Has unido las pistas.'
                            : 'La respuesta era «' + stage.solution + '»'}
                        </Text>
                        <Text style={u.body}>{stage.why}</Text>
                        <View style={styles.offer}>
                          <Text style={styles.bold}>
                            {stage.hits} de {stage.completed} al primer intento
                          </Text>
                          <Text style={u.note}>
                            {!stage.first
                              ? 'Al repetir conservas el primer resultado.'
                              : stage.following
                                ? 'Tu respuesta se ha guardado.'
                                : 'Has completado los cuatro casos de Memo.'}
                          </Text>
                        </View>
                        {stage.following !== null ? (
                          <Button
                            disabled={busy}
                            label="Siguiente caso"
                            run={() => void openLesson(stage.following ?? undefined)}
                          />
                        ) : (
                          <Button
                            label="Ir al entrenamiento"
                            run={() => router.push('/entrenamiento')}
                          />
                        )}
                        {stage.following === null && (
                          <Button
                            secondary
                            disabled={busy}
                            label="Repetir otro caso"
                            run={() => void openLesson((lesson.id % lesson.total) + 1)}
                          />
                        )}
                        <Link label="Volver a leer" run={() => setStage('read')} />
                      </>
                    )}
                    {!busy && <Link label="Volver a mi plan" run={() => setLesson(null)} />}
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
                    {missingPurchase && account.verified && (
                      <View style={styles.offer}>
                        <Text style={styles.bold}>¿Compraste Después de leer?</Text>
                        <Text style={u.note}>
                          Usa el correo de compra. Si pagaste con otro, responde al correo del pack
                          indicando el de esta cuenta. No necesitas la prueba de 7 días.
                        </Text>
                        {resolving && (
                          <Text style={u.body} accessibilityLiveRegion="polite">
                            {busy ? 'Buscando tu compra…' :
                              'No aparece la compra. Abre «Abrir mi pack» y comprueba de nuevo. No vuelvas a pagar.'}
                          </Text>
                        )}
                        <Button
                          label={resolving ? 'Volver a comprobar mi compra' : 'Comprobar mi compra'}
                          disabled={busy}
                          run={() => {
                            setCheckingPurchase(true);
                            void refresh();
                          }}
                        />
                        {resolving && (
                          <Link label="Volver a mis opciones" run={() => setCheckingPurchase(false)} />
                        )}
                      </View>
                    )}
                    {!account.verified ? (
                      <Text style={u.note}>Confirma el correo que usaste al pagar y pulsa «Actualizar mi cuenta».</Text>
                    ) : account.book_available && account.origin !== 'free' ? (
                      <Text style={u.body}>
                        Tienes un acceso Premium de tu compra en LectorLab pendiente. Podrás activarlo
                        aquí cuando termine tu acceso actual.
                      </Text>
                    ) : benefit && !resolving ? (
                      <View style={styles.offer}>
                        <Text style={styles.bold}>
                          {benefit === 'book'
                            ? 'LectorApp Premium · incluido en tu compra'
                            : 'Prueba Premium durante 7 días'}
                        </Text>
                        <Text style={u.note}>
                          {benefit === 'book'
                            ? 'Al activarlo empieza tu plazo. Verás «Premium con tu libro» y la fecha de fin. Sin cargos ni renovación automática.'
                            : 'Cuatro casos para practicar memoria, atención e inferencia con Memo. Sin tarjeta ni renovación automática.'}
                        </Text>
                        <Button
                          label={benefit === 'book' ? 'Activar mi Premium' : 'Empezar mis 7 días'}
                          run={activate}
                          disabled={busy}
                        />
                      </View>
                    ) : null}
                    {(account.origin === 'book' || account.origin === 'trial') && (
                      <Text style={u.note}>
                        Tu acceso termina sin cargos. Conservas tus textos, tu progreso y tus
                        premios.
                      </Text>
                    )}
                    {account.origin !== 'free' && (
                      <Button
                        label="Resolver los casos de Memo"
                        icon="book-outline"
                        run={() => void openLesson()}
                        disabled={busy}
                      />
                    )}
                  </>
                ) : null}
                {!lesson && (
                  <>
                    {account?.verified && (
                      <Button
                        label="Abrir mi Academia"
                        secondary
                        run={() => router.push('/aula?vista=formacion')}
                      />
                    )}
                    <Link
                      label="Mi suscripción"
                      icon="card-outline"
                      run={() => router.push('/suscripcion')}
                    />
                    {!resolving && !account?.book_available && <Link
                      label="Comparar planes Premium"
                      icon="sparkles-outline"
                      run={() => router.push('/premium')}
                    />}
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
