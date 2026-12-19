import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import { usePrefsStore } from './usePrefsStore';
import { useProfileStore } from './useProfileStore';
import { ACHIEVEMENT_IDS } from './useAchievementsStore';
import { REWARDS } from '../constants/rewards';
import type { RewardItem } from '../types/rewards';
import type { MascotKey } from '../types/db';

interface RewardsState {
  owner: string | null;
  setOwner: (id: string | null) => void;
  owned: string[];
  equipped: { theme: string; avatar: string; background?: string; badge?: string };
  redeem: (item: RewardItem, price: number) => Promise<void>;
  buy: (rewardId: string, cost: number, type: string, value?: string, mascot?: string) => void;
  equip: (rewardId: string, type: string, value?: string, mascot?: string) => void;
  consume: (rewardId: string) => void;
  fetchOwned: (userId: string) => Promise<boolean>;
  isOwned: (rewardId: string) => boolean;
  isEquipped: (rewardId: string) => boolean;
  reset: () => void;
}

function initial() {
  return {
    owned: ['theme-green', 'pkg-dyslexia', 'avatar-focus'],
    equipped: { theme: 'theme-green', avatar: 'avatar-focus', background: '', badge: '' },
  };
}

// La caché anterior no identificaba al dueño. Restaurar desde Supabase antes
// de atribuir compras antiguas a quien abra la app en un dispositivo compartido.
const cacheKey = (id: string) => 'lectorapp:rewards:v2:' + id;
let changes = 0;
let cacheWrites = Promise.resolve();
let cloudWrites = Promise.resolve();

