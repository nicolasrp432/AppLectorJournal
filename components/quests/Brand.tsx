import React from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';
import mark from '../../constants/mark.json';
import { font, ink } from './ui';

export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false}>
      <Rect width={100} height={100} rx={23} fill={mark.base} />
      <G transform="translate(-1 3)">
        {mark.leaves.map(([fill, d]) => (
          <Path key={d} d={d} fill={fill} />
        ))}
      </G>
    </Svg>
  );
}
export function BrandName({ size }: { size: number }) {
  return (
    <Text
      numberOfLines={1}
      maxFontSizeMultiplier={1.15}
      style={{
        fontFamily: font.bodyBold,
        fontSize: size,
        lineHeight: Math.ceil(size * 1.35),
        letterSpacing: -size * 0.058,
        color: ink,
      }}
    >
      Lector<Text style={{ fontFamily: font.bodyLight }}>App</Text>
    </Text>
  );
}
export function Wordmark({ compact = false }: { compact?: boolean }) {
  const { width, fontScale } = useWindowDimensions();
  const narrow = width < 370 || fontScale > 1.3;
  const size = compact ? (narrow ? 15 : 17) : narrow ? 18 : 21;
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 6 : 8, flexShrink: 1 }}
      accessible
      accessibilityLabel="LectorApp"
    >
      <BrandMark size={compact ? 24 : narrow ? 28 : 32} />
      {!(compact && (width < 345 || fontScale > 1.45)) && <BrandName size={size} />}
    </View>
  );
}
