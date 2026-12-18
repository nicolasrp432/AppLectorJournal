import React from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Guide, Wordmark } from './Guide';
import { Button, Link, Reveal, paper, u, useReduced } from './ui';
import { art } from './Valley';

type RecoveryProps = {
  success: boolean;
  error: string;
  busy: boolean;
  submit: () => void;
  fields: { label: string; value: string; change: (s: string) => void }[];
};

export function Recovery({ success, error, busy, submit, fields }: RecoveryProps) {
  const reduced = useReduced();
  const wide = useWindowDimensions().width >= 920;
  const reset = fields.length === 2;
  const login = () => router.replace('/(auth)/login');
  const title = reset
    ? success
      ? 'Contraseña actualizada'
      : 'Nueva contraseña'
    : success
      ? 'Revisa tu correo'
      : 'Recupera el acceso';
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            width: '100%',
            maxWidth: 1200,
            alignSelf: 'center',
            flexGrow: 1,
            paddingHorizontal: wide ? 48 : 20,
            paddingVertical: 14,
          }}
        >
          <View style={u.between}>
            <Wordmark />
            <Link
              label="Volver"
              icon="arrow-back"
              run={() => (router.canGoBack() ? router.back() : login())}
            />
          </View>
          <View
            style={{
              flex: 1,
              flexDirection: wide ? 'row' : 'column',
              justifyContent: 'center',
              alignItems: 'center',
              gap: wide ? 64 : 12,
            }}
          >
            {wide && (
              <Image
                source={art.sea}
                style={{
                  width: '46%',
                  height: 480,
                  borderRadius: 24,
                  borderTopLeftRadius: 230,
                  borderTopRightRadius: 230,
                }}
              />
            )}
            <Reveal
              reduced={reduced}
              key={String(success)}
              style={{ width: '100%', maxWidth: 440, gap: 18, paddingVertical: 22, flexShrink: 1 }}
            >
              <Guide
                name="calm"
                size={76}
                interactive
                mood={success ? 'success' : error ? 'retry' : 'idle'}
              />
              <Text style={u.label}>Tu cuenta</Text>
              <Text style={u.h1} accessibilityRole="header">
                {title}
              </Text>
              <Text style={u.body}>
                {reset
                  ? success
                    ? 'Ya puedes entrar con tu nueva contraseña.'
                    : 'Usa al menos seis caracteres y repite la nueva contraseña para confirmarla.'
                  : success
                    ? 'Si hay una cuenta con ese correo, recibirás un enlace para elegir una contraseña nueva.'
                    : 'Escribe el correo de tu cuenta para recibir un enlace de recuperación.'}
              </Text>
              {success ? (
                <Button label="Ir al inicio de sesión" run={login} />
              ) : (
                <>
                  {fields.map((field, i) => (
                    <View key={field.label} style={{ gap: 6 }}>
                      <Text style={u.note}>{field.label}</Text>
                      <TextInput
                        autoCorrect={false}
                        autoCapitalize="none"
                        autoComplete={reset ? 'new-password' : 'email'}
                        keyboardType={reset ? 'default' : 'email-address'}
                        secureTextEntry={reset}
                        editable={!busy}
                        value={field.value}
                        onSubmitEditing={i === fields.length - 1 && !busy ? submit : undefined}
                        onChangeText={field.change}
                        style={[u.card, u.body, { padding: 13, minHeight: 52 }]}
                        accessibilityLabel={field.label}
                      />
                    </View>
                  ))}
                  {!!error && (
                    <Text accessibilityRole="alert" style={[u.body, { color: '#953719' }]}>
                      {error}
                    </Text>
                  )}
                  <Button
                    label={
                      busy ? 'Un momento…' : reset ? 'Guardar nueva contraseña' : 'Enviar enlace'
                    }
                    disabled={busy}
                    run={submit}
                  />
                </>
              )}
            </Reveal>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
