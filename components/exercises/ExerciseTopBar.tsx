import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../ui/Icon';
import { Meter, font, ink, sub, u } from '../quests/ui';
import { useAppearance } from '../quests/useAppearance';

interface Props {
  title?: string;
  /** Avance de 0 a 1. Con un valor negativo no se muestra la barra. */
  progress: number;
  /** Lo pasan todos los ejercicios; la barra usa el tema elegido por el lector. */
  accent?: string;
  onQuit: () => void;
}

export function ExerciseTopBar({ title, progress, onQuit }: Props) {
  const insets = useSafeAreaInsets();
  const { paper } = useAppearance();
  return (
    <View style={[u.row, { gap: 12, paddingHorizontal: 12, paddingBottom: 10, paddingTop: Math.max(10, insets.top), backgroundColor: paper }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Salir del ejercicio"
        onPress={onQuit}
        style={({ pressed }) => ({ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.55 : 1 })}
      >
        <Icon name="close" size={22} color={ink} />
      </Pressable>
      {progress >= 0 ? <Meter value={progress} /> : <View style={{ flex: 1 }} />}
      {!!title && <Text style={{ fontFamily: font.bodyBold, fontSize: 13, color: sub, flexShrink: 1, paddingRight: 8 }}>{title}</Text>}
    </View>
  );
}
