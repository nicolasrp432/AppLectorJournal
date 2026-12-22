import React from 'react';
import { Linking, Platform, Text } from 'react-native';
import { font, ink, u } from './ui';

const site = 'https://lectorapp.space';
const href = (page: 'privacidad' | 'terminos') => (Platform.OS === 'web' ? '/' : site + '/') + page;

function Page({ page, children }: { page: 'privacidad' | 'terminos'; children: string }) {
  return (
    <Text
      accessibilityRole="link"
      // A new tab on the web, so a half-written form is not lost.
      {...(Platform.OS === 'web'
        ? { href: href(page), hrefAttrs: { target: '_blank', rel: 'noopener' } }
        : { onPress: () => void Linking.openURL(href(page)).catch(() => {}) })}
      style={{ fontFamily: font.bodyBold, color: ink, textDecorationLine: 'underline' }}
    >
      {children}
    </Text>
  );
}

// `agree` is the notice next to the buttons that create an account.
export function LegalNote({ agree }: { agree?: boolean }) {
  return agree ? (
    <Text style={[u.note, { textAlign: 'center' }]}>
      Al continuar confirmas que tienes 18 años o más y aceptas los{' '}
      <Page page="terminos">Términos</Page>. Lee cómo cuidamos tus datos en la{' '}
      <Page page="privacidad">Política de privacidad</Page>.
    </Text>
  ) : (
    <Text style={[u.note, { textAlign: 'center', lineHeight: 26 }]}>
      <Page page="privacidad">Política de privacidad</Page>
      {'   ·   '}
      <Page page="terminos">Términos</Page>
    </Text>
  );
}
