import { usePrefsStore } from '../../store/usePrefsStore';
import { equippedTone, vividChoice } from '../../constants/vividThemes';
import { useMemo } from 'react';
import { create } from 'zustand';
import { coastState } from '../../lib/coast';
import { extraWorlds, worldStates } from '../../lib/worlds';
import { readerXP } from '../../lib/readerXP';
import { expeditionXP } from '../../lib/expedition';
import { summary } from '../../lib/trail';
import { useReader } from '../../store/useReaderSettings';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { REWARDS } from '../../constants/rewards';
import { useRewardsStore } from '../../store/useRewardsStore';
import { useProfileStore } from '../../store/useProfileStore';
import { useTrail } from '../../store/useTrail';
import type { RewardItem } from '../../types/rewards';

type Look = { theme: string; tone?: string; avatar: string; background?: string; badge?: string };
const initial = { theme: 'theme-green', avatar: 'avatar-focus' };
type Guest = { look: Look; setLook: (item?: RewardItem) => void };
export const useGuestLook = create<Guest>()(
  persist(
    (set) => ({
      look: initial,
      setLook: (item) =>
        set((state) => ({
          look: item
            ? {
                ...state.look,
                [item.type]: item.id,
                ...(item.type === 'theme' ? { tone: item.value } : {}),
              }
            : initial,
        })),
    }),
    { name: 'lectorapp:guest-look:v1', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

// Las muestras del catálogo se conservan. Los controles usan variantes oscuras
// para mantener el texto blanco legible, incluso en los temas ámbar y menta.
export const palette: Record<string, string> = {
  'theme-lagoon': '#14736B',
  'theme-berry': '#9B3744',
  'theme-indigo': '#434780',
  'theme-green': '#123E34',
  'theme-blue': '#234E80',
  'theme-amber': '#75480E',
  'theme-sunset': '#923F1F',
  'theme-violet': '#543588',
  'theme-rose': '#8F325B',
  'theme-mint': '#135F56',
  'theme-night': '#111827',
};
export const papers: Record<string, string> = {
  'bg-default': '#F9F8F2',
  'bg-dawn': '#FFF0E1',
  'bg-cafe': '#FAEFE5',
  'bg-library': '#F5EDD9',
  'bg-forest': '#EFF4E7',
  'bg-space': '#E9EDF9',
};
const lookup = (id?: string) => REWARDS.find((r) => r.id === id);

export function useAppearance() {
  const owner = useTrail((s) => s.owner);
  const guest = !owner || owner === 'guest';
  const account = useRewardsStore((s) => s.equipped);
  const local = useGuestLook((s) => s.look);
  const profileAvatar = useProfileStore((s) =>
    s.profile?.id === owner ? s.profile?.avatar : undefined,
  );
  const look = guest ? local : account;
  const savedTone = usePrefsStore((s) =>
    s.prefs.user_id === owner ? s.prefs.theme_color : undefined,
  );
  const vivid = equippedTone(look.theme, guest ? local.tone : savedTone);
  const theme = lookup(look.theme);
  const accent = vivid?.accent ?? palette[look.theme] ?? palette['theme-green'];
  const avatar = (!guest && profileAvatar) || lookup(look.avatar)?.mascot || 'focus';
  return {
    guest,
    accent,
    vivid,
    tint: vivid?.tint ?? accent + '14',
    paper: papers[look.background ?? ''] ?? '#F9F8F2',
    avatar,
    theme: theme && vivid ? vividChoice(theme) : theme,
    badge: look.badge === 'badge-none' ? undefined : lookup(look.badge),
    background: lookup(look.background),
  };
}

export function useAdventure() {
  const attempts = useReader().attempts;
  const trail = useTrail((s) => s.trail);
  const coast = useMemo(() => coastState(attempts ?? []), [attempts]);
  const valley = useMemo(() => summary(trail), [trail]);
  const valleyXP = expeditionXP(valley);
  const worlds = useMemo(() => worldStates(attempts ?? []), [attempts]);
  const extraXP = extraWorlds.reduce((sum, id) => sum + worlds[id].xp, 0);
  const owner = useTrail((s) => s.owner);
  const profile = useProfileStore((s) => (s.profile?.id === owner ? s.profile : null));
  const owned = useRewardsStore((s) => (s.owner === owner ? s.owned : undefined));
  const spent = useMemo(
    () => owned?.reduce((sum, id) => sum + (lookup(id)?.cost ?? 0), 0) ?? 0,
    [owned],
  );
  const wallet = readerXP(coast.xp + valleyXP + extraXP, profile, spent);
  return { coast, valley, valleyXP, worlds, extraXP, ...wallet };
}
