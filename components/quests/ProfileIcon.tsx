import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path, Rect, G } from 'react-native-svg';
import { BrandMark } from './Brand';

const colors = {
  pine: ['#F1F8ED', '#C6E6D7', '#17604E', '#72BE91'],
  amber: ['#FFF7DB', '#FBDCA7', '#8E501A', '#FFAC3A'],
  plum: ['#F6EFFF', '#DDCDF6', '#60428B', '#AF84E7'],
  ocean: ['#ECF7FF', '#BFDDEF', '#235C7C', '#59AEC4'],
  coral: ['#FFF2EA', '#FBD3CB', '#9F4532', '#F68565'],
} as const;
const icons = {
  photo: 'ocean',
  reader: 'pine',
  guides: 'plum',
  week: 'amber',
  shop: 'coral',
  install: 'pine',
  subscription: 'amber',
  cards: 'plum',
  preferences: 'pine',
  reminders: 'coral',
  goals: 'ocean',
  medals: 'amber',
  account: 'pine',
  privacy: 'ocean',
} as const;
export type ProfileSymbol = keyof typeof icons;

export function ProfileIcon({ name }: { name: ProfileSymbol }) {
  const [light, base, ink, accent] = colors[icons[name]];
  if (name === 'install') return <BrandMark size={42} />;
  const fill = { fill: accent, stroke: 'none' };
  const white = { fill: '#FFFEF8', stroke: 'none' };
  return (
    <LinearGradient
      colors={[light, base]}
      start={{ x: 0.16, y: 0 }}
      end={{ x: 0.8, y: 1 }}
      style={{
        width: 42,
        height: 42,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: base,
      }}
    >
      <Svg width={29} height={29} viewBox="0 0 32 32" accessible={false}>
        <G stroke={ink} strokeWidth={1.85} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {name === 'photo' ? (
            <>
              <Path d="M5 10H10L12 7H20L22 10H27V25H5Z" fill="#FFFDF5" />
              <Circle cx={16} cy={17} r={5} fill={accent} />
              <Path d="M23 13h1" />
            </>
          ) : name === 'reader' ? (
            <>
              <Circle cx={16} cy={10} r={5} fill={accent} />
              <Path
                d="M5 16Q11 15 16 19Q21 15 27 16V26Q21 25 16 28Q11 25 5 26ZM16 19V28"
                fill="#FAFFF8"
              />
            </>
          ) : name === 'guides' ? (
            <>
              <Path d="M11 19V23H20L25 27V23Q29 23 29 18V15Q29 10 24 10H15Z" {...fill} />
              <Path
                d="M4 10Q4 5 10 5H17Q23 5 23 11V13Q23 19 17 19H12L7 23V19Q4 18 4 14Z"
                fill="#FFFAFE"
              />
              <Path d="M10 11v2M16 11v2" />
            </>
          ) : name === 'week' ? (
            <>
              <Rect x={5} y={7} width={22} height={20} rx={5} fill="#FFF9ED" />
              <Path d="M10 5v5M22 5v5M6 13H26" />
              <Circle cx={11} cy={19} r={2.6} {...fill} />
              <Path d="M16 20l2 2 4-5" />
            </>
          ) : name === 'shop' ? (
            <>
              <Path d="M6 12H26L28 26H4Z" fill="#FFF8EA" />
              <Path d="M11 14V9a5 5 0 0 1 10 0v5" />
              <Path d="M16 15L18 19L22 20L18 22L16 25L14 22L10 20L14 19Z" {...fill} />
            </>
          ) : name === 'subscription' ? (
            <>
              <Rect
                x={6}
                y={5}
                width={22}
                height={15}
                rx={3}
                transform="rotate(10 17 12)"
                {...fill}
              />
              <Rect x={4} y={11} width={23} height={15} rx={3} fill="#FFFFF9" />
              <Path d="M4 16h23M8 21h5" />
            </>
          ) : name === 'cards' ? (
            <>
              <Rect
                x={6}
                y={5}
                width={16}
                height={21}
                rx={3}
                transform="rotate(-13 14 15)"
                {...fill}
              />
              <G transform="rotate(10 19 17)">
                <Rect x={11} y={7} width={16} height={20} rx={3} fill="#FFFDF7" />
                <Path d="M15 13h8M15 17h5M15 21h3" />
              </G>
            </>
          ) : name === 'preferences' ? (
            <>
              <Path d="M5 10H27M5 22H27" />
              <Circle cx={12} cy={10} r={4} fill="#FAFFF8" />
              <Circle cx={21} cy={22} r={4} fill={accent} />
            </>
          ) : name === 'reminders' ? (
            <>
              <Path
                d="M5 23C11 18 4 7 16 6Q24 6 24 15Q24 20 27 23ZM13 26Q16 30 19 26"
                fill="#FFFEF9"
              />
              <Circle cx={23} cy={8} r={5} {...fill} />
            </>
          ) : name === 'goals' ? (
            <>
              <Circle cx={15} cy={17} r={11} fill="#FFFDF8" />
              <Circle cx={15} cy={17} r={6} {...fill} />
              <Path d="M15 17L27 5M22 6v4h5" />
            </>
          ) : name === 'medals' ? (
            <>
              <Path d="M6 5H13L16 12L19 5H26L20 16H12Z" fill="#FFFCF3" />
              <Circle cx={16} cy={20} r={8} fill={accent} />
              <Path d="M16 15L18 19L22 20L18 21L16 25L14 21L10 20L14 19Z" {...white} />
            </>
          ) : name === 'account' ? (
            <>
              <Path d="M6 5H23Q26 5 26 8V26H8Q5 26 5 23V8Z" fill="#F8FFF4" />
              <Path d="M6 22H25" />
              <Path d="M12 5H20V17L16 14L12 17Z" fill={accent} />
            </>
          ) : (
            <>
              <Path d="M16 4Q20 7 27 8V15Q26 24 16 28Q6 24 5 15V8Q12 7 16 4Z" fill="#FBFEFF" />
              <Circle cx={16} cy={16} r={7} {...fill} />
              <Path d="M12 16l3 3 5-6" />
            </>
          )}
        </G>
      </Svg>
    </LinearGradient>
  );
}
