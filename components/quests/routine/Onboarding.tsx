import React, { useState } from 'react';
import { Linking, Platform, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { anchors, googleReminder, icsReminder } from '../../../lib/routine';
import { pushSupport } from '../../../lib/push';
import { adoptGuestRoutine, useReaderSettings } from '../../../store/useReaderSettings';
import { Icon } from '../../ui/Icon';
import { useAppearance } from '../useAppearance';
import { Button, choiceProps, font, Link, u } from '../ui';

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

// Asked after the first session, when there is already something to come back to.
export function Anchor({ owner }: { owner: string }) {
  const [index, pick] = useState<number>();
  const { accent, tint } = useAppearance();
  const chosen = index === undefined ? undefined : anchors[index];
  const confirm = () => {
    if (!chosen) return;
    const { readers, save } = useReaderSettings.getState();
    save(owner, {
      routine: { log: readers[owner]?.routine?.log ?? [], anchor: chosen.id, set: Date.now() },
    });
  };
  return (
    <View style={[u.card, { gap: 12 }]}>
      <Text accessibilityRole="header" style={u.h2}>
        ¿Cuándo seguirás mañana?
      </Text>
      <Text style={u.body}>Únelo a algo que ya haces todos los días.</Text>
      <View style={{ gap: 8 }}>
        {anchors.map((a, i) => (
          <Pressable
            key={a.id}
            {...choiceProps(i === index)}
            onPress={() => pick(i)}
            style={[
              u.between,
              {
                minHeight: 52,
                paddingHorizontal: 16,
                borderRadius: 16,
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
        <>
          {(owner === 'guest' || !['ready', 'install'].includes(pushSupport())) && (
            <Link
              icon="calendar-outline"
              label={`Avisarme en mi calendario, a las ${chosen.hour}:00`}
              run={() => addReminder(chosen.hour)}
            />
          )}
          <Button label="Guardar" run={confirm} />
        </>
      )}
      <Text style={u.note}>Si un día no puedes, la historia te espera donde la dejaste.</Text>
    </View>
  );
}

export function SaveProgress() {
  return (
    <View style={[u.card, { gap: 12 }]}>
      <Text accessibilityRole="header" style={u.h2}>
        No pierdas tu sitio
      </Text>
      <Text style={u.body}>
        Tu historia solo está en este dispositivo. Con una cuenta gratis la sigues en cualquiera y
        podemos avisarte cada día.
      </Text>
      <Button label="Crear cuenta" run={() => router.push('/(auth)/register')} />
      <Link label="Ya tengo cuenta" run={() => router.push('/(auth)/login')} />
    </View>
  );
}

export function AdoptProgress({ owner, sessions }: { owner: string; sessions: number }) {
  return (
    <View style={[u.card, { gap: 12 }]}>
      <Text accessibilityRole="header" style={u.h2}>
        Hay una historia empezada
      </Text>
      <Text style={u.body}>
        En este dispositivo hay{' '}
        {sessions === 1 ? 'una sesión hecha' : `${sessions} sesiones hechas`} sin cuenta. Si son
        tuyas, pásalas a la tuya y sigue por ahí.
      </Text>
      <Button label="Son mías, seguir por ahí" run={() => adoptGuestRoutine(owner)} />
    </View>
  );
}
