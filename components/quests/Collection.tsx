import { vividChoices, vividThemes } from '../../constants/vividThemes';
import { useIsFocused } from '@react-navigation/native';
import React, { useEffect, useRef, useState } from 'react';
import {
  AppState,
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon as Ionicons } from '../ui/Icon';
import { useReader, useReaderSettings } from '../../store/useReaderSettings';
import { useAdventureWeek } from './AdventureBar';
import { useTrail } from '../../store/useTrail';
import { milestones } from '../../lib/expedition';
import { refreshShop } from '../../store/useAccountSync';
import { settleXP } from '../../store/useReaderXP';
import { REWARDS } from '../../constants/rewards';
import { useProfileStore } from '../../store/useProfileStore';
import { useRewardsStore } from '../../store/useRewardsStore';
import { usePrefsStore } from '../../store/usePrefsStore';
import { FONTS } from '../../constants/typography';
import type { RewardItem, RewardCategory } from '../../types/rewards';
import { Reveal, useReduced, choiceProps } from './ui';
import { LookStage, RewardArt } from './RewardArt';
import { extraWorlds } from '../../lib/worlds';
import { worldThemes, type MapWorld } from './worldKit';
import { WorldMedal } from './CoastReward';
import { useAdventure, useAppearance, useGuestLook } from './useAppearance';

const names: Record<RewardCategory, string> = {
  themes: 'Colores',
  avatars: 'Personajes',
  vibes: 'Fondos',
  badges: 'Insignias',
  reading: 'Lectura',
  powerups: 'Extras clásicos',
};
const rewardName = (item: RewardItem) =>
  item.id === 'pkg-dyslexia' ? 'Lectura espaciada' : item.title;
function description(item: RewardItem) {
  switch (item.type) {
    case 'background':
      return 'Tono del papel de lectura';
    case 'badge':
      return item.id === 'badge-none' ? 'Oculta tu distintivo' : 'Distintivo de perfil';
    case 'pack':
      return item.id === 'pkg-dyslexia'
        ? 'Más espacio entre letras y líneas'
        : 'Colección anterior';
    default:
      return item.desc;
  }
}

export function AdventureBadge({ world, earned }: { world: MapWorld; earned: boolean }) {
  const { color, title, badge } = worldThemes[world];
  return (
    <View
      style={[
        s.preview,
        { backgroundColor: earned ? (world === 1 ? '#FBF0D3' : color + '14') : '#ECEFE9' },
      ]}
    >
      <View style={{ opacity: earned ? 1 : 0.6 }}>
        <WorldMedal world={world} diameter={58} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={s.name}>{badge}</Text>
        <Text style={s.muted}>
          {earned ? 'Conseguida · ' + title : 'Abre el cofre del paso 5 de ' + title + '.'}
        </Text>
      </View>
      <Ionicons
        name={earned ? 'ribbon' : 'lock-closed-outline'}
        color={earned ? color : '#526159'}
        size={22}
      />
    </View>
  );
}

