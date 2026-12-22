import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Icon as Ionicons } from '../components/ui/Icon';
import { Wordmark, Guide } from '../components/quests/Guide';
import {
  Button,
  Link,
  Reveal,
  font,
  ink,
  teal,
  u,
  useReduced,
  type Icon,
} from '../components/quests/ui';
import { useAppearance } from '../components/quests/useAppearance';
import { useTrail } from '../store/useTrail';
import { useProfileStore } from '../store/useProfileStore';
import { supabase } from '../lib/supabase';
import { readAccount, type Account } from '../lib/lectorlab';
import { euro, preview } from '../lib/subscriptionPreview';
import {
  archived,
  displayDate,
  membershipDetails,
  stripeDestination,
  type Membership,
  type Invoice,
  type BillingAction,
} from '../lib/subscriptionManagement';

const sandbox = Platform.OS === 'web' && process.env.EXPO_PUBLIC_LECTORLAB_CHECKOUT === 'test';
const status = { paid: 'Pagada', open: 'Pendiente', void: 'Anulada', uncollectible: 'Sin cobrar' };
function Action({
  icon,
  title,
  note,
  run,
  disabled = false,
  danger = false,
  open,
}: {
  icon: Icon;
  title: string;
  note?: string;
  run: () => void;
  disabled?: boolean;
  danger?: boolean;
  open?: boolean;
}) {
  const { tint, accent } = useAppearance();
  const color = danger ? '#963E24' : accent;
  return (
    <Pressable
      onPress={run}
      accessibilityRole="button"
      disabled={disabled}
      accessibilityState={{ disabled, ...(open === undefined ? {} : { expanded: open }) }}
      style={({ pressed }) => [u.row, s.action, { opacity: pressed ? 0.55 : disabled ? 0.6 : 1 }]}
    >
      <View style={[s.icon, { backgroundColor: danger ? '#FBEAE4' : tint }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[s.title, danger && { color }]}>{title}</Text>
        {!!note && <Text style={u.note}>{note}</Text>}
      </View>
      <Ionicons
        name={open === undefined ? 'arrow-up-outline' : open ? 'chevron-up' : 'chevron-down'}
        size={18}
        color={color}
        style={open === undefined ? { transform: [{ rotate: '45deg' }] } : undefined}
      />
    </Pressable>
  );
}

export default function Subscription() {
  const owner = useTrail((x) => (x.ready ? x.owner : null));
  return owner ? <Screen key={owner} owner={owner} /> : <ActivityIndicator />;
}

function Screen({ owner }: { owner: string }) {
  const guest = owner === 'guest' || owner === 'local';
  const { regreso } = useLocalSearchParams<{ regreso?: string }>();
  const { width } = useWindowDimensions(),
    wide = width >= 860;
  const { accent, paper } = useAppearance(),
    reduced = useReduced();
  const [account, setAccount] = useState<Account | null>(null);
  const [plans, setPlans] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(!guest);
  const [error, setError] = useState('');
  const [opening, setOpening] = useState<BillingAction | null>(null);
  const [history, setHistory] = useState<{ ref: string; invoices: Invoice[] } | null>(null);
  const [version, refresh] = useState(0);
  const mounted = useRef(false),
    locked = useRef(false),
    epoch = useRef(0);
  const valid = useCallback(
    (id: number) => mounted.current && epoch.current === id && owner === useTrail.getState().owner,
    [owner],
  );
  useFocusEffect(
    useCallback(() => {
      if (guest) return;
      mounted.current = true;
      let timer: ReturnType<typeof setTimeout> | undefined;
      async function load(attempt = 0) {
        clearTimeout(timer);
        const id = ++epoch.current;
        if (!attempt) {
          setLoading(true);
          setError('');
          setHistory(null);
          locked.current = false;
          setOpening(null);
        }
        try {
          const [a, remote] = await Promise.all([
            supabase.rpc('lectorlab_account').single(),
            sandbox
              ? supabase.functions.invoke('lectorlab-portal', {
                  body: { action: 'summary', owner },
                })
              : null,
          ]);
          if (!valid(id)) return;
          const viewer = readAccount(a.data, owner);
          if (a.error || !viewer) throw Error();
          setAccount(viewer);
          void useProfileStore.getState().refreshEntitlement();
          if (sandbox && (remote?.error || !Array.isArray(remote?.data?.plans))) {
            setPlans([]);
            setError(
              'No se pudo consultar la facturación de Stripe. Actualiza para volver a intentarlo.',
            );
            return;
          }
          const next: Membership[] = remote?.data?.plans ?? [];
          setPlans(next);
          if (
            attempt < 3 &&
            (next.some((p) => p.syncing) ||
              (regreso === 'stripe' && version === 0 && attempt === 0))
          ) {
            timer = setTimeout(
              () => {
                if (valid(id) && !locked.current) void load(attempt + 1);
              },
              2000 * (attempt + 1),
            );
          }
        } catch {
          if (valid(id)) {
            setAccount(null);
            setPlans([]);
            setError('No pudimos comprobar tu suscripción. Inténtalo otra vez.');
          }
        } finally {
          if (valid(id)) setLoading(false);
        }
      }
      void load();
      const listener = AppState.addEventListener('change', (state) => {
        if (state === 'active') void load();
      });
      return () => {
        epoch.current++;
        mounted.current = false;
        listener.remove();
        clearTimeout(timer);
      };
    }, [owner, guest, version, regreso, valid]),
  );
  const plan = plans.find((p) => !archived(p));
  const details = account ? membershipDetails(account, plan) : null;
  const price = plan ? preview(plan.period) : null;
  const disabled = !!opening || loading;
  async function execute(action: BillingAction, target: Membership) {
    if (!sandbox || locked.current || !mounted.current || owner !== useTrail.getState().owner)
      return;
    if (action === 'invoices' && history?.ref === target.ref) {
      setHistory(null);
      return;
    }
    locked.current = true;
    const id = ++epoch.current;
    setOpening(action);
    setError('');
    try {
      const { data, error: err } = await supabase.functions.invoke('lectorlab-portal', {
        body: { owner, ref: target.ref, action },
      });
      if (!valid(id)) return;
      if (err) throw Error();
      if (action === 'invoices' && Array.isArray(data?.invoices)) {
        setHistory({ ref: target.ref, invoices: data.invoices });
        return;
      }
      const url = stripeDestination(data?.url, 'portal');
      if (!url) throw Error();
      window.location.assign(url);
    } catch {
      if (valid(id))
        setError(
          'No pudimos abrir la gestión de Stripe. Actualiza tu plan antes de intentarlo de nuevo.',
        );
    } finally {
      if (valid(id)) {
        locked.current = false;
        setOpening(null);
      }
    }
  }
  const login = () => router.push('/cuenta');
  const compare = () => router.push('/premium');
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <ScrollView
        contentContainerStyle={[s.wrap, { paddingHorizontal: wide ? 36 : width < 360 ? 12 : 19 }]}
      >
        <View style={u.between}>
          <Wordmark />
          <Link icon="arrow-back" label="Perfil" run={() => router.navigate('/(tabs)/perfil')} />
        </View>
        <View style={{ gap: 6 }}>
          <Text accessibilityRole="header" style={[u.h1, { fontSize: wide ? 40 : 32 }]}>
            Mi suscripción
          </Text>
          {sandbox && <Text style={u.label}>Entorno de prueba · Sin cargos reales</Text>}
        </View>
        {loading ? (
          <ActivityIndicator accessibilityLabel="Consultando tu plan" color={accent} />
        ) : (
          <>
            {!!error && (
              <Text accessibilityRole="alert" style={[u.body, { color: '#963E24' }]}>
                {error}
              </Text>
            )}
            {opening && (
              <Text accessibilityLiveRegion="polite" style={u.note}>
                {opening === 'invoices' ? 'Consultando facturas…' : 'Abriendo Stripe…'}
              </Text>
            )}
            {(guest || details) && (
              <Reveal
                reduced={reduced}
                style={{
                  flexDirection: wide ? 'row' : 'column',
                  alignItems: wide ? 'flex-start' : 'stretch',
                  gap: wide ? 28 : 18,
                }}
              >
                <View style={[wide && { flex: 1 }, s.pass]}>
                  <Image
                    source={require('../assets/quests/coast-wide.jpg')}
                    style={{ width: '100%', height: wide ? 162 : 112 }}
                    resizeMode="cover"
                    accessible={false}
                  />
                  <View style={{ padding: 21, gap: 12 }}>
                    <View style={u.between}>
                      <Text style={[u.label, { color: '#F4CC8C' }]}>Tu plan</Text>
                      <View style={{ marginTop: -54 }}>
                        <Guide name="memo" size={76} still={reduced} mood="read" />
                      </View>
                    </View>
                    <Text style={[u.h2, s.light]}>{guest ? 'Modo invitado' : details?.title}</Text>
                    {price && (
                      <Text style={[s.title, s.light]}>
                        {price.price} / {price.period} · IVA incluido
                      </Text>
                    )}
                    <Text style={[u.body, s.light]}>
                      {guest
                        ? 'Inicia sesión para consultar tu plan y tus facturas.'
                        : details?.note}
                    </Text>
                    {account && account.origin !== 'free' && (
                      <View style={u.row}>
                        <Ionicons name="checkmark-circle" size={18} color="#BAE2C2" />
                        <Text style={[u.note, s.light]}>Sin anuncios</Text>
                      </View>
                    )}
                  </View>
                </View>
                <View style={[wide && { flex: 1.16 }, { gap: 16 }]}>
                  {guest ? (
                    <Button label="Entrar en mi cuenta" run={login} />
                  ) : plan ? (
                    <View style={u.card}>
                      <Text style={u.h2}>Gestionar plan</Text>
                      {details?.canChange && (
                        <Action
                          icon="swap-horizontal-outline"
                          title={
                            plan.period === 'monthly'
                              ? 'Pasar al plan anual'
                              : 'Pasar al plan mensual'
                          }
                          note={
                            plan.period === 'monthly'
                              ? preview('yearly').price +
                                ' al año. Descontaremos el tiempo que ya pagaste.'
                              : preview('monthly').price + ' al mes al terminar el periodo anual.'
                          }
                          run={() => void execute('change', plan)}
                          disabled={disabled}
                        />
                      )}
                      {(plan.ending || plan.scheduled || plan.syncing) && (
                        <Action
                          icon="calendar-outline"
                          title={
                            plan.ending
                              ? 'Revisar la cancelación'
                              : plan.scheduled
                                ? 'Revisar el cambio programado'
                                : 'Ver estado en Stripe'
                          }
                          note={
                            plan.ending
                              ? 'Puedes reactivar la renovación en Stripe antes de que termine el periodo.'
                              : plan.scheduled
                                ? 'Abre tu plan activo en Stripe para revisar los cambios.'
                                : undefined
                          }
                          run={() => void execute('manage', plan)}
                          disabled={disabled}
                        />
                      )}
                      <Action
                        icon="card-outline"
                        title="Método de pago"
                        note="Actualizar la tarjeta en Stripe"
                        run={() => void execute('payment', plan)}
                        disabled={disabled}
                      />
                      {details?.canCancel && (
                        <Action
                          icon="close-circle-outline"
                          title="Cancelar suscripción"
                          note={
                            plan.scheduled
                              ? 'En Stripe, abre tu plan activo y elige «Cancelar plan». Conservarás los días pagados.'
                              : 'Conservas el acceso hasta el final del periodo pagado. Stripe te pedirá confirmación.'
                          }
                          danger
                          run={() => void execute(plan.scheduled ? 'manage' : 'cancel', plan)}
                          disabled={disabled}
                        />
                      )}
                      <Link
                        label="Abrir el portal de Stripe"
                        icon="open-outline"
                        run={() => void execute('manage', plan)}
                      />
                    </View>
                  ) : (
                    account && (
                      <View style={u.card}>
                        <Text style={u.h2}>
                          {account.origin === 'free' ? 'Tu acceso' : 'Beneficios de tu plan'}
                        </Text>
                        {account.origin === 'subscription' && !error && (
                          <Text style={u.note}>
                            Para gestionar el pago, abre la tienda donde contrataste tu suscripción.
                          </Text>
                        )}
                        {account.origin === 'free' && !error && (
                          <Button label="Comparar planes" icon="sparkles-outline" run={compare} />
                        )}
                        <Button
                          secondary={account.origin === 'free'}
                          label={
                            account.origin === 'free'
                              ? 'Ver mis beneficios'
                              : 'Resolver los casos de Memo'
                          }
                          run={login}
                          icon="book-outline"
                        />
                      </View>
                    )
                  )}
                  {!guest && (
                    <View style={u.card}>
                      <Text style={u.h2}>Facturas</Text>
                      {!plans.length && !error && (
                        <Text style={u.note}>
                          Aquí aparecerán las facturas de tus suscripciones web.
                        </Text>
                      )}
                      {plans.map((p) => (
                        <View key={p.ref} style={{ gap: 8 }}>
                          <Action
                            icon="receipt-outline"
                            title={
                              archived(p)
                                ? 'Plan ' + preview(p.period).title.toLowerCase() + ' anterior'
                                : 'Consultar facturas'
                            }
                            note={
                              archived(p)
                                ? 'Finalizado el ' + displayDate(p.changed_at)
                                : 'Últimas seis facturas'
                            }
                            open={history?.ref === p.ref}
                            disabled={disabled}
                            run={() => void execute('invoices', p)}
                          />
                          {history?.ref === p.ref && (
                            <Reveal reduced={reduced} style={{ gap: 8 }}>
                              {!history.invoices.length && (
                                <Text style={u.note}>Todavía no hay facturas disponibles.</Text>
                              )}
                              {history.invoices.map((i) => (
                                <Action
                                  key={i.url}
                                  icon="document-text-outline"
                                  title={euro(i.amount) + ' · ' + status[i.status]}
                                  note={[displayDate(i.date), i.number].filter(Boolean).join(' · ')}
                                  run={() => {
                                    const url = stripeDestination(i.url, 'invoice');
                                    if (url && owner === useTrail.getState().owner)
                                      window.location.assign(url);
                                  }}
                                />
                              ))}
                              <Link
                                label="Historial completo en Stripe"
                                icon="open-outline"
                                run={() => void execute('manage', p)}
                              />
                            </Reveal>
                          )}
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </Reveal>
            )}
            {!guest && (
              <Link
                label="Actualizar mi plan"
                icon="refresh-outline"
                run={() => {
                  if (!locked.current) refresh((x) => x + 1);
                }}
              />
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  wrap: {
    width: '100%',
    maxWidth: 1030,
    alignSelf: 'center',
    paddingTop: 16,
    paddingBottom: 64,
    gap: 22,
  },
  pass: { backgroundColor: teal, borderRadius: 22, overflow: 'hidden' },
  light: { color: '#FFFEF6' },
  icon: { height: 40, width: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.bodyBold, fontSize: 16, lineHeight: 22, color: ink },
  action: {
    minHeight: 62,
    borderTopWidth: 1,
    borderTopColor: '#E2E5DB',
    paddingVertical: 12,
    gap: 12,
  },
});
