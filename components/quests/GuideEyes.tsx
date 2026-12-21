import React, { useMemo } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import type { GuideMood } from './Guide';

import type { Expression, MascotKey } from '../ui/MascotChar';

type Props = {
  name: MascotKey;
  expression?: Expression;
  still: boolean;
  mood: GuideMood;
  unit: number;
  centerY: number;
  eyeX: Animated.Value;
  eyeY: Animated.Value;
  lid: Animated.Value;
};

const styles = StyleSheet.create({ lid: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' } });
const ink = '#102623';
// Local 44 × 20 drawing. Focus has a bridge, Swift a cropped lower lid,
// and Memo two separate eyes with a slight difference in height.
type Face = {
  outline: string;
  tilt: string;
  x: number;
  y: number;
  travelX: number;
  travelY: number;
  gap: number;
  radius: number;
};
const faces: Record<MascotKey, Face> = {
  focus: {
    outline:
      'M4 10C4 4 9 1.5 13 1.5C17 1.5 19 3.3 22 3.3S27 1.5 31 1.5C36 1.5 40 5 40 10S36 18 31 18C27 18 25 16.3 22 16.3S17 18 13 18C8 18 4 15 4 10Z',
    tilt: '0deg',
    x: 0,
    y: -0.5,
    travelX: 2.1,
    travelY: 1.55,
    gap: 9,
    radius: 5.1,
  },
  swift: {
    outline:
      'M4 10A9 9 0 0 1 13 1C17 1 19 3 23 3H32C37 3 40 6 40 12V16.8H23C19 16 17 19 13 19A9 9 0 0 1 4 10Z',
    tilt: '-6deg',
    x: 0.7,
    y: 0.2,
    travelX: 2.1,
    travelY: 0.85,
    gap: 9,
    radius: 5.1,
  },
  memo: {
    outline:
      'M3.5 10.5A8.5 8.5 0 1 1 20.5 10.5A8.5 8.5 0 1 1 3.5 10.5M23.5 9.5A8.5 8.5 0 1 1 40.5 9.5A8.5 8.5 0 1 1 23.5 9.5',
    tilt: '3deg',
    x: -0.45,
    y: -0.65,
    travelX: 1.7,
    travelY: 1.55,
    gap: 10,
    radius: 5.1,
  },
  // Calm's low, horizontal lids sit above the opening in the arch.
  calm: {
    outline: 'M3 9Q3 4 9 4H35Q41 4 41 9C41 14 37 17 31 17Q26 17 22 15.5Q18 17 13 17C7 17 3 14 3 9Z',
    tilt: '0deg',
    x: 0,
    y: 0.6,
    travelX: 2,
    travelY: 1,
    gap: 9.5,
    radius: 4.7,
  },
  // A rounded pair with a raised lower edge for Joy.
  joy: {
    outline:
      'M3 11A9 9 0 0 1 21 11Q21 19 16 17.5Q12 16 7 17.5Q3 18 3 11ZM23 11A9 9 0 0 1 41 11Q41 18 37 17.5Q32 16 28 17.5Q23 19 23 11Z',
    tilt: '-2deg',
    x: 0.3,
    y: -0.35,
    travelX: 1.9,
    travelY: 1.1,
    gap: 10,
    radius: 5.1,
  },
  // Offset lenses echo the asymmetric point at the top of Loci.
  loci: {
    outline:
      'M3 11A8 8 0 0 1 11 3Q15 3 18 5Q22 7 26 3A9 9 0 1 1 26 17Q22 14 18 17Q15 19 11 19A8 8 0 0 1 3 11Z',
    tilt: '4deg',
    x: -0.4,
    y: 0.35,
    travelX: 1.65,
    travelY: 1.15,
    gap: 9.6,
    radius: 4.9,
  },
  // Sombra's brow is the edge of the white shape, with no extra linework.
  boss: {
    outline: 'M3 5Q3 1 8 2L22 5L36 2Q41 1 41 5V10Q41 18 32 18Q26 18 22 16Q18 18 12 18Q3 18 3 10Z',
    tilt: '0deg',
    x: 0,
    y: 0.6,
    travelX: 1.7,
    travelY: 1,
    gap: 9.5,
    radius: 5,
  },
};

export function GuideEyes({
  name,
  mood,
  expression,
  unit,
  centerY,
  still,
  eyeX,
  eyeY,
  lid,
}: Props) {
  const id = 'ivory' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const face = faces[name] ?? faces.focus;
  // Enlarge the whole pair slightly on route markers without moving its centre.
  const scale = unit * (1 + Math.max(0, Math.min(0.16, (56 - unit * 112) / 140)));
  const w = 44 * scale;
  const h = 20 * scale;
  const smile = mood === 'success' || expression === 'happy';
  const wink = expression === 'wink';
  const resting = expression === 'sleepy' || expression === 'defeated';
  const radius = expression === 'wow' ? 4 : face.radius;
  const outline =
    expression === 'angry' && name === 'boss'
      ? 'M3 4Q3 2 7 3L22 7L37 3Q41 2 41 4V10Q41 18 32 18Q26 18 22 16Q18 18 12 18Q3 18 3 10Z'
      : face.outline;
  const whites = (
    <>
      <Defs>
        <LinearGradient id={id} x2="0%" y2="100%">
          <Stop offset="0" stopColor="#FFFEF6" />
          <Stop offset="1" stopColor="#E1F1EB" />
        </LinearGradient>
      </Defs>
      <Path d={outline} fill={ink} opacity={0.15} y={1} />
      <Path d={outline} fill={'url(#' + id + ')'} />
    </>
  );
  const marks = ([-1, 1] as const).map((side) => {
    const cx = 22 + side * face.gap;
    if (resting || (wink && side === 1) || (smile && !wink)) {
      return (
        <Path
          key={side}
          d={resting ? 'M' + (cx - 4.5) + ' 10q4.5 4 9 0' : 'M' + (cx - 4.5) + ' 11q4.5 -7 9 0'}
          stroke={ink}
          strokeWidth={3.5}
          strokeLinecap="round"
          fill="none"
        />
      );
    }
    return <Circle key={side} cx={cx + face.x} cy={10 + face.y} r={radius} fill={ink} />;
  });
  const canvas = { width: w, height: h, viewBox: '0 0 44 20' };
  return (
    <View
      style={{
        position: 'absolute',
        left: 56 * unit - w / 2,
        top: centerY * unit - h / 2,
        width: w,
        height: h,
        transform: [{ rotate: face.tilt }],
      }}
    >
      {still || resting ? (
        <Svg {...canvas}>
          {whites}
          {marks}
        </Svg>
      ) : (
        <Blink
          eyeX={eyeX}
          eyeY={eyeY}
          lid={lid}
          unit={scale}
          face={face}
          fixed={smile || wink}
          whites={whites}
          marks={marks}
        />
      )}
    </View>
  );
}

type BlinkProps = Pick<Props, 'eyeX' | 'eyeY' | 'unit' | 'lid'> & {
  face: Face;
  fixed: boolean;
  whites: React.ReactNode;
  marks: React.ReactNode;
};

function Blink({ eyeX, eyeY, unit, lid, face, fixed, whites, marks }: BlinkProps) {
  const w = 44 * unit;
  const h = 20 * unit;
  const motion = useMemo(() => {
    // Keep a small margin around the pupils even on interrupted gestures.
    const gaze = (v: Animated.Value, limit: number, travel: number) =>
      v.interpolate({
        inputRange: [-limit, limit],
        outputRange: [-travel * unit, travel * unit],
        extrapolate: 'clamp',
      });
    // Opposing clip windows meet at the centre. The last translation
    // cancels their offset so that round pupils stay still during a blink.
    const inset = lid.interpolate({
      inputRange: [0.09, 1],
      outputRange: [10 * unit, 0],
      extrapolate: 'clamp',
    });
    const lower = Animated.multiply(inset, -2);
    return {
      upper: { transform: [{ translateY: inset }] },
      lower: { transform: [{ translateY: lower }] },
      eyes: { transform: [{ translateY: inset }] },
      pupils: {
        transform: [
          { translateX: gaze(eyeX, 5, face.travelX) },
          { translateY: gaze(eyeY, 4, face.travelY) },
        ],
      },
      closed: {
        opacity: lid.interpolate({
          inputRange: [0.1, 0.36],
          outputRange: [1, 0],
          extrapolate: 'clamp',
        }),
      },
    };
  }, [eyeX, eyeY, lid, unit, face]);
  return (
    <>
      <Animated.View style={[styles.lid, motion.upper]}>
        <Animated.View style={[styles.lid, motion.lower]}>
          <Animated.View style={[StyleSheet.absoluteFill, motion.eyes]}>
            <Svg width={w} height={h} viewBox="0 0 44 20">
              {whites}
              {fixed && marks}
            </Svg>
            {!fixed && (
              <Animated.View style={[StyleSheet.absoluteFill, motion.pupils]}>
                <Svg width={w} height={h} viewBox="0 0 44 20">
                  {marks}
                </Svg>
              </Animated.View>
            )}
          </Animated.View>
        </Animated.View>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, motion.closed]}>
        <Svg width={w} height={h} viewBox="0 0 44 20">
          <Path
            d="M7 10Q13 12 19 10M25 10Q31 12 37 10"
            stroke={ink}
            strokeWidth={2.8}
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      </Animated.View>
    </>
  );
}
