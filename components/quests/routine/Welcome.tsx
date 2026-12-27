import React, { useState } from 'react';
import { Linking, Platform, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { anchors, googleReminder, icsReminder } from '../../../lib/routine';
import { useReaderSettings } from '../../../store/useReaderSettings';
import { Icon } from '../../ui/Icon';
import { useAppearance } from '../useAppearance';
import { Button, choiceProps, font, Link, sub, u } from '../ui';

function addReminder(hour: number) {
  const now = Date.now();
  if (Platform.OS !== 'web') {
    Linking.openURL(googleReminder(hour, now, 'https://lectorapp.space/hoy')).catch(() => {});
    return;
  }
  const link = window.location.origin + '/hoy';
  if (!/iPhone|iPad|Macintosh/.test(navigator.userAgent)) {
    window.open(googleReminder(hour, now, link), '_blank', 'noopener');
    return;
  }
  // Apple's calendar opens the file directly.
  const url = URL.createObjectURL(
    new Blob([icsReminder(hour, now, link)], { type: 'text/calendar;charset=utf-8' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lectorapp.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function Welcome({ owner }: { owner: string }) {
  const [index, pick] = useState<number>();
  const [asked, ask] = useState(false);
  const { accent, tint } = useAppearance();
  const chosen = index === undefined ? undefined : anchors[index];
  const begin = () => {
    if (!chosen) return;
    const { readers, save } = useReaderSettings.getState();
    save(owner, {
      routine: { log: readers[owner]?.routine?.log ?? [], anchor: chosen.id, set: Date.now() },
    });
  };
  if (owner === 'guest' && !asked)
    return (
      <>
        <Text accessibilityRole="header" style={u.h1}>
          Tres minutos al día, una historia
        </Text>
        <Text style={u.body}>
          Cada sesión tiene un calentamiento corto, un trozo de «La llave del 4B» y unas preguntas.
          Con el tiempo leerás trozos más largos.
        </Text>
        <Text style={u.body}>
          Crea una cuenta para guardar tu progreso. Sin cuenta, se queda solo en este dispositivo.
        </Text>
        <Button label="Crear cuenta" run={() => router.push('/(auth)/register')} />
        <Button label="Ya tengo cuenta" secondary run={() => router.push('/(auth)/login')} />
        <Link label="Probar sin cuenta" run={() => ask(true)} />
      </>
    );
  return (
    <>
      <Text style={u.note}>Solo el primer día</Text>
      <Text accessibilityRole="header" style={[u.h1, { fontSize: 32, lineHeight: 38 }]}>
        ¿Cuándo vas a leer?
      </Text>
      <Text style={u.body}>Son unos tres minutos. Únelos a algo que ya haces todos los días.</Text>
      <View style={{ gap: 10 }}>
        {anchors.map((a, i) => (
          <Pressable
            key={a.id}
            {...choiceProps(i === index)}
            onPress={() => pick(i)}
            style={[
              u.between,
              {
                minHeight: 60,
                paddingHorizontal: 18,
                borderRadius: 18,
                borderWidth: 2,
                backgroundColor: i === index ? tint : '#FFFFFF',
                borderColor: i === index ? accent : '#E4E3D8',
              },
            ]}
          >
            <Text style={[u.body, { fontFamily: font.bodyBold, flex: 1 }]}>{a.id}</Text>
            {i === index && <Icon name="checkmark" size={22} color={accent} />}
          </Pressable>
        ))}
      </View>
      {chosen && (
        <Link
          icon="calendar-outline"
          label={`Añadir a mi calendario, a las ${chosen.hour}:00`}
          run={() => addReminder(chosen.hour)}
        />
      )}
      <View style={{ backgroundColor: tint, borderRadius: 18, padding: 16, gap: 4 }}>
        <Text style={[u.body, { fontFamily: font.bodyBold }]}>
          Si un día fallas, no pierdes nada
        </Text>
        <Text style={[u.body, { color: sub }]}>La historia te espera donde la dejaste.</Text>
      </View>
      <Button label="Guardar y empezar" disabled={!chosen} run={begin} />
    </>
  );
}
