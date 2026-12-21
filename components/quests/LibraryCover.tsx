import React from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Daylight, ReadingGuide } from './Daylight';
import { font, u } from './ui';
import { useAppearance } from './useAppearance';

export function LibraryCover({
  add,
  draft = false,
  guest = false,
}: {
  add?: () => void;
  draft?: boolean;
  guest?: boolean;
}) {
  const { accent } = useAppearance();
  const { width, fontScale } = useWindowDimensions();
  const small = width < 390 || fontScale > 1.12;
  return (
    <View
      style={[
        u.card,
        u.between,
        { overflow: 'hidden', borderRadius: 26, gap: 2, minHeight: 154, padding: small ? 14 : 18 },
      ]}
    >
      <Daylight tone="morning" />
      <View style={{ gap: 6, flex: 1 }}>
        <Text style={u.label}>{guest ? 'Modo invitado' : 'Tu colección'}</Text>
        <Text
          accessibilityRole="header"
          style={[u.h1, { fontSize: small ? 26 : 31, lineHeight: 36 }]}
        >
          Biblioteca
        </Text>
        {add && (
          <Pressable
            accessibilityRole="button"
            onPress={add}
            style={({ pressed }) => [
              u.row,
              {
                alignSelf: 'flex-start',
                borderRadius: 24,
                backgroundColor: accent,
                paddingHorizontal: 14,
                minHeight: 44,
                marginTop: 4,
                gap: 5,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Ionicons name={draft ? 'pencil' : 'add'} size={18} color="#E7FF96" />
            <Text style={{ flexShrink: 1, fontSize: 14, fontFamily: font.body, color: 'white' }}>
              {draft ? 'Continuar borrador' : guest ? 'Añadir texto' : 'Añadir'}
            </Text>
          </Pressable>
        )}
      </View>
      <ReadingGuide name="swift" size={small ? 88 : 112} interactive />
    </View>
  );
}
