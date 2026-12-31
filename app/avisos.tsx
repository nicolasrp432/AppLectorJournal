import React from 'react';
import { ActivityIndicator, Platform, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Reminder, useReminder } from '../components/quests/routine/Reminder';
import { Button, Link, teal, u } from '../components/quests/ui';
import { useAppearance } from '../components/quests/useAppearance';
import { anchorHour } from '../lib/routine';
import { pushSupport } from '../lib/push';
import { useReader } from '../store/useReaderSettings';
import { useTrail } from '../store/useTrail';

export default function RemindersScreen() {
  const owner = useTrail((s) => (s.ready ? s.owner : null)) ?? '';
  const { routine } = useReader();
  const [hour, change] = useReminder(owner || 'guest');
  const { paper } = useAppearance();
  const waiting = !owner || (hour === undefined && pushSupport() === 'ready');
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <ScrollView
        contentContainerStyle={{
          width: '100%',
          maxWidth: 620,
          alignSelf: 'center',
          padding: 20,
          gap: 18,
        }}
      >
        <View style={u.row}>
          <Link
            icon="arrow-back"
            label="Volver"
            run={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/ruta'))}
          />
        </View>
        {owner === 'guest' ? (
          <View style={[u.card, { gap: 12 }]}>
            <Text accessibilityRole="header" style={u.h2}>
              Los avisos necesitan una cuenta
            </Text>
            <Text style={u.body}>Así sabemos si ya has entrenado ese día y no te molestamos.</Text>
            <Button label="Crear cuenta" run={() => router.push('/(auth)/register')} />
          </View>
        ) : waiting ? (
          <ActivityIndicator color={teal} />
        ) : (
          <Reminder
            key={owner}
            start={anchorHour(routine?.anchor)}
            hour={hour ?? null}
            change={change}
          />
        )}
        {Platform.OS==='web'&&!!owner&&owner!=='guest'&&<View style={[u.card,{gap:10}]}>
          <Text accessibilityRole="header" style={u.h2}>Academia · Avisos de Peter</Text>
          <Text style={u.body}>Consejos de lectura, tu hora de foco y el reto entre amigos.</Text>
          <Button label="Configurar en el aula" run={()=>router.push('/aula?vista=habitos&avisos=1')} />
        </View>}
      </ScrollView>
    </SafeAreaView>
  );
}
