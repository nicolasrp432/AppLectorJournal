import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { font, ink } from './ui';

// Collapse on scroll so the button can't cover the stops on the right bank.
export function MapPreview({
  preview,
  away,
  compact,
  valley = false,
  onPress,
}: {
  preview: boolean;
  away: boolean;
  compact: boolean;
  valley?: boolean;
  onPress: () => void;
}) {
  const target = valley ? 'mi misión' : 'mi paso';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        preview ? 'Salir de vista previa' : away ? 'Volver a ' + target : 'Vista previa de la ruta'
      }
      onPress={onPress}
      style={({ pressed }) => [s.button, compact && s.compact, { opacity: pressed ? 0.78 : 1 }]}
    >
      <Ionicons
        name={preview ? 'close' : away ? 'locate-outline' : 'play'}
        color={ink}
        size={compact ? 20 : 15}
      />
      {!compact && (
        <Text style={s.text}>
          {preview ? 'Salir' : away ? (valley ? 'Mi misión' : 'Mi paso') : 'Ver ruta'}
        </Text>
      )}
    </Pressable>
  );
}
const s = StyleSheet.create({
  button: {
    position: 'absolute',
    top: 10,
    right: 10,
    borderRadius: 24,
    minHeight: 44,
    backgroundColor: '#FFFAE9',
    borderWidth: 1,
    borderColor: '#DBBD8C',
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  compact: { width: 44, right: 5, paddingHorizontal: 0 },
  text: { fontSize: 13, fontFamily: font.bodyBold, color: ink },
});