export function Collection({ onBack }: { onBack: () => void }) {
  const reduced = useReduced();
  const { accent, tint, paper, theme, guest, avatar, badge, background } = useAppearance();
  const setLook = useGuestLook((s) => s.setLook);
  const { width } = useWindowDimensions();
  const world = useReader().mapWorld ?? 1;
  const [intense, setIntense] = useState(true);
  const [filter, setFilter] = useState<RewardCategory>('themes');
  const [confirm, setConfirm] = useState<RewardItem>();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const processing = useRef(false);
  const profile = useProfileStore((s) => s.profile);
  const owner = useTrail((s) => s.owner);
  const { points, coast, worlds, earned: lifetime, pending } = useAdventure();
  const earned = (id: string) => !guest && profile?.id === owner && owned.includes(id);
  const { owned, redeem } = useRewardsStore();
  const { best } = useAdventureWeek();
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused || guest || !owner) return;
    const sync = () => {
      if (processing.current || AppState.currentState === 'background') return;
      void refreshShop(owner).catch(() => undefined);
    };
    sync();
    const timer = setInterval(sync, 25000);
    return () => clearInterval(timer);
  }, [focused, guest, owner]);

  // A notice or confirmation must not contradict a newer selection.
  useEffect(() => {
    if (confirm && owned.includes(confirm.id)) setConfirm(undefined);
  }, [confirm, owned]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 5000);
    return () => clearTimeout(timer);
  }, [message]);
  const locked = (r: RewardItem) =>
    !!r.locked &&
    (r.id === 'bg-space'
      ? Math.max(best, profile?.streak ?? 0) < 14
      : r.id === 'avatar-boss'
        ? !coast.finished && !extraWorlds.some((id) => worlds[id].finished)
        : (profile?.level ?? 0) < 10);
  const spaced = usePrefsStore((s) => s.prefs.dyslexia_font);
  const update = usePrefsStore((s) => s.update);
  const wide = width >= 980;
  const categories = (Object.keys(names) as RewardCategory[]).filter(
    (key) => !guest || !['powerups', 'reading'].includes(key),
  );
  const options =
    filter === 'themes' && intense
      ? vividChoices.filter((r) => !guest || !r.locked)
      : REWARDS.filter(
          (r) =>
            r.cat === filter &&
            (r.type !== 'powerup' || ['pw-xp2x', 'pw-hint'].includes(r.id)) &&
            (r.type !== 'pack' || r.id === 'pkg-dyslexia') &&
            (!guest || !r.locked),
        );
  const active = (r: RewardItem) =>
    (r.id === theme?.id && r.value === theme.value) ||
    r.id === (badge?.id ?? 'badge-none') ||
    r.id === (background?.id ?? 'bg-default') ||
    (!!r.mascot && r.mascot === avatar && (guest || !profile?.avatar_url)) ||
    (r.id === 'pkg-dyslexia' && !!spaced);
  const apply = async (item: RewardItem, approved = false) => {
    if (processing.current) return;
    setMessage('');
    const threshold = milestones[item.id];
    if (threshold && lifetime < threshold && !earned(item.id)) return;
    if (guest) {
      setLook(item);
      setMessage(item.title + ' en uso en este dispositivo.');
      return;
    }
    const current = useProfileStore.getState().profile;
    if (
      !current ||
      current.id !== profile?.id ||
      current.id !== owner ||
      (item.type === 'theme' && usePrefsStore.getState().prefs.user_id !== owner) ||
      useRewardsStore.getState().owner !== owner ||
      owner !== useTrail.getState().owner
    ) {
      setMessage('Espera a que termine de cargar tu cuenta.');
      return;
    }
    const have = useRewardsStore.getState().isOwned(item.id);
    if (!have && locked(item)) return;
    if (!have && item.cost > 0 && !approved && points >= item.cost) {
      setConfirm(item);
      return;
    }
    processing.current = true;
    setBusy(true);
    try {
      if (item.id === 'pkg-dyslexia') {
        await update({ dyslexia_font: !spaced });
        useReaderSettings.getState().save(current.id, { spaced: !spaced });
        setMessage(spaced ? 'Espaciado habitual.' : 'Espaciado amplio en el lector.');
      } else {
        if (!have && item.cost > 0) {
          const settled = await settleXP(current.id);
          if (!settled || (useProfileStore.getState().profile?.xp ?? 0) < item.cost || !approved) {
            await refreshShop(current.id);
          }
          const fresh = useProfileStore.getState().profile;
          if (!fresh || fresh.id !== current.id || useTrail.getState().owner !== current.id) return;
          if (useRewardsStore.getState().isOwned(item.id)) {
            setMessage(item.title + ' ya está en tu colección. No se han gastado más XP.');
            return;
          }
          if (!settled) {
            setMessage(
              'No se pudo verificar el saldo. Comprueba tu conexión e inténtalo de nuevo.',
            );
            return;
          }
          if (fresh.xp < item.cost) {
            setMessage('Te faltan ' + (item.cost - fresh.xp) + ' XP.');
            return;
          }
          if (!approved) {
            setConfirm(item);
            return;
          }
        }
        await redeem(item, have ? 0 : item.cost);
        setMessage(item.title + (item.consumable ? ' en tu inventario.' : ' en uso.'));
      }
    } catch {
      setMessage(
        'No se pudo completar la operación. Revisa tu colección antes de intentarlo de nuevo.',
      );
    } finally {
      if (approved) setConfirm(undefined);
      processing.current = false;
      setBusy(false);
    }
  };
  const notes = (
    <>
      <Text style={s.muted}>
        Los premios por progreso se desbloquean gratis. Solo gastas XP al confirmar una compra.
      </Text>
      {guest ? (
        <Text style={s.muted}>
          Prueba los estilos aquí. Entra en tu cuenta para guardar tus compras.
        </Text>
      ) : pending > 0 ? (
        <Text style={s.muted}>{pending} XP pendientes de sincronizar antes de usarlos.</Text>
      ) : null}
      {guest && (
        <Pressable
          accessibilityRole="button"
          style={s.reset}
          onPress={() => {
            setLook();
            setMessage('Aspecto original restaurado.');
          }}
        >
          <Text style={[s.action, { color: accent }]}>Restaurar aspecto original</Text>
        </Pressable>
      )}
    </>
  );
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: paper }}
      edges={guest ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']}
    >
      <ScrollView contentContainerStyle={s.wrap}>
        <View style={s.row}>
          <Pressable accessibilityRole="button" onPress={onBack} style={s.back}>
            <Ionicons name="arrow-back" size={20} color={accent} />
            <Text style={[s.action, { color: accent }]}>Volver</Text>
          </Pressable>
          <View
            accessible
            accessibilityLabel={points + ' XP disponibles'}
            style={[s.balance, { backgroundColor: tint }]}
          >
            <Ionicons name="star" size={18} color="#C47F08" />
            <Text style={s.name}>{points} XP</Text>
          </View>
        </View>
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 44 : 18 }}>
          <View style={{ width: wide ? '32%' : '100%', gap: 14 }}>
            <Text accessibilityRole="header" style={s.title}>
              {guest ? 'A tu manera' : 'Tu colección'}
            </Text>
            <LookStage
              avatar={avatar}
              world={world}
              height={wide ? 340 : 232}
              title={(theme?.title ?? 'Esmeralda') + ' · ' + (background?.title ?? 'Papel')}
              detail={badge?.title ?? 'Tu aspecto ahora'}
            />
            {wide && notes}
          </View>
          <View style={{ flex: 1, gap: 16 }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0, marginHorizontal: wide ? 0 : -18 }}
              contentContainerStyle={{ gap: 7, paddingHorizontal: wide ? 0 : 18 }}
            >
              {categories.map((key) => (
                <Pressable
                  key={key}
                  {...choiceProps(filter === key)}
                  disabled={busy}
                  onPress={() => {
                    setFilter(key);
                    setConfirm(undefined);
                    setMessage('');
                  }}
                  style={[s.filter, { backgroundColor: filter === key ? accent : tint }]}
                >
                  <Text
                    style={[s.action, { fontSize: 15, color: filter === key ? '#fff' : '#122F29' }]}
                  >
                    {names[key]}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            {filter === 'themes' && (
              <View style={{ gap: 10 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    borderRadius: 18,
                    backgroundColor: '#EAEDE6',
                    padding: 4,
                  }}
                >
                  {['Intensos', 'Clásicos'].map((name, i) => {
                    const chosen = intense === (i === 0);
                    return (
                      <Pressable
                        key={name}
                        {...choiceProps(chosen)}
                        disabled={busy}
                        onPress={() => {
                          setIntense(i === 0);
                          setConfirm(undefined);
                          setMessage('');
                        }}
                        style={{
                          flex: 1,
                          borderRadius: 14,
                          minHeight: 44,
                          backgroundColor: chosen ? '#FFFEFA' : 'transparent',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Text
                          style={{
                            color: chosen ? accent : '#526159',
                            fontFamily: chosen ? FONTS.bodyBold : FONTS.body,
                            fontSize: 14,
                          }}
                        >
                          {name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={s.muted}>
                  Cada tema incluye dos tonos. Puedes cambiar entre ellos sin gastar más XP.
                </Text>
              </View>
            )}
            {!!message && (
              <Text accessibilityLiveRegion="polite" style={[s.muted, { color: accent }]}>
                {message}
              </Text>
            )}
            {filter === 'badges' && (
              <Reveal reduced={reduced} style={{ gap: 10 }}>
                <Text style={s.name}>Insignias de aventura</Text>
                <AdventureBadge world={1} earned={coast.chest} />
                {extraWorlds.map((world) => (
                  <AdventureBadge key={world} world={world} earned={worlds[world].chest} />
                ))}
                <Text style={s.muted}>
                  Aparecen en tu perfil al conseguirlas.
                  {!guest ? ' Puedes llevar también un distintivo clásico.' : ''}
                </Text>
                {!guest && <Text style={s.name}>Distintivos de perfil</Text>}
              </Reveal>
            )}
            <Reveal key={filter} reduced={reduced} style={s.grid}>
              {options.map((r) => {
                const threshold = milestones[r.id];
                const have =
                  earned(r.id) || (threshold ? lifetime >= threshold : guest || r.cost === 0);
                const applied = active(r);
                const unavailable =
                  (!!threshold && !have) ||
                  (locked(r) && !have) ||
                  (r.type === 'pack' && r.id !== 'pkg-dyslexia');
                const disabled =
                  busy ||
                  unavailable ||
                  (have && r.consumable) ||
                  (applied && r.id !== 'pkg-dyslexia');
                const label =
                  threshold && !have
                    ? 'Faltan ' + (threshold - lifetime) + ' XP'
                    : unavailable
                      ? ((r.id === 'avatar-boss' ? 'Completa un mundo' : r.requires) ??
                        (have ? 'En colección' : 'No disponible'))
                      : applied
                        ? r.id === 'pkg-dyslexia'
                          ? 'Desactivar'
                          : 'En uso'
                        : have
                          ? r.consumable
                            ? 'En inventario'
                            : 'Usar'
                          : r.cost + ' XP';
                const shade = r.type === 'theme' && intense ? vividThemes[r.id] : undefined;
                // One place for the price and one look per state, on every kind of reward.
                const short = !have && !unavailable && points < r.cost;
                const symbol =
                  unavailable || short
                    ? 'lock-closed-outline'
                    : applied
                      ? 'checkmark'
                      : have
                        ? undefined
                        : 'star';
                const selected = !have && confirm?.id === r.id && confirm.value === r.value;
                return (
                  <View
                    key={r.id}
                    style={[
                      s.card,
                      { width: width >= 560 ? '31.8%' : '48.2%' },
                      applied && { borderColor: accent },
                    ]}
                  >
                    <RewardArt item={r} intense={intense} height={width < 400 ? 96 : 112} />
                    <View style={{ paddingHorizontal: 4, gap: 3, flexGrow: 1 }}>
                      <Text style={s.name}>{rewardName(r)}</Text>
                      <Text style={[s.muted, { flexGrow: 1, fontSize: 13, lineHeight: 18 }]}>
                        {r.type === 'theme' && !intense && vividThemes[r.id]
                          ? 'Incluye ' + vividThemes[r.id].title
                          : description(r)}
                      </Text>
                      {!!threshold && !have && (
                        <View
                          style={{
                            height: 5,
                            borderRadius: 5,
                            marginTop: 4,
                            backgroundColor: '#122F291C',
                          }}
                        >
                          <View
                            style={{
                              height: 5,
                              borderRadius: 5,
                              backgroundColor: accent,
                              width: `${Math.round((lifetime / threshold) * 100)}%`,
                            }}
                          />
                        </View>
                      )}
                    </View>
                    {selected && <Text style={s.muted}>¿Usar {r.cost} XP?</Text>}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        rewardName(r) +
                        ', ' +
                        (selected ? 'Confirmar compra por ' + r.cost + ' XP' : label)
                      }
                      accessibilityState={{ selected: applied, disabled: !!disabled }}
                      disabled={!!disabled}
                      onPress={() => apply(r, selected)}
                      style={({ pressed }) => [
                        s.button,
                        {
                          backgroundColor:
                            applied || selected
                              ? accent
                              : unavailable || short
                                ? 'transparent'
                                : tint,
                          borderColor: unavailable || short ? '#122F2924' : 'transparent',
                          opacity: pressed ? 0.7 : 1,
                        },
                      ]}
                    >
                      {symbol && !selected && (
                        <Ionicons
                          name={symbol}
                          size={16}
                          color={applied ? 'white' : symbol === 'star' ? '#C47F08' : '#526159'}
                        />
                      )}
                      <Text
                        style={[
                          s.action,
                          {
                            fontFamily: FONTS.bodyBold,
                            fontSize: 14,
                            flexShrink: 1,
                            textAlign: 'center',
                            color:
                              applied || selected
                                ? 'white'
                                : unavailable || short
                                  ? '#526159'
                                  : '#122F29',
                          },
                        ]}
                      >
                        {selected ? 'Confirmar' : label}
                      </Text>
                    </Pressable>
                    {selected && (
                      <Pressable
                        disabled={busy}
                        onPress={() => setConfirm(undefined)}
                        accessibilityRole="button"
                        style={s.reset}
                      >
                        <Text style={s.action}>Cancelar</Text>
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </Reveal>
            {!wide && notes}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: {
    width: '100%',
    maxWidth: 1158,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 48,
    gap: 16,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  title: { fontFamily: FONTS.bodyBold, fontSize: 36, letterSpacing: -1.3, color: '#122F29' },
  name: { fontFamily: FONTS.bodyBold, fontSize: 16, color: '#122F29' },
  muted: { fontFamily: FONTS.bodyLight, fontSize: 14, lineHeight: 21, color: '#526159' },
  action: { fontFamily: FONTS.body, fontSize: 13, color: '#123E34' },
  preview: { borderRadius: 18, padding: 12, alignItems: 'center', flexDirection: 'row', gap: 9 },
  balance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 40,
    borderRadius: 20,
    paddingHorizontal: 14,
  },
  filter: {
    minHeight: 44,
    paddingHorizontal: 17,
    borderRadius: 22,
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, columnGap: '2.2%' },
  card: {
    padding: 8,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: 'transparent',
    gap: 10,
  },
  button: {
    minHeight: 46,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 6,
  },
  reset: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
});
