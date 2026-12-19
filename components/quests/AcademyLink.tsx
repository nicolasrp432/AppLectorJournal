import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { font, u } from './ui';
import { useAppearance } from './useAppearance';

export function AcademyLink() {
  const { accent, tint } = useAppearance();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Academia · Clases y prácticas"
      onPress={() => router.push('/academia')}
      style={({ pressed }) => [
        u.row,
        {
          backgroundColor: tint,
          borderRadius: 16,
          paddingHorizontal: 16,
          paddingVertical: 12,
          opacity: pressed ? 0.76 : 1,
        },
      ]}
    >
      <Ionicons name="play-circle" size={31} color={accent} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.bodyBold, color: accent, fontSize: 17 }}>Academia</Text>
        <Text style={u.note}>Clases y prácticas</Text>
      </View>
      <Ionicons name="chevron-forward" size={19} color={accent} />
    </Pressable>
  );
}
