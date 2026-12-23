import React from 'react';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { supabase } from '../supabase';
import { redirectParams, signInWithGoogleNative } from '../authRedirect';
import { redirectSystemPath } from '../../app/+native-intent';
import LoginScreen from '../../app/(auth)/login';
import RegisterScreen from '../../app/(auth)/register';

jest.mock('../supabase', () => ({
  supabase: { auth: { signInWithOAuth: jest.fn(), setSession: jest.fn() } },
}));
jest.mock('expo-web-browser', () => ({
  maybeCompleteAuthSession: jest.fn(),
  openAuthSessionAsync: jest.fn(),
}));
jest.mock('expo-linking', () => ({
  ...jest.requireActual('expo-linking'),
  createURL: (path: string) => `lectorapp://${path}`,
}));
jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
jest.mock('../../components/quests/Access', () => ({ Access: () => null }));
const { Access } = jest.requireMock('../../components/quests/Access');
const { act, create } = jest.requireActual('react-test-renderer');

const oauth = supabase.auth.signInWithOAuth as jest.Mock;
const setSession = supabase.auth.setSession as jest.Mock;
const browser = WebBrowser.openAuthSessionAsync as jest.Mock;
const back = 'lectorapp://google-auth';
const tokens = 'access_token=aaa.bbb-c_d.eee&refresh_token=rrr';
const session = { access_token: 'aaa.bbb-c_d.eee', refresh_token: 'rrr' };

beforeEach(() => {
  jest.clearAllMocks();
  oauth.mockResolvedValue({ data: { url: 'https://auth.test/google' }, error: null });
  setSession.mockResolvedValue({ data: {}, error: null });
});

test.each([
  ['# (flujo implícito)', `${back}#${tokens}&token_type=bearer`],
  ['?', `${back}?${tokens}`],
  ['? y # a la vez', `${back}?origen=app#${tokens}`],
])('lee los tokens tras %s', (_, url) => {
  expect(redirectParams(url)).toEqual({
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    error: null,
  });
});

test('abre la sesión con la URL que devuelve Supabase', async () => {
  browser.mockResolvedValue({ type: 'success', url: `${back}#${tokens}` });
  await signInWithGoogleNative();
  expect(browser).toHaveBeenCalledWith('https://auth.test/google', back);
  expect(setSession).toHaveBeenCalledWith(session);
});

test.each([
  ['sin tokens', { type: 'success', url: back }, 'No se completó'],
  ['solo con access_token', { type: 'success', url: `${back}#access_token=a` }, 'No se completó'],
  [
    'con un rechazo en ? y #',
    { type: 'success', url: `${back}/?error=access_denied#error=access_denied&sb=` },
    'access_denied',
  ],
  ['al cerrar el navegador', { type: 'cancel' }, 'No se completó'],
  ['al volver sin redirección en Android', { type: 'dismiss' }, 'No se completó'],
])('falla %s y no abre sesión', async (_, result, message) => {
  browser.mockResolvedValue(result);
  await expect(signInWithGoogleNative()).rejects.toThrow(message);
  expect(setSession).not.toHaveBeenCalled();
});

test('propaga el rechazo de Supabase a los tokens', async () => {
  browser.mockResolvedValue({ type: 'success', url: `${back}#${tokens}` });
  setSession.mockResolvedValue({ data: {}, error: new Error('caducado') });
  await expect(signInWithGoogleNative()).rejects.toThrow('caducado');
});

describe.each([
  ['login', LoginScreen],
  ['registro', RegisterScreen],
])('pantalla de %s', (_, Screen) => {
  const press = async () => {
    let tree: any;
    await act(async () => {
      tree = create(<Screen />);
    });
    await act(async () => {
      await tree.root.findByType(Access).props.google();
    });
    const { error, busy } = tree.root.findByType(Access).props;
    act(() => tree.unmount());
    return { error, busy };
  };

  test('entra en la app con los tokens tras #', async () => {
    expect(Platform.OS).not.toBe('web');
    browser.mockResolvedValue({ type: 'success', url: `${back}#${tokens}` });
    expect(await press()).toEqual({ error: '', busy: false });
    expect(setSession).toHaveBeenCalledWith(session);
    expect(router.replace).toHaveBeenCalledWith('/(tabs)/ruta');
  });

  test('muestra el error y no navega si no llega la sesión', async () => {
    browser.mockResolvedValue({ type: 'success', url: back });
    const { error, busy } = await press();
    expect(error).toContain('No se completó el acceso con Google');
    expect(busy).toBe(false);
    expect(router.replace).not.toHaveBeenCalled();
  });
});

test('Expo Router ignora el retorno de Google y respeta los demás enlaces', () => {
  const go = (path: string, initial = false) => redirectSystemPath({ path, initial });
  expect(go(`${back}#${tokens}`)).toBe('');
  expect(go(`exp://192.168.1.2:8081/--/google-auth#${tokens}`)).toBe('');
  expect(go(`${back}/?error=access_denied#error=access_denied&sb=`, true)).toBe('/');
  expect(go(`lectorapp://reset-password#${tokens}`)).toBe(`lectorapp://reset-password#${tokens}`);
  expect(go('lectorapp://otra?volver=google-auth')).toBe('lectorapp://otra?volver=google-auth');
});
