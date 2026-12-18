import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { ink, useReduced } from './ui';

const colors = ['#F89156', '#7ABEDA', '#E8A5A0', '#92BF91', '#F4BF62', '#B7A6E1', '#EF8172'];

// Linograbados geométricos de cada sección. La portada es decorativa.
function Motif({ index }: { index: number }) {
  const cream = '#FFF7E4';
  return (
    <G fill={ink}>
      <Rect width={120} height={78} fill={colors[index]} />
      <Circle cx={95} cy={21} r={13} fill={cream} />
      {
        [
          <G key="cine">
            <Path d="M0 58H15V43H26V20H88V47H103V54H120V78H0Z" />
            <Path fill={cream} d="M30 24H84V55H30Z" />
            <Path d="M30 48L50 31L65 43L71 39L84 51V55H30Z" />
            {[16, 37, 58, 79, 100].map((x) => (
              <Circle key={x} cx={x} cy={72} r={7} fill="#C65B3A" />
            ))}
          </G>,
          <G key="puerto">
            <Path d="M0 57L29 37L43 54L78 47L120 58V78H0ZM54 8H57V47H54ZM58 12L77 43H58Z" />
            <Path fill={cream} d="M30 47H85L76 56H37ZM16 64H48V66H16ZM71 69H109V71H71Z" />
          </G>,
          <G key="bus">
            <Path d="M0 62H120V78H0ZM14 29Q14 20 24 20H80Q87 20 92 32L101 54V59H14Z" />
            {[21, 40, 59, 78].map((x) => (
              <Rect key={x} x={x} y={27} width={13} height={14} fill={cream} />
            ))}
            <Circle cx={31} cy={57} r={8} />
            <Circle cx={82} cy={57} r={8} />
          </G>,
          <G key="río">
            <Path d="M0 31L27 12L67 41L91 26L120 44V78H0Z" />
            <Path fill={cream} d="M62 43Q14 52 62 61Q91 67 18 78H89Q107 64 66 57Q31 51 71 43Z" />
          </G>,
          <G key="foto">
            <Path d="M21 27H43L49 18H69L75 27H98V68H21Z" />
            <Circle cx={60} cy={47} r={17} fill={cream} />
            <Circle cx={60} cy={47} r={12} />
            <Circle cx={65} cy={42} r={4} fill={cream} />
          </G>,
          <G key="tinta">
            <Path d="M0 70H120V78H0ZM16 68L29 24L69 16L56 60ZM74 51H101V69H74ZM79 43H96V49H79Z" />
            <Path fill={cream} d="M35 32L58 27L57 31L34 36ZM32 40L55 35L54 39L31 44Z" />
          </G>,
          <G key="radio">
            <Rect x={47} y={9} width={26} height={42} rx={13} />
            <Path
              d="M38 34V38A22 22 0 0 0 82 38V34M60 60V74M40 74H80"
              fill="none"
              stroke={ink}
              strokeWidth={5}
            />
            <Path d="M10 31H18V46H10ZM23 24H29V53H23ZM91 35H97V52H91ZM103 38H109V48H103Z" />
          </G>,
        ][index]
      }
    </G>
  );
}

export function PressArt({ index, size }: { index: number; size: number }) {
  const reduced = useReduced();
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) {
      t.setValue(1);
      return;
    }
    t.setValue(0);
    const motion = Animated.timing(t, {
      toValue: 1,
      duration: 540,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    motion.start();
    return () => motion.stop();
  }, [index, reduced, t]);
  return (
    <View style={{ width: size, height: size * 0.87 }} pointerEvents="none" accessible={false}>
      <Animated.View
        style={{
          transform: [
            { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) },
            { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['-9deg', '0deg'] }) },
          ],
        }}
      >
        <Svg width={size} height={size * 0.87} viewBox="0 0 220 192">
          <Circle cx={105} cy={95} r={86} fill={colors[index]} />
          <G transform="rotate(-13 110 96)">
            <Rect x={32} y={24} width={137} height={144} fill="#DCD9C3" />
            <Path d="M40 34H158V41H40ZM40 45H158V47H40ZM40 52H158V54H40Z" fill={ink} />
          </G>
          <G transform="rotate(8 110 96)">
            <Rect x={52} y={17} width={136} height={162} fill={ink} opacity={0.22} />
            <Rect x={49} y={13} width={136} height={162} fill="#FFF9E9" />
            <Path
              d="M57 21H177V23H57ZM57 27H132V35H57ZM140 27H177V35H140ZM57 39H177V41H57Z"
              fill={ink}
            />
            <G transform="translate(57 47)">
              <Motif index={index} />
            </G>
            {[0, 1, 2].map((n) => (
              <G key={n} transform={'translate(' + (57 + n * 41) + ' 132)'}>
                <Path
                  d="M0 0H37V4H0ZM0 8H37V10H0ZM0 14H37V16H0ZM0 20H37V22H0ZM0 26H21V28H0Z"
                  fill={ink}
                />
              </G>
            ))}
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
}
