import { COLORS } from '../../constants/colors';
import React from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { usePlan } from './LearningPlan';
import { extended } from '../../lib/learningPlan';
import { dailyCoach, extraPractice, stepTitle } from '../../lib/dailyCoach';
import { useReader } from '../../store/useReaderSettings';
import { useAdventure, useAppearance } from './useAppearance';
import { Daylight, ReadingGuide } from './Daylight';
import { font, u, useNow } from './ui';

export function DailyPractice() {
  const { accent } = useAppearance();
  const reader = useReader();
  const now = Math.max(useNow(), Date.now());
  const access = usePlan();
  const { earned: points } = useAdventure();
  const base = dailyCoach(reader, now, extended(access));
  const extra = access === 'free' ? extraPractice(reader, now, points, base) : undefined;
  const { minutes, count, total, next } = extra ?? base;
  const { width, height, fontScale } = useWindowDimensions();
  const wide = width >= 980,
    small = width < 370 || fontScale > 1.18;
  const compact = !wide && height < 720;
  const guide = next
    ? (
        {
          center: 'calm',
          schulte: 'focus',
          shapes: 'focus',
          baseline: 'swift',
          rhythm: 'swift',
          check: 'memo',
          wordspan: 'memo',
          loci: 'loci',
          freereading: 'joy',
          review: 'memo',
        } as const
      )[next.id]
    : 'joy';
  const action = next ? (count ? 'Continuar' : 'Empezar') : 'Ver sesión';
  const size = wide ? 156 : small ? 84 : 110;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${extra ? 'Ronda extra' : 'Sesión de hoy'} · ${minutes} min · ${next ? stepTitle(next) : 'Sesión terminada'} · ${count} de ${total} · ${action}`}
      onPress={() => router.push('/entrenamiento')}
      style={({ pressed }) => [
        u.card,
        {
          flexGrow: 1,
          padding: wide ? 26 : compact ? 13 : 18,
          overflow: 'hidden',
          borderRadius: 27,
          minHeight: wide ? 208 : compact ? 136 : 166,
          justifyContent: 'center',
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <Daylight />
      <View
        style={{
          position: 'absolute',
          right: wide ? 42 : small ? 8 : 16,
          bottom: wide ? 34 : compact ? 22 : 29,
        }}
      >
        <ReadingGuide name={guide} size={size} />
      </View>
      <View style={{ gap: compact ? 5 : 9, marginRight: size - 6 }}>
        <Text
          style={[
            u.label,
            { color: '#295346', letterSpacing: small ? 0.4 : 1, fontSize: small ? 10 : 11 },
          ]}
        >
          {extra ? 'Ronda extra' : 'Sesión de hoy'} · {minutes} min
        </Text>
        <Text
          style={[
            u.h2,
            wide
              ? { fontSize: 32, lineHeight: 37 }
              : small
                ? { fontSize: 20, lineHeight: 24 }
                : { fontSize: 24, lineHeight: 28 },
          ]}
        >
          {next ? stepTitle(next) : 'Sesión terminada'}
        </Text>
        <View style={[u.row, { marginTop: 5, flexWrap: 'wrap' }]}>
          <View
            style={[
              u.row,
              {
                borderRadius: 26,
                paddingHorizontal: 14,
                minHeight: 44,
                backgroundColor: accent,
                gap: 6,
              },
            ]}
          >
            <Ionicons name={next ? 'play' : 'checkmark'} size={15} color={COLORS.readerLime} />
            <Text style={{ fontFamily: font.bodyBold, color: 'white', fontSize: 14 }}>
              {action}
            </Text>
          </View>
          <Text style={[u.note, { color: '#22493C', fontFamily: font.body }]}>
            {count}/{total}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
