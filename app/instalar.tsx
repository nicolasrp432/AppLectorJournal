import { OfflineStatus } from '../components/quests/OfflineStatus';
import React, { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, router } from 'expo-router';
import { Icon as Ionicons } from '../components/ui/Icon';
import { device, inApp, useInstall } from '../lib/install';
import { Wordmark } from '../components/quests/Guide';
import {
  Button,
  Link,
  choiceProps,
  font,
  ink,
  paper,
  teal,
  u,
  type Icon,
} from '../components/quests/ui';

const platforms = { ios: 'iPhone / iPad', android: 'Android', desktop: 'Ordenador' };
const guides: Record<keyof typeof platforms, [Icon, string, string][]> = {
  ios: [
    [
      'share-outline',
      'Abre esta página en Safari',
      'Toca Compartir. Si no aparece, abre el menú de página.',
    ],
    [
      'add-circle-outline',
      'Añade el icono',
      'Busca «Añadir a pantalla de inicio». Si falta, toca «Editar acciones» al final de la lista.',
    ],
    [
      'checkmark-circle-outline',
      'Confirma con «Añadir»',
      'Si aparece «Abrir como app web», déjalo activado.',
    ],
  ],
  android: [
    [
      'ellipsis-vertical',
      'Abre esta página en Chrome',
      'Toca los tres puntos junto a la barra de direcciones.',
    ],
    [
      'download-outline',
      'Elige la instalación',
      'Busca «Instalar aplicación», «Instalar y crear acceso directo» o «Añadir a pantalla de inicio».',
    ],
    [
      'checkmark-circle-outline',
      'Confirma en el móvil',
      'Toca «Instalar» o «Añadir». Si solo aparece «Crear acceso directo», también sirve para abrir la web.',
    ],
  ],
  desktop: [
    [
      'desktop-outline',
      'En Chrome o Edge',
      'Busca el icono de instalación en la barra de direcciones o la opción de instalar en el menú del navegador.',
    ],
    [
      'share-outline',
      'En Safari para Mac',
      'Abre Archivo y elige «Añadir al Dock» si está disponible.',
    ],
  ],
};

