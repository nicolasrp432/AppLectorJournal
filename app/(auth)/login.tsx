import { afterLogin } from '../../lib/lectorlab';
import React, { useState } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { supabase } from '../../lib/supabase';
import { Access } from '../../components/quests/Access';

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  const handleLogin = async () => {
    if (!email.trim()) { setError('Ingresa tu correo'); return; }
    if (!password.trim()) { setError('Ingresa tu contraseña'); return; }
    if (loading) return;
    setLoading(true);
    setError('');
    const { error: err } = await supabase.auth.signInWithPassword({ email:email.trim(), password }).catch(()=>({error:{message:'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.'}}));
    setLoading(false);
    if (err) {
      const msg = err.message.toLowerCase();
      if (msg.includes('invalid login') || msg.includes('invalid credentials')) {
        setError('Correo o contraseña incorrectos');
      } else if (msg.includes('email not confirmed')) {
        setError('Tu email aún no está confirmado. Revisa tu bandeja de entrada.');
      } else if (msg.includes('disabled')) {
        setError('El inicio de sesión por email está deshabilitado. Usa Google.');
      } else {
        setError(err.message);
      }
      return;
    }
    router.replace(afterLogin());
  };

  const handleGoogle = async () => {
    setLoading(true);
    setError('');
    try {
      // 1. Manejo para plataforma Web (Redirección directa del navegador)
      if (Platform.OS === 'web') {
        const { error: oauthErr } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: window.location.origin + (afterLogin()==='/cuenta' ? '/cuenta' : ''),
          },
        });
        if (oauthErr) throw oauthErr;
        return;
      }

      // 2. Manejo para plataforma Móvil Nativa (iOS / Android)
      const redirectUrl = Linking.createURL('google-auth');
      
      const { data, error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          skipBrowserRedirect: true,
        },
      });

      if (oauthErr) throw oauthErr;

      if (data?.url) {
        const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUrl);
        
        if (result.type === 'success' && result.url) {
          const parsedUrl = Linking.parse(result.url);
          const { access_token, refresh_token } = parsedUrl.queryParams || {};
          
          if (access_token && refresh_token) {
            const { error: sessionErr } = await supabase.auth.setSession({
              access_token: String(access_token),
              refresh_token: String(refresh_token),
            });
            if (sessionErr) throw sessionErr;
            router.replace(afterLogin());
          }
        }
      }
    } catch (err: any) {
      setLoading(false);
      setError(err.message || 'Error al iniciar sesión con Google.');
    } finally {
      // Nota: En web, redireccionamos fuera, por lo que loading puede quedar en true hasta salir
      if (Platform.OS !== 'web') {
        setLoading(false);
      }
    }
  };


  return <Access email={email} setEmail={setEmail} password={password} setPassword={setPassword}
    error={error} busy={loading} google={handleGoogle} submit={handleLogin}/>;
}
