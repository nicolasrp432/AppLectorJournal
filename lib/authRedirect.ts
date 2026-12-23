import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from './supabase';

/** Ruta de retorno del acceso con Google. Debe estar en las Redirect URLs de Supabase. */
const googlePath = 'google-auth';
const incomplete = 'No se completó el acceso con Google. Inténtalo de nuevo.';

/**
 * Lee los parámetros con los que Supabase vuelve a la app. El flujo implícito
 * (el de lib/supabase.ts) los envía tras '#', que Linking.parse no lee.
 */
export function redirectParams(url: string) {
  const params = Linking.parse(url.replace('#', url.includes('?') ? '&' : '?')).queryParams ?? {};
  const read = (key: string) => {
    const value = params[key];
    return typeof value === 'string' && value ? value : null;
  };
  return {
    accessToken: read('access_token'),
    refreshToken: read('refresh_token'),
    error: read('error_code') ?? read('error'),
  };
}

/** El retorno de Google lo consume signInWithGoogleNative; no es una pantalla. */
export function isGoogleReturn(url: string) {
  return new RegExp(`(^|/)${googlePath}/?([?#]|$)`).test(url);
}

/** Acceso con Google en iOS y Android. Termina con sesión o lanza un error para mostrar. */
export async function signInWithGoogleNative() {
  const redirectTo = Linking.createURL(googlePath);
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;
  if (!data?.url) throw new Error(incomplete);

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  // Cerrar el navegador y una Redirect URL sin autorizar en Supabase llegan
  // igual (cancel/dismiss), así que en ambos casos se avisa.
  if (result.type !== 'success') throw new Error(incomplete);

  const { accessToken, refreshToken, error: reason } = redirectParams(result.url);
  if (reason) throw new Error(`${incomplete} (${reason})`);
  if (!accessToken || !refreshToken) throw new Error(incomplete);

  const { error: sessionError } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (sessionError) throw sessionError;
}
