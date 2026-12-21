import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path } from 'react-native-svg';
import { ringParts } from '../../lib/training';
export const icons = ['ellipse', 'triangle', 'diamond'] as const;
export function SymbolView({
  code,
  withDot,
  color,
  size = 34,
}: {
  code: number;
  withDot: boolean;
  color: string;
  size?: number;
}) {
  if (code < 3) return <Ionicons name={icons[code]} size={size} color={color} />;
  const { gap, dot } = ringParts(code);
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path
        d="M 26 6.25 A 15 15 0 1 1 14 6.25"
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
        transform={'rotate(' + gap * 45 + ' 20 20)'}
      />
      {withDot && (
        <Circle cx={20} cy={13} r={3.1} fill={color} transform={'rotate(' + dot * 45 + ' 20 20)'} />
      )}
    </Svg>
  );
}
