import React, { useState, useEffect } from 'react';
import { Platform } from 'react-native';
import { Recovery } from '../../components/quests/Recovery';
import * as Linking from 'expo-linking';
import { supabase } from '../../lib/supabase';
export default function ResetPasswordScreen() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const currentUrl = Linking.useURL();

  // Procesar enlace de recuperación en plataformas nativas
  useEffect(() => {
    async function handleIncomingDeepLink() {
      if (Platform.OS === 'web' || !currentUrl) return;

      // Supabase a veces envía los tokens en la parte hash (#access_token=...)
      // Reemplazamos '#' por '?' para que Linking.parse lea los parámetros como queryParams
      const sanitized = currentUrl.replace('#', '?');
      const parsed = Linking.parse(sanitized);

      const accessToken = parsed.queryParams?.access_token;
      const refreshToken = parsed.queryParams?.refresh_token;

      if (accessToken && refreshToken) {
        setSessionLoading(true);
        setError('');

        const { error: sessionErr } = await supabase.auth.setSession({
          access_token: String(accessToken),
          refresh_token: String(refreshToken),
        });

        setSessionLoading(false);

        if (sessionErr) {
          setError(
            'El enlace de recuperación ha expirado o es inválido. Por favor, solicita uno nuevo.',
          );
        }
      }
    }

    handleIncomingDeepLink();
  }, [currentUrl]);

  const handleResetPassword = async () => {
    const pwd = password.trim();
    const confPwd = confirmPassword.trim();

    if (!pwd || !confPwd) {
      setError('Por favor, completa ambos campos.');
      return;
    }

    if (pwd.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (pwd !== confPwd) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Validar si realmente hay una sesión de recuperación activa
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        throw new Error(
          'No hay ninguna sesión activa para recuperar la contraseña. Vuelve a solicitar el enlace.',
        );
      }

      const { error: updateErr } = await supabase.auth.updateUser({
        password: pwd,
      });

      if (updateErr) {
        throw updateErr;
      }

      // Cerrar sesión para limpiar cualquier token temporal y forzar un login limpio
      await supabase.auth.signOut();

      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Ocurrió un error al actualizar tu contraseña.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Recovery
      success={success}
      error={error}
      busy={loading || sessionLoading}
      submit={handleResetPassword}
      fields={[
        { label: 'Nueva contraseña', value: password, change: setPassword },
        { label: 'Confirmar contraseña', value: confirmPassword, change: setConfirmPassword },
      ]}
    />
  );
}
