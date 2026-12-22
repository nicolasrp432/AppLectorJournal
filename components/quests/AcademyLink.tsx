import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon as Ionicons } from '../ui/Icon';
import { router } from 'expo-router';
import { font, u } from './ui';
import { useAppearance } from './useAppearance';

export function AcademyLink({ compact = false }: { compact?: boolean }) {
  const { accent, tint } = useAppearance();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Academia · Clases y prácticas"
      onPress={() => router.push('/academia')}
      style={({ pressed }) => [
        u.row,
        {
          ...(compact ? { flex: 1, minHeight: 60, gap: 8 } : {}),
          backgroundColor: tint,
          borderRadius: 16,
          paddingHorizontal: compact ? 12 : 16,
          paddingVertical: 12,
          opacity: pressed ? 0.76 : 1,
        },
      ]}
    >
      <Ionicons name="play-circle" size={compact ? 23 : 31} color={accent} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.bodyBold, color: accent, fontSize: compact ? 14 : 17 }}>
          Academia
        </Text>
        {!compact && <Text style={u.note}>Clases y prácticas</Text>}
      </View>
      {!compact && <Ionicons name="chevron-forward" size={19} color={accent} />}
    </Pressable>
  );
}
