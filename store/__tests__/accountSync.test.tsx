import { vividChoices, equippedTone } from '../../constants/vividThemes';
import React from 'react';
import { AppState } from 'react-native';
import { supabase } from '../../lib/supabase';
import * as queue from '../../lib/taskQueue';
import {
  bindAccount,
  refreshAccount,
  refreshShop,
  useAccountStatus,
  useAccountSync,
} from '../useAccountSync';
import { useProfileStore } from '../useProfileStore';
import { useLibraryStore } from '../useLibraryStore';
import { usePrefsStore } from '../usePrefsStore';
import { useRewardsStore } from '../useRewardsStore';

jest.mock('../../lib/supabase', () => ({
  supabase: { auth: { getSession: jest.fn() }, from: jest.fn(), rpc: jest.fn() },
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const { act, create } = jest.requireActual('react-test-renderer');
const profile = useProfileStore.getState;
const inventory = useRewardsStore.getState;
const library = useLibraryStore.getState;
const prefs = usePrefsStore.getState;
const tables = supabase.from as jest.Mock;
let owner: string;
let purchased: boolean;
let shade: string;
let pending: Promise<void> | undefined;
function open(id: string) {
  owner = id;
  bindAccount(id);
}
function pause() {
  let resume!: () => void;
  pending = new Promise<void>((resolve) => {
    resume = resolve;
  });
  return resume;
}
beforeEach(() => {
  jest.clearAllMocks();
  open('guest');
  open('qa');
  purchased = false;
  shade = '#3B82F6';
  (supabase.rpc as jest.Mock).mockResolvedValue({ data: [] });
  pending = undefined;
  (supabase.auth.getSession as jest.Mock).mockImplementation(async () => ({
    data: { session: { user: { id: owner } } },
  }));
  tables.mockImplementation((table: string) => {
    const data: Record<string, unknown> = {
      profiles: { id: owner, xp: purchased ? 0 : 250, avatar_url: purchased ? 'foto' : null },
      user_prefs: { user_id: owner, theme_color: purchased ? shade : '#22C55E' },
      library_items: [{ id: 'book', user_id: owner, progress: purchased ? 1 : 0 }],
      owned_rewards: purchased
        ? [{ reward_id: 'theme-blue', equipped: true }]
        : [{ reward_id: 'pw-hint', equipped: false }],
    };
    const finish = async () => {
      await pending;
      return { data: data[table] };
    };
    const query = {
      select: () => query,
      eq: () => (table === 'owned_rewards' ? finish() : query),
      order: () => query,
      range: finish,
      maybeSingle: finish,
      single: finish,
    };
    return query;
  });
});

it('recupera saldo, propiedad, foto, tema y lectura sin activar los mundos', async () => {
  await refreshAccount('qa');
  expect(profile().profile?.xp).toBe(250);
  expect(inventory().isOwned('pw-hint')).toBe(true);
  purchased = true;
  await Promise.all([refreshAccount('qa'), refreshAccount('qa')]);
  expect(profile().profile).toMatchObject({ xp: 0, avatar_url: 'foto' });
  expect(inventory().isOwned('theme-blue')).toBe(true);
  expect(inventory().isOwned('pw-hint')).toBe(false);
  expect(inventory().equipped.theme).toBe('theme-blue');
  expect(library().items[0].progress).toBe(1);
  expect(prefs().prefs.theme_color).toBe('#3B82F6');
  expect(useAccountStatus.getState().status).toBe('ok');
  expect(tables).toHaveBeenCalledTimes(8);
  expect(new Set(tables.mock.calls.map(([table]) => table))).toEqual(
    new Set(['profiles', 'user_prefs', 'library_items', 'owned_rewards']),
  );
});

it('descarta peticiones en vuelo aunque se vuelva a entrar en la misma cuenta', async () => {
  const resume = pause();
  const stale = refreshAccount('qa');
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(tables).toHaveBeenCalledTimes(4);
  open('otra');
  open('qa');
  pending = undefined;
  purchased = true;
  await refreshAccount('qa');
  resume();
  await stale;
  expect(profile().profile?.xp).toBe(0);
  expect(inventory().equipped.theme).toBe('theme-blue');
  expect(library().items[0].progress).toBe(1);
  expect(prefs().prefs.theme_color).toBe('#3B82F6');
  open('guest');
  await refreshAccount('qa');
  expect(profile().profile?.id).toBe('local');
  expect(library().items.some((item) => item.user_id === 'qa')).toBe(false);
  expect(prefs().prefs.user_id).toBe('local');
  expect(inventory().owner).toBeNull();
  expect(tables).toHaveBeenCalledTimes(8);
});

it('una respuesta de suscripción tardía no repone XP ni la foto anteriores', async () => {
  await refreshAccount('qa');
  const resume = pause();
  (supabase.rpc as jest.Mock).mockResolvedValueOnce(
    pending!.then(() => ({ data: { tier: 'free' } })),
  );
  const late = profile().refreshEntitlement();
  profile().setProfileLocal({ ...profile().profile!, xp: 0, avatar_url: 'foto' });
  resume();
  await late;
  expect(profile().profile).toMatchObject({ xp: 0, avatar_url: 'foto' });
});

it('una lectura pendiente no deshace una compra local y un fallo no anuncia éxito', async () => {
  await refreshAccount('qa');
  const resume = pause();
  const stale = refreshAccount('qa');
  await new Promise((resolve) => setTimeout(resolve, 0));
  profile().setProfileLocal({ ...profile().profile!, xp: 0 });
  resume();
  await stale;
  expect(profile().profile?.xp).toBe(0);
  expect(useAccountStatus.getState().status).toBe('pending');
  tables.mockImplementation(() => {
    throw Error('sin red');
  });
  await refreshAccount('qa');
  expect(profile().profile?.xp).toBe(0);
  expect(useAccountStatus.getState().status).toBe('pending');
});

it('refresca al volver a primer plano y elimina el listener al desmontar', async () => {
  const spy = jest.spyOn(AppState, 'addEventListener');
  function Client() {
    useAccountSync();
    return null;
  }
  let root: { unmount: () => void };
  await act(async () => {
    root = create(<Client />);
  });
  expect(tables).not.toHaveBeenCalled();
  const onChange = spy.mock.calls[0][1] as (state: string) => void;
  const remove = jest.spyOn(spy.mock.results[0].value, 'remove');
  onChange('background');
  expect(tables).not.toHaveBeenCalled();
  onChange('active');
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(tables).toHaveBeenCalledTimes(4);
  await act(async () => root.unmount());
  expect(remove).toHaveBeenCalled();
  jest.restoreAllMocks();
});

it('una escritura de biblioteca pendiente no se revierte ni bloquea el saldo', async () => {
  await refreshAccount('qa');
  purchased = true;
  const tablesPending = jest
    .spyOn(queue, 'pendingMutationTables')
    .mockResolvedValueOnce(new Set(['library_items']));
  await refreshAccount('qa');
  expect(profile().profile?.xp).toBe(0);
  expect(inventory().equipped.theme).toBe('theme-blue');
  expect(library().items[0].progress).toBe(0);
  expect(useAccountStatus.getState().status).toBe('pending');
  tablesPending.mockRestore();
  await refreshAccount('qa');
  expect(library().items[0].progress).toBe(1);
  expect(useAccountStatus.getState().status).toBe('ok');
});

it('conserva los beneficios del libro tras volver a cargar el perfil', async () => {
  (supabase.rpc as jest.Mock).mockResolvedValue({
    data: [
      {
        is_premium: true,
        tier: 'premium',
        status: 'active',
        expires_at: '2099-01-01T00:00:00Z',
      },
    ],
  });
  await refreshAccount('qa');
  expect(profile().isPremium()).toBe(true);
  (supabase.rpc as jest.Mock).mockResolvedValue({
    data: [{ is_premium: false, tier: 'free', status: 'inactive' }],
  });
  await refreshAccount('qa');
  expect(profile().isPremium()).toBe(false);
});

it('recupera en otra sesión el tono intenso de un tema adquirido sin volver a cobrar XP', async () => {
  purchased = true;
  await refreshAccount('qa');
  const choice = vividChoices.find((r) => r.id === 'theme-blue')!;
  const save = jest.spyOn(queue, 'enqueueMutation').mockResolvedValue();
  try {
    (supabase.rpc as jest.Mock).mockResolvedValueOnce({ data: 0 });
    await inventory().redeem(choice, 0);
    expect(supabase.rpc).toHaveBeenCalledWith('equip_reader_reward', {
      p_reader: 'qa',
      p_reward: 'theme-blue',
      p_price: 0,
    });
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        table: 'user_prefs',
        payload: expect.objectContaining({ user_id: 'qa', theme_color: choice.value }),
      }),
    );
    shade = save.mock.calls[0][0].payload!.theme_color as string;
    open('guest');
    expect(prefs().prefs.theme_color).not.toBe(shade);
    open('qa');
    await refreshAccount('qa');
    expect(equippedTone(inventory().equipped.theme, prefs().prefs.theme_color)?.title).toBe(
      'Cobalto',
    );
    expect(inventory().owned.filter((id) => id === choice.id)).toHaveLength(1);
    expect(profile().profile?.xp).toBe(0);
  } finally {
    save.mockRestore();
  }
});

