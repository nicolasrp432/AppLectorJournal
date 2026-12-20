import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { usePlan } from './LearningPlan';
import { extended } from '../../lib/learningPlan';
import { dailyCoach, extraPractice, stepTitle } from '../../lib/dailyCoach';
import { useReader } from '../../store/useReaderSettings';
import { useAdventure, useAppearance } from './useAppearance';
import { font, u, useNow } from './ui';

export function DailyPractice() {
  const { accent, tint } = useAppearance();
  const reader = useReader();
  const now = Math.max(useNow(), Date.now());
  const access = usePlan();
  const { earned: points } = useAdventure();
  const base = dailyCoach(reader, now, extended(access));
  const extra = access === 'free' ? extraPractice(reader, now, points, base) : undefined;
  const { minutes, count, total, next } = extra ?? base;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/entrenamiento')}
      style={({ pressed }) => [
        u.row,
        { padding: 15, borderRadius: 18, backgroundColor: tint, opacity: pressed ? 0.76 : 1 },
      ]}
    >
      <Ionicons name={next ? 'timer-outline' : 'checkmark-circle'} size={26} color={accent} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[u.label, { color: accent }]}>
          {extra ? 'Ronda extra' : 'Sesión de hoy'} · {minutes} min
        </Text>
        <Text style={[u.body, { fontFamily: font.bodyBold }]}>
          {next ? stepTitle(next) : 'Sesión terminada'}
        </Text>
      </View>
      <Text style={[u.note, { color: accent, fontFamily: font.bodyBold }]}>
        {count}/{total}
      </Text>
      <Ionicons name="chevron-forward" color={accent} size={19} />
    </Pressable>
  );
}
