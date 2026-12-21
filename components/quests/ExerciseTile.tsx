import { EXERCISE_TONES as palettes } from '../../constants/colors';
import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { font, type Icon } from './ui';

const hues: Record<string, keyof typeof palettes> = {
  schulte: 'mint',
  shapes: 'iris',
  switch: 'peach',
  center: 'ocean',
  radar: 'rose',
  focus_circle: 'mint',
  rhythm: 'peach',
  baseline: 'ocean',
  reading: 'mint',
  reading_test: 'iris',
  tray: 'rose',
  intruder: 'ocean',
  wordspan: 'peach',
  loci: 'iris',
  comprehension: 'mint',
  freereading: 'ocean',
  boss: 'rose',
};
const storyIcons: Icon[] = ['storefront', 'time', 'podium', 'pie-chart', 'ticket', 'leaf', 'train'];
export function ExerciseTile({ id, icon, index }: { id: string; icon?: Icon; index: number }) {
  const [light, deep, ink] =
    palettes[hues[id] ?? (['ocean', 'peach', 'iris', 'mint', 'rose'] as const)[index % 5]];
  return (
    <LinearGradient
      colors={[light, deep]}
      start={{ x: 0.2, y: 0 }}
      end={{ x: 0.8, y: 1 }}
      aria-hidden
      style={{
        width: 56,
        height: 56,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 18,
        overflow: 'hidden',
      }}
    >
      {id === 'schulte' ? (
        <View
          style={{
            width: 36,
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 2,
            transform: [{ rotate: '-7deg' }],
          }}
        >
          {[3, 1, 2, 4].map((n) => (
            <Text
              key={n}
              style={{
                width: 17,
                height: 17,
                borderRadius: 5,
                overflow: 'hidden',
                textAlign: 'center',
                fontSize: 12,
                lineHeight: 17,
                fontFamily: font.bodyBold,
                backgroundColor: n === 1 ? ink : '#FFFFFFBD',
                color: n === 1 ? '#E8FF9E' : ink,
              }}
            >
              {n}
            </Text>
          ))}
        </View>
      ) : id === 'shapes' ? (
        <Svg width="48" height="48" viewBox="0 0 48 48">
          <Path d="M22 4L34 26H10Z" fill="#FBF6FF" />
          <Rect
            x="6"
            y="21"
            width="18"
            height="18"
            rx="4"
            fill="#AC7BDE"
            transform="rotate(-10 15 30)"
          />
          <Circle cx="32" cy="30" r="10.5" fill={ink} />
        </Svg>
      ) : id === 'center' ? (
        <Svg width="48" height="48">
          {[19, 12, 5].map((r) => (
            <Circle
              key={r}
              cx="24"
              cy="24"
              r={r}
              strokeWidth="2"
              fill={r === 5 ? ink : 'none'}
              stroke={r === 19 ? '#FFF' : ink}
              opacity={r === 12 ? 0.45 : 1}
            />
          ))}
        </Svg>
      ) : (
        <Ionicons name={icon ?? storyIcons[index % storyIcons.length]} size={28} color={ink} />
      )}
    </LinearGradient>
  );
}