it('recupera un canje remoto en la tienda sin recargar la biblioteca ni el plan', async () => {
  await refreshAccount('qa');
  purchased = true;
  shade = '#1251F3';
  jest.clearAllMocks();
  await Promise.all([refreshShop('qa'), refreshShop('qa')]);
  expect(profile().profile).toMatchObject({ xp: 0, avatar_url: 'foto' });
  expect(prefs().prefs.theme_color).toBe(shade);
  expect(inventory().equipped.theme).toBe('theme-blue');
  expect(inventory().isOwned('theme-blue')).toBe(true);
  expect(tables.mock.calls.map(([table]) => table).sort()).toEqual([
    'owned_rewards',
    'profiles',
    'user_prefs',
  ]);
  expect(supabase.rpc).not.toHaveBeenCalled();
});

it('protege cambios sin conexión y descarta el saldo de una sesión anterior', async () => {
  await refreshAccount('qa');
  purchased = true;
  const tablesPending = jest
    .spyOn(queue, 'pendingMutationTables')
    .mockResolvedValueOnce(new Set(['profiles', 'user_prefs']));
  try {
    await refreshShop('qa');
    expect(profile().profile?.xp).toBe(250);
    expect(prefs().prefs.theme_color).toBe('#22C55E');
    expect(inventory().equipped.theme).toBe('theme-blue');
  } finally {
    tablesPending.mockRestore();
  }
  const resume = pause();
  const old = refreshShop('qa');
  await new Promise((resolve) => setTimeout(resolve, 0));
  open('guest');
  resume();
  await old;
  expect(profile().profile?.id).toBe('local');
  expect(prefs().prefs.user_id).toBe('local');
  expect(inventory().isOwned('theme-blue')).toBe(false);
});
