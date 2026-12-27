import React from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

export function StoryArt({ height = 150 }: { height?: number }) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Una trampilla entreabierta en el techo de un rellano deja caer luz sobre una silla"
    >
      <Svg width="100%" height={height} viewBox="0 0 350 170" preserveAspectRatio="xMidYMid slice">
        <Rect width={350} height={170} fill="#0F342C" />
        <Path d="M128 0h94l58 170H70z" fill="#F3D27A" opacity={0.2} />
        <Path d="M150 0h50l24 170h-98z" fill="#F3D27A" opacity={0.28} />
        <Rect x={122} width={106} height={12} fill="#F6DC92" />
        <Path d="M228 12l34 30h-12L216 12z" fill="#2B5A4C" />
        <Path
          d="M158 84v66M158 118h36v32"
          stroke="#F9F8F2"
          strokeWidth={5}
          strokeLinecap="round"
          fill="none"
        />
        <Rect y={150} width={350} height={20} fill="#0A261F" />
      </Svg>
    </View>
  );
}