export default function InstallPage() {
  const { width } = useWindowDimensions();
  const wide = width >= 820;
  const { status, request } = useInstall();
  const [selected, select] = useState<keyof typeof platforms>(device);
  const [copied, copy] = useState('');
  const [openedInstalled] = useState(status === 'installed');
  if (openedInstalled) return <Redirect href="/(auth)/welcome" />;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(auth)/welcome'));
  const done = status === 'installed' || status === 'accepted';
  const qr = device === 'desktop';
  const address = 'https://lectorapp.space/instalar';
  const transfer = qr ? (
    <View
      style={{
        alignItems: 'center',
        gap: 12,
        backgroundColor: teal,
        padding: wide ? 30 : 20,
        borderRadius: 26,
      }}
    >
      <Text style={[u.h2, { color: paper, textAlign: 'center' }]}>Llévala al móvil</Text>
      <Text style={[u.body, { color: '#D9EADF', textAlign: 'center', maxWidth: 276 }]}>
        Escanea el código con la cámara y abre el enlace en Safari o Chrome.
      </Text>
      <Image
        source={{ uri: '/install/qr.png' }}
        accessibilityLabel="QR para abrir lectorapp.space/instalar"
        style={{
          width: wide ? 205 : 164,
          height: wide ? 205 : 164,
          borderRadius: 16,
          backgroundColor: 'white',
        }}
      />
      <Text selectable style={[u.note, { color: paper }]}>
        lectorapp.space/instalar
      </Text>
    </View>
  ) : null;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: wide ? 42 : 20,
          paddingBottom: 32,
          maxWidth: 1090,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        <View style={[u.between, { paddingVertical: 12 }]}>
          <Wordmark />
          <Link label="Volver" icon="arrow-back" run={back} />
        </View>
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: wide ? 'row' : 'column',
            paddingTop: 16,
            gap: wide ? 56 : 24,
          }}
        >
          <View style={{ flexShrink: 1, gap: 18, width: '100%', maxWidth: 530 }}>
            <View style={[u.row, { gap: 16 }]}>
              <Image
                source={{ uri: '/install/app-192.png' }}
                style={{ height: 66, width: 66, borderRadius: 16 }}
              />
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={u.label}>LectorLab</Text>
                <Text
                  accessibilityRole="header"
                  style={[u.h1, { fontSize: wide ? 36 : 28, lineHeight: wide ? 42 : 34 }]}
                >
                  {done ? 'Tu acceso a LectorApp' : 'Instalar LectorApp'}
                </Text>
              </View>
            </View>
            <OfflineStatus/>
            {done ? (
              <View accessibilityLiveRegion="polite" style={u.card}>
                <Text style={u.body}>
                  {status === 'installed'
                    ? 'LectorApp se ha instalado.'
                    : 'Has aceptado la instalación. Cuando termine, abre LectorApp desde su icono.'}
                </Text>
              </View>
            ) : (
              <>
                <Text style={u.body}>
                  Abre tu ruta con un toque. Las mejoras llegan al volver a abrir la app con
                  conexión a internet.
                </Text>
                {(status === 'ready' || status === 'prompting') && (
                  <Button
                    label="Instalar en este dispositivo"
                    icon="download-outline"
                    disabled={status === 'prompting'}
                    run={() => void request()}
                  />
                )}
                {inApp && (
                  <View style={u.card}>
                    <Text style={u.body}>
                      Estás en un navegador integrado. Copia el enlace y ábrelo en{' '}
                      {device === 'ios' ? 'Safari' : 'Chrome'}.
                    </Text>
                    <Link
                      label="Copiar enlace"
                      icon="copy-outline"
                      run={async () => {
                        try {
                          await navigator.clipboard.writeText(address);
                          copy('Enlace copiado.');
                        } catch {
                          copy(address);
                        }
                      }}
                    />
                    {!!copied && (
                      <Text accessibilityLiveRegion="polite" selectable style={u.note}>
                        {copied}
                      </Text>
                    )}
                  </View>
                )}
                <View
                  style={{
                    flexDirection: 'row',
                    borderRadius: 15,
                    padding: 4,
                    backgroundColor: '#E7EBE2',
                  }}
                >
                  {(Object.keys(platforms) as (keyof typeof platforms)[]).map((key) => (
                    <Pressable
                      key={key}
                      {...choiceProps(key === selected)}
                      onPress={() => select(key)}
                      style={{
                        flex: 1,
                        minHeight: 44,
                        justifyContent: 'center',
                        borderRadius: 11,
                        backgroundColor: selected === key ? teal : 'transparent',
                      }}
                    >
                      <Text
                        style={{
                          textAlign: 'center',
                          fontFamily: font.bodyBold,
                          color: selected === key ? 'white' : ink,
                          fontSize: width < 385 ? 12 : 14,
                        }}
                      >
                        {platforms[key]}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <View style={[u.card, { gap: 18 }]} accessibilityLiveRegion="polite">
                  {guides[selected].map(([icon, title, body]) => (
                    <View key={title} style={{ flexDirection: 'row', gap: 12 }}>
                      <View
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 13,
                          backgroundColor: '#F7E5D2',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons name={icon} color="#96401A" size={21} />
                      </View>
                      <View style={{ flex: 1, gap: 3 }}>
                        <Text style={[u.body, { fontFamily: font.bodyBold }]}>{title}</Text>
                        <Text style={u.note}>{body}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </>
            )}
            <Text style={u.note}>
              Si te pide iniciar sesión, usa la misma cuenta para recuperar tu progreso y tus XP. La
              partida de invitado se guarda en el navegador.
            </Text>
            <Link
              label="Abrir LectorApp"
              icon="arrow-forward"
              run={() => router.replace('/(auth)/welcome')}
            />
          </View>
          {transfer}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
