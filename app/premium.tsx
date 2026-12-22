import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Image,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon as Ionicons } from '../components/ui/Icon';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { plansPilot } from '../lib/learningPlan';
import { Wordmark } from '../components/quests/Guide';
import {
  Button,
  Link,
  Reveal,
  choiceProps,
  font,
  ink,
  u,
  useReduced,
  type Icon,
} from '../components/quests/ui';
import { useAppearance } from '../components/quests/useAppearance';
import { useTrail } from '../store/useTrail';
import { supabase } from '../lib/supabase';
import { readAccount, type Account } from '../lib/lectorlab';
import { accountAction, preview, testCheckoutUrl, type Period } from '../lib/subscriptionPreview';

const benefits: [Icon, string, string][] = plansPilot
  ? [
      [
        'compass-outline',
        'Las seis series completas',
        '48 episodios, 24 retos de dominio y cuatro misterios extra con Memo.',
      ],
      [
        'timer-outline',
        'Una sesión a tu medida',
        'Elige un objetivo y 5, 10 o 15 minutos. Tu sesión prioriza los repasos pendientes y los detalles que más te cuestan.',
      ],
      [
        'pulse-outline',
        'Descubre qué recuerdas',
        'Compara tus resultados según los días entre repasos y ajusta la dificultad.',
      ],
      [
        'chatbubbles-outline',
        'Tutor con IA y práctica sin anuncios',
        'Hasta 10 consultas al día. El cupo se renueva a las 00:00 UTC.',
      ],
    ]
  : [
      [
        'book-outline',
        'Cuatro misterios con Memo',
        'Lee una escena, oculta el texto y resuelve el caso con las pistas que recuerdas.',
      ],
      [
        'bulb-outline',
        'Entiende cada respuesta',
        'Memo te muestra qué detalles apoyan la solución y por qué importan.',
      ],
      [
        'bookmark-outline',
        'Retoma el siguiente caso',
        'Cambia de dispositivo sin perder tu primer resultado. Practica sin promociones.',
      ],
    ];

export default function Premium() {
  const owner = useTrail((s) => (s.ready ? s.owner : null));
  return owner ? <Plans key={owner} owner={owner} /> : <ActivityIndicator />;
}

