import { afterLogin } from '../../lib/lectorlab';
import React, { useState } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { supabase } from '../../lib/supabase';
import { Access } from '../../components/quests/Access';

WebBrowser.maybeCompleteAuthSession();

export default function RegisterScreen() {
  const [name,     setName]     = useState('');
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  const [confirmed, setConfirmed] = useState(false);
  const handleRegister = async () => {
    if (!name.trim()) { setError('Ingresa tu nombre'); return; }
    if (!email.trim()) { setError('Ingresa tu correo'); return; }
    if (password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres'); return; }
    if (loading) return;
    setLoading(true);
    setError('');
    try {
      const { data, error: err } = await supabase.auth.signUp({
        email:email.trim(),
        password,
        options: {
          data: { name },
          emailRedirectTo: Platform.OS === 'web'
            ? window.location.origin + (afterLogin()==='/cuenta' ? '/cuenta' : '')
            : undefined,
        },
      });

      if (err) {
        // Translate common Supabase errors to Spanish
        const msg = err.message.toLowerCase();
        if (msg.includes('already registered') || msg.includes('already been registered')) {
          setError('Este correo ya está registrado. Intenta iniciar sesión.');
        } else if (msg.includes('sending confirmation') || msg.includes('confirmation email')) {
          // Email was created but confirmation email failed (SMTP issue)
          // Try to sign in directly
          const { error: loginErr } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (!loginErr) {
            router.replace(afterLogin());
            return;
          }
          setError('Cuenta creada pero hubo un error con el correo de confirmación. Intenta iniciar sesión.');
        } else if (msg.includes('password') && msg.includes('characters')) {
          setError('La contraseña debe tener al menos 6 caracteres');
        } else if (msg.includes('valid email') || msg.includes('invalid')) {
          setError('Ingresa un correo electrónico válido');
        } else if (msg.includes('signups not allowed') || msg.includes('disabled')) {
          setError('El registro por email está temporalmente deshabilitado. Usa Google para registrarte.');
        } else {
          setError(err.message);
        }
        return;
      }

      // Success — user is confirmed or auto-confirmed
      if (data?.session) {
        router.replace(afterLogin());
      } else {
        setConfirmed(true);
      }
    } catch (e: any) {
      setError(e.message || 'Error al crear la cuenta');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    setError('');
    try {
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
      if (Platform.OS !== 'web') {
        setLoading(false);
      }
    }
  };

  return <Access email={email} setEmail={setEmail} password={password} setPassword={setPassword}
    error={error} busy={loading} google={handleGoogle} name={name} setName={setName} confirmed={confirmed} submit={handleRegister}/>;
}