export const useRewardsStore = create<RewardsState>()((set, get) => {
  function sync(action: (id: string) => Promise<void>) {
    const owner = get().owner;
    if (!owner) return;
    // Serializar selecciones rápidas para que la última sea la que se conserve.
    cloudWrites = cloudWrites
      .then(async () => {
        const { data } = await supabase.auth.getSession();
        if (get().owner !== owner || data.session?.user.id !== owner) return;
        await action(owner);
      })
      .catch(() => console.warn('No se pudo sincronizar la colección.'));
  }

  return {
    ...initial(),
    owner: null,
    reset: () => {
      changes++;
      set({ ...initial(), owner: null });
    },
    setOwner: (owner) => {
      if (owner === get().owner) return;
      const revision = ++changes;
      set({ ...initial(), owner });
      if (!owner) return;
      cacheWrites
        .then(() => AsyncStorage.getItem(cacheKey(owner)))
        .then((raw) => {
          if (!raw || revision !== changes || get().owner !== owner) return;
          const saved = JSON.parse(raw);
          if (Array.isArray(saved.owned) && saved.equipped?.theme && saved.equipped?.avatar) {
            set({ owned: saved.owned, equipped: saved.equipped });
          }
        })
        .catch(() => {
          /* La descarga sigue disponible si falla el almacenamiento. */
        });
    },

    redeem: async (item, price) => {
      const owner = get().owner;
      if (!owner || useProfileStore.getState().profile?.id !== owner)
        throw Error('Cuenta no disponible');
      await cloudWrites;
      if (
        get().owner !== owner ||
        (await supabase.auth.getSession()).data.session?.user.id !== owner
      )
        throw Error('Sesión cambiada');
      const { data, error } = await supabase.rpc('equip_reader_reward', {
        p_reader: owner,
        p_reward: item.id,
        p_price: price,
      });
      const profile = useProfileStore.getState().profile;
      if (error || !Number.isInteger(data) || get().owner !== owner || profile?.id !== owner)
        throw Error('No se pudo aplicar');
      changes++;
      const avatar = item.mascot ? { avatar: item.mascot, avatar_url: null } : {};
      useProfileStore.getState().setProfileLocal({ ...profile, ...avatar, xp: data });
      set((s) => ({
        owned: s.owned.includes(item.id) ? s.owned : [...s.owned, item.id],
        equipped: item.consumable ? s.equipped : { ...s.equipped, [item.type]: item.id },
      }));
      if (item.type === 'theme' && item.value)
        await usePrefsStore.getState().update({ theme_color: item.value });
    },

    buy: (rewardId, _cost, type, value, mascot) => {
      if (!get().owner) return;
      changes++;
      set((s) => ({
        owned: s.owned.includes(rewardId) ? s.owned : [...s.owned, rewardId],
      }));

      const isConsumable = rewardId.startsWith('pw-');
      if (!isConsumable) {
        get().equip(rewardId, type, value, mascot);
      } else {
        sync(async (user_id) => {
          const { error } = await supabase.from('owned_rewards').upsert(
            {
              user_id,
              reward_id: rewardId,
              equipped: false,
              acquired_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,reward_id' },
          );
          if (error) throw error;
        });
      }
    },

    equip: (rewardId, type, value, mascot) => {
      if (!get().owner || !get().isOwned(rewardId)) return;
      changes++;
      if (type === 'theme') {
        set((s) => ({ equipped: { ...s.equipped, theme: rewardId } }));
        if (value?.startsWith('#')) {
          usePrefsStore.getState().update({ theme_color: value });
        }
      } else if (type === 'avatar') {
        set((s) => ({ equipped: { ...s.equipped, avatar: rewardId } }));
        if (mascot && useProfileStore.getState().profile?.id === get().owner) {
          useProfileStore.getState().updateProfile({ avatar: mascot as MascotKey });
        }
      } else if (type === 'background') {
        set((s) => ({ equipped: { ...s.equipped, background: rewardId } }));
      } else if (type === 'badge') {
        set((s) => ({ equipped: { ...s.equipped, badge: rewardId } }));
      }

      sync(async (user_id) => {
        const others = REWARDS.filter((r) => r.type === type && r.id !== rewardId).map((r) => r.id);
        // Guardar primero la nueva selección. Si falla, la anterior sigue vigente.
        const { error } = await supabase.from('owned_rewards').upsert(
          {
            user_id,
            reward_id: rewardId,
            equipped: true,
            acquired_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,reward_id' },
        );
        if (error) throw error;
        if (!others.length || get().owner !== user_id) return;
        const reset = await supabase
          .from('owned_rewards')
          .update({ equipped: false })
          .eq('user_id', user_id)
          .in('reward_id', others);
        if (reset.error) throw reset.error;
      });
    },

    consume: (rewardId) => {
      if (!get().owner || !get().isOwned(rewardId)) return;
      changes++;
      set((s) => ({ owned: s.owned.filter((id) => id !== rewardId) }));
      sync(async (id) => {
        const { error } = await supabase
          .from('owned_rewards')
          .delete()
          .eq('user_id', id)
          .eq('reward_id', rewardId);
        if (error) throw error;
      });
    },

    fetchOwned: async (userId: string) => {
      if (userId !== get().owner) return false;
      const revision = changes;
      await cloudWrites;
      if (revision !== changes) return false;
      const { data, error } = await supabase
        .from('owned_rewards')
        .select('reward_id, equipped')
        .eq('user_id', userId);

      if (revision !== changes || userId !== get().owner) return false;
      if (error || !data) {
        if (error) console.warn('[useRewardsStore] fetchOwned error:', error);
        return false;
      }

      changes++;
      const ownedIds = data
        .map((r: { reward_id: string }) => r.reward_id)
        .filter((id: string) => !ACHIEVEMENT_IDS.includes(id));

      // Find if any items are active (equipped) in Supabase and restore them
      const equippedTheme = data.find(
        (r) => r.equipped && r.reward_id.startsWith('theme-'),
      )?.reward_id;
      const equippedAvatar = data.find(
        (r) => r.equipped && r.reward_id.startsWith('avatar-'),
      )?.reward_id;
      const equippedBackground = data.find(
        (r) => r.equipped && r.reward_id.startsWith('bg-'),
      )?.reward_id;
      const equippedBadge = data.find(
        (r) => r.equipped && r.reward_id.startsWith('badge-'),
      )?.reward_id;

      const defaults = initial();
      set(() => {
        const newEquipped = defaults.equipped;
        if (equippedTheme) newEquipped.theme = equippedTheme;
        if (equippedAvatar) newEquipped.avatar = equippedAvatar;
        if (equippedBackground) newEquipped.background = equippedBackground;
        if (equippedBadge) newEquipped.badge = equippedBadge;

        return {
          owned: [...new Set([...defaults.owned, ...ownedIds])],
          equipped: newEquipped,
        };
      });
      return true;
    },

    isOwned: (rewardId: string) => get().owned.includes(rewardId),
    isEquipped: (rewardId: string) =>
      get().equipped.theme === rewardId ||
      get().equipped.avatar === rewardId ||
      get().equipped.background === rewardId ||
      get().equipped.badge === rewardId,
  };
});

useRewardsStore.subscribe(({ owner, owned, equipped }, previous) => {
  if (!owner || previous.owner !== owner) return;
  const snapshot = JSON.stringify({ owned, equipped });
  cacheWrites = cacheWrites
    .then(() => AsyncStorage.setItem(cacheKey(owner), snapshot))
    .catch(() => console.warn('No se pudo guardar la colección en el dispositivo.'));
});