function Plans({ owner }: { owner: string }) {
  const guest = owner === 'local' || owner === 'guest';
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(!guest);
  const [period, select] = useState<Period>('monthly');
  const [details, expand] = useState(false);
  const { accent, tint, paper } = useAppearance();
  const reduced = useReduced();
  const { width } = useWindowDimensions();
  const wide = width >= 890;
  const plan = preview(period);
  const active = account && account.origin !== 'free';
  const sandbox = Platform.OS === 'web' && process.env.EXPO_PUBLIC_LECTORLAB_CHECKOUT === 'test';
  const { ensayo } = useLocalSearchParams<{ ensayo?: string }>();
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<'blocked' | 'retry' | null>(null);
  const launching = React.useRef(false);
  const goToAccount = () => router.replace('/cuenta');
  useFocusEffect(
    useCallback(() => {
      if (guest) return;
      let version = 0;
      let timer: ReturnType<typeof setTimeout> | undefined;
      async function check(retry = 0) {
        clearTimeout(timer);
        const current = ++version;
        const valid = () => current === version && useTrail.getState().owner === owner;
        if (!retry) setLoading(true);
        let next: Account | null = null;
        try {
          const { data, error } = await supabase.rpc('lectorlab_account').single();
          if (!error) next = readAccount(data, owner);
        } catch {
          // A redirect never grants access. Only the authenticated RPC can confirm it.
        }
        if (!valid()) return;
        setAccount(next);
        setLoading(false);
        if (sandbox && ensayo === 'fin' && next?.origin === 'free' && retry < 4) {
          timer = setTimeout(() => void check(retry + 1), 1500 * 2 ** retry);
        }
      }
      void check();
      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'active') void check();
      });
      return () => {
        version++;
        clearTimeout(timer);
        sub.remove();
      };
    }, [guest, owner, sandbox, ensayo]),
  );

  async function beginTest() {
    if (
      !sandbox ||
      loading ||
      launching.current ||
      !account?.verified ||
      active ||
      account.book_available
    )
      return;
    launching.current = true;
    setPending(true);
    setProblem(null);
    try {
      const { data, error } = await supabase.functions.invoke('lectorlab-checkout', {
        body: { owner, period },
      });
      if (owner !== useTrail.getState().owner || !launching.current) return;
      if (error?.context?.status === 409) {
        setProblem('blocked');
        return;
      }
      const destination = testCheckoutUrl(data?.url);
      if (error || !destination) throw Error();
      window.location.assign(destination);
    } catch {
      setProblem('retry');
    } finally {
      launching.current = false;
      setPending(false);
    }
  }
  useFocusEffect(
    useCallback(() => {
      setPending(false);
      return () => {
        launching.current = false;
      };
    }, []),
  );
  const header = (
    <View style={{ gap: 16 }}>
      <Image
        source={require('../assets/quests/practice.jpg')}
        resizeMode="cover"
        style={[s.scene, { height: wide ? 172 : Math.min(174, Math.round(width * 0.3)) }]}
        accessible={false}
      />
      <View style={{ gap: 8 }}>
        <View style={u.row}>
          <Ionicons name="sparkles" size={16} color="#A64622" />
          <Text style={u.label}>LectorApp Premium</Text>
        </View>
        <Text accessibilityRole="header" style={[u.h1, wide ? s.headline : s.smallHeadline]}>
          {plansPilot ? 'Entrena a tu ritmo' : '¿Qué recuerdas al cerrar el libro?'}
        </Text>
      </View>
    </View>
  );
  const features = (
    <View style={{ gap: 17 }}>
      {plansPilot && (
        <View style={{ backgroundColor: tint, padding: 16, borderRadius: 18, gap: 6 }}>
          <Text style={[u.label, { color: accent }]}>Siempre gratis</Text>
          <Text style={u.body}>
            Reto diario de 5 minutos y otros 5 al alcanzar 10 XP en la ruta. Ejercicios libres,
            diagnóstico semanal y repasos. Una serie completa y el primer tramo de las demás.
          </Text>
          <Text style={u.note}>
            18 episodios y 9 retos. Conservas tus textos, XP, monedas y premios. Solo verás
            promociones de LectorLab al acabar la sesión.
          </Text>
        </View>
      )}
      {plansPilot && <Text style={u.h2}>Premium añade</Text>}
      {benefits.map(([icon, title, description]) => (
        <View key={title} style={s.feature}>
          <View style={[s.icon, { backgroundColor: tint }]}>
            <Ionicons name={icon} size={21} color={accent} />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={s.strong}>{title}</Text>
            <Text style={u.note}>{description}</Text>
          </View>
        </View>
      ))}
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <ScrollView
        contentContainerStyle={[s.wrap, { paddingHorizontal: wide ? 40 : width < 360 ? 12 : 18 }]}
      >
        <View style={u.between}>
          <Wordmark />
          <Link icon="arrow-back" label="Mi cuenta" run={goToAccount} />
        </View>
        <Reveal
          reduced={reduced}
          style={{
            flexDirection: wide ? 'row' : 'column',
            gap: wide ? 56 : 20,
            alignItems: wide ? 'flex-start' : 'stretch',
          }}
        >
          <View style={[wide && s.column, { gap: 24 }]}>
            {header}
            {(wide || plansPilot) && features}
          </View>
          <View
            style={[
              u.card,
              s.panel,
              wide && s.column,
              wide && { padding: 28 },
              width < 360 && { padding: 12 },
            ]}
          >
            <View style={{ gap: 6 }}>
              <Text style={u.h2}>Elige tu plan</Text>
              <Text style={u.note}>
                {sandbox
                  ? 'IVA incluido · Simulación en Stripe. Sin cobros reales.'
                  : 'Precios de ejemplo con IVA incluido. Las compras aún están desactivadas.'}
              </Text>
            </View>
            <View style={{ gap: 10 }}>
              {(['monthly', 'yearly'] as const).map((id) => {
                const option = preview(id);
                const selected = period === id;
                const annual = id === 'yearly';
                const note = annual
                  ? 'Equivale a ' + option.equivalent + ' al mes'
                  : 'Un pago cada mes';
                return (
                  <Pressable
                    key={id}
                    {...choiceProps(selected)}
                    accessibilityLabel={
                      option.title + ', ' + option.price + ' al ' + option.period + '. ' + note
                    }
                    disabled={pending}
                    onPress={() => {
                      select(id);
                      setProblem(null);
                    }}
                    style={({ pressed }) => [
                      s.option,
                      {
                        borderColor: selected ? accent : '#DBDFD7',
                        backgroundColor: selected ? tint : '#FFFFFF',
                        opacity: pressed ? 0.77 : 1,
                      },
                    ]}
                  >
                    <View style={u.between}>
                      <View style={[u.row, { flexShrink: 1, gap: width < 360 ? 5 : 9 }]}>
                        <Ionicons
                          name={selected ? 'radio-button-on' : 'radio-button-off'}
                          size={21}
                          color={selected ? accent : '#667871'}
                        />
                        <Text style={s.strong}>{option.title}</Text>
                      </View>
                      <Text style={s.price}>
                        {option.price}
                        <Text style={s.unit}> / {option.period}</Text>
                      </Text>
                    </View>
                    <Text style={[u.note, { marginLeft: 30 }]}>{note}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View accessibilityLiveRegion="polite">
              <Reveal key={period} reduced={reduced} style={{ gap: 8 }}>
                <View style={u.between}>
                  <Text style={s.strong}>Total en 12 meses</Text>
                  <Text style={s.strong}>{plan.twelveMonths}</Text>
                </View>
                <Text style={s.saving}>
                  {period === 'yearly'
                    ? 'Ahorras ' + plan.saving + ' frente a 12 pagos mensuales.'
                    : 'Con el plan anual ahorrarías ' + plan.saving + '.'}
                </Text>
              </Reveal>
            </View>
            <View style={s.rule} />
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: details }}
              onPress={() => expand(!details)}
              style={[u.between, { minHeight: 46 }]}
            >
              <Text style={[s.strong, { flex: 1 }]}>¿Cómo sería el cobro?</Text>
              <Ionicons name={details ? 'chevron-up' : 'chevron-down'} size={20} color={ink} />
            </Pressable>
            {details && (
              <Reveal reduced={reduced} style={{ gap: 8 }}>
                <Text style={u.note} accessibilityLiveRegion="polite">
                  {period === 'yearly'
                    ? 'Pagarías ' +
                      plan.price +
                      ' en un único cobro anual. El importe mensual solo sirve para comparar.'
                    : 'Pagarías ' +
                      plan.price +
                      ' cada mes mientras mantengas la suscripción.'}{' '}
                  Seleccionar una opción aquí no genera ningún cargo.
                </Text>
                <Text style={u.note}>
                  La prueba y los días incluidos con el libro terminan sin renovación automática.
                </Text>
              </Reveal>
            )}
            {loading ? (
              <ActivityIndicator accessibilityLabel="Consultando beneficios" color={accent} />
            ) : (
              <>
                {!!active && (
                  <Text style={u.note}>
                    Ya tienes Premium
                    {account.expires_at
                      ? ' hasta el ' + new Date(account.expires_at).toLocaleDateString('es-ES')
                      : ''}
                    . Puedes seguir practicando.
                  </Text>
                )}
                {!guest && !account && (
                  <Text style={u.note}>
                    No se pudo verificar tu plan. Vuelve a Mi cuenta para intentarlo.
                  </Text>
                )}
                {sandbox && ensayo === 'fin' && account?.origin === 'free' && (
                  <Text accessibilityLiveRegion="polite" style={u.note}>
                    La confirmación de Stripe puede tardar unos segundos. Si tu plan sigue igual,
                    compruébalo en Mi cuenta antes de volver a intentarlo.
                  </Text>
                )}
                {sandbox && account?.verified && !active && !account.book_available && (
                  <>
                    <Button
                      label={
                        pending ? 'Abriendo Stripe…' : 'Probar pago ' + plan.title.toLowerCase()
                      }
                      run={beginTest}
                      disabled={pending}
                      icon="open-outline"
                    />
                    <Text style={u.note}>
                      Solo para cuentas de prueba autorizadas. Usa datos ficticios. El acceso de
                      ensayo no consume tus 7 días.
                    </Text>
                    {problem && (
                      <Text accessibilityRole="alert" style={s.saving}>
                        {problem === 'blocked'
                          ? 'Este plan no está disponible ahora. Si ya abriste el otro plan, vuelve a él o espera a que termine la reserva de una hora. También puedes comprobar tu acceso en Mi cuenta.'
                          : 'No se pudo conectar con Stripe. Comprueba tu conexión e inténtalo de nuevo.'}
                      </Text>
                    )}
                  </>
                )}
                <Button
                  secondary={sandbox && !!account?.verified && !active && !account.book_available}
                  label={
                    account?.origin === 'subscription'
                      ? 'Mi suscripción'
                      : accountAction(account, guest)
                  }
                  run={
                    account?.origin === 'subscription'
                      ? () => router.replace('/suscripcion')
                      : goToAccount
                  }
                  icon={account?.book_available ? 'book-outline' : 'arrow-forward'}
                />
              </>
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => router.replace('/(tabs)/ruta')}
              style={s.exit}
            >
              <Text style={s.exitLabel}>
                {active ? 'Seguir practicando' : 'Seguir con mi ruta'}
              </Text>
            </Pressable>
          </View>
          {!wide && !plansPilot && features}
        </Reveal>
        {!plansPilot && (
          <Text style={[u.note, { textAlign: 'center' }]}>
            Con el plan gratuito conservas tu ruta, tus textos, tus monedas y todos los premios que
            has ganado.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: {
    width: '100%',
    maxWidth: 1110,
    alignSelf: 'center',
    paddingTop: 14,
    paddingBottom: 46,
    gap: 22,
  },
  scene: { width: '100%', borderRadius: 22 },
  headline: { fontSize: 43, lineHeight: 48, letterSpacing: -1.55 },
  smallHeadline: { fontSize: 30, lineHeight: 35, letterSpacing: -0.95 },
  column: { flex: 1, minWidth: 0 },
  feature: { flexDirection: 'row', gap: 13, alignItems: 'flex-start' },
  icon: { alignItems: 'center', justifyContent: 'center', width: 40, height: 40, borderRadius: 14 },
  panel: { gap: 14, borderRadius: 24 },
  option: { paddingHorizontal: 13, paddingVertical: 13, borderWidth: 2, borderRadius: 16, gap: 4 },
  strong: { fontFamily: font.bodyBold, color: ink, fontSize: 16, lineHeight: 22 },
  price: { fontFamily: font.bodyBold, color: ink, fontSize: 19, letterSpacing: -0.6 },
  unit: { fontFamily: font.bodyLight, color: ink, fontSize: 13 },
  saving: { fontFamily: font.body, color: '#913C1C', fontSize: 14, lineHeight: 20 },
  rule: { height: 1, backgroundColor: '#DFE4DD' },
  exit: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  exitLabel: { fontFamily: font.headingBold, color: ink, fontSize: 15 },
});
