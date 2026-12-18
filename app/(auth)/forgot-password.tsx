import React, { useState } from 'react';
import { Platform } from 'react-native';
import { Recovery } from '../../components/quests/Recovery';
import * as Linking from 'expo-linking';
import { supabase } from '../../lib/supabase';
export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleResetRequest = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Por favor, ingresa tu correo electrónico');
      return;
    }

    // Validación básica de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setError('Por favor, ingresa un correo electrónico válido');
      return;
    }

    setLoading(true);
    setError('');

    try {
      let redirectTo = '';
      if (Platform.OS === 'web') {
        redirectTo = `${window.location.origin}/reset-password`;
      } else {
        redirectTo = Linking.createURL('reset-password');
      }

      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo,
      });

      if (resetErr) {
        throw resetErr;
      }

      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Ocurrió un error al enviar el correo de recuperación.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Recovery
      success={success}
      error={error}
      busy={loading}
      submit={handleResetRequest}
      fields={[{ label: 'Correo electrónico', value: email, change: setEmail }]}
    />
  );
}
