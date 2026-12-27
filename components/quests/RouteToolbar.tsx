import React from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Icon as Ionicons } from '../ui/Icon';
import { router } from 'expo-router';
import { SerialLink } from './SerialLink';
import type { SerialWorld } from '../../lib/serials';
import { font, ink, u } from './ui';
import { useAppearance } from './useAppearance';
import { useRoutineMember } from '../../store/useRoutineInvite';

export function RouteToolbar({
  world,
  title,
  completed,
  total,
  open,
}: {
  world: SerialWorld;
  title: string;
  completed: number;
  total: number;
  open: () => void;
}) {
  const { width, height, fontScale } = useWindowDimensions();
  const { accent, tint } = useAppearance();
  const routine = useRoutineMember();
  const tight = width < 375 || fontScale > 1.12 || (height < 510 && width < 850);
  const arc = 2 * Math.PI * 18;
  const valley = world === 5;
  return (
    <View style={[u.between, { gap: 4, flexWrap: 'wrap' }]}>
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={
          title +
          '. ' +
          completed +
          ' de ' +
          total +
          ' pasos. ' +
          (valley ? 'Volver a mi ruta' : 'Ver mundos y opciones')
        }
        style={({ pressed }) => [u.row, { gap: 6, minHeight: 46, opacity: pressed ? 0.65 : 1 }]}
      >
        <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
          <Svg
            width={42}
            height={42}
            viewBox="0 0 42 42"
            style={{ position: 'absolute' }}
            accessible={false}
          >
            <Circle cx={21} cy={21} r={18} stroke={tint} strokeWidth={3.5} fill="none" />
            {completed > 0 && (
              <Circle
                cx={21}
                cy={21}
                r={18}
                stroke={accent}
                strokeWidth={3.5}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={[arc, arc]}
                strokeDashoffset={arc * (1 - completed / total)}
                transform="rotate(-90 21 21)"
              />
            )}
          </Svg>
          <Text
            maxFontSizeMultiplier={1.08}
            style={{ color: ink, fontFamily: font.bodyBold, fontSize: 11, letterSpacing: -0.6 }}
          >
            {completed}/{total}
          </Text>
        </View>
        <Text style={{ fontFamily: font.bodyBold, color: ink, fontSize: tight ? 14 : 16 }}>
          {valley ? 'Mi ruta' : 'Mundos'}
        </Text>
        <Ionicons name={valley ? 'arrow-undo-outline' : 'chevron-down'} size={15} color={accent} />
      </Pressable>
      <View style={[u.row, { gap: tight ? 4 : 14 }]}>
        <Pressable
          onPress={() => (routine ? router.setParams({ vista: 'hoy' }) : router.push('/entrenamiento'))}
          accessibilityRole="button"
          accessibilityLabel="Sesión de hoy"
          style={({ pressed }) => [
            u.row,
            {
              minWidth: 44,
              minHeight: 44,
              gap: 5,
              justifyContent: 'center',
              opacity: pressed ? 0.6 : 1,
            },
          ]}
        >
          <Ionicons name="timer-outline" color={ink} size={19} />
          <Text style={{ fontFamily: font.bodyBold, color: ink, fontSize: 13 }}>Hoy</Text>
        </Pressable>
        <SerialLink world={world} compact={tight} />
      </View>
    </View>
  );
}
