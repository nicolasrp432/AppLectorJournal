import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon as Ionicons } from '../ui/Icon';
import { router } from 'expo-router';
import { asLocalDate } from '../../lib/activity';
import { checkups } from '../../lib/adaptive';
import { useReader } from '../../store/useReaderSettings';
import { useAppearance } from './useAppearance';
import { font, u, useNow } from './ui';

export function LearningLink({ compact = false }: { compact?: boolean }) {
  const reader = useReader();
  const tick = useNow();
  const { accent, tint } = useAppearance();
  const state = checkups(reader.attempts ?? [], reader.checks ?? [], Math.max(tick, Date.now()));
  const label = state.probe
    ? 'Prueba de recuerdo disponible'
    : state.ready
      ? state.latest
        ? 'Ya toca tu diagnóstico semanal'
        : 'Mide tu lectura inicial'
      : 'Próximo diagnóstico · ' +
        asLocalDate(state.due).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  if (compact) {
    const reminder = state.probe || state.ready;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={'Mi aprendizaje. ' + label}
        onPress={() => router.push('/aprendizaje')}
        style={({ pressed }) => [u.row, { gap: 5, minHeight: 44, opacity: pressed ? 0.65 : 1 }]}
      >
        <Ionicons name="pulse-outline" size={18} color={accent} />
        <Text style={{ fontFamily: font.body, color: accent, fontSize: 13 }}>
          {state.probe ? 'Repasar ahora' : state.ready ? 'Diagnóstico' : 'Mi aprendizaje'}
        </Text>
        {!!reminder && (
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#A84B25' }} />
        )}
      </Pressable>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/aprendizaje')}
      style={({ pressed }) => [
        u.row,
        {
          minHeight: 80,
          paddingHorizontal: 14,
          gap: 12,
          borderRadius: 22,
          backgroundColor: '#EBEFFB',
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <View
        style={{
          backgroundColor: tint,
          borderRadius: 14,
          width: 40,
          height: 40,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name="pulse-outline" size={23} color={accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[u.body, { fontFamily: font.bodyBold }]}>Mi aprendizaje</Text>
        <Text style={u.note}>{label}</Text>
      </View>
      <Ionicons name="chevron-forward" size={19} color={accent} />
    </Pressable>
  );
}
