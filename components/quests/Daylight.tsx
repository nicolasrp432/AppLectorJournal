import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { Guide, type GuideMood } from './Guide';
import type { MascotKey } from '../ui/MascotChar';

const skies = {
  estuary: ['#C6EEE3', '#FFF4CE', '#A0DBCA', '#41AF9A', '#166E65', '#155349'],
  morning: ['#FFE0C8', '#FFF5CE', '#FBC489', '#F69A63', '#CB715B', '#934962'],
  dusk: ['#DBD5FF', '#FFE9DB', '#E9B5D5', '#B099D9', '#7868AD', '#594D88'],
  bay: ['#C8E7FF', '#F9F4D6', '#B1D7EA', '#69B4D4', '#417DAA', '#275978'],
};
type Sky = keyof typeof skies;

// The left side stays quiet at all aspect ratios. The sun and birds keep their proportions.
export function Daylight({ tone = 'estuary' }: { tone?: Sky }) {
  const id = 'sky' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const [sky, horizon, far, mid, near, dark] = skies[tone];
  const fill = (part: string) => 'url(#' + id + part + ')';
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
      <Svg width="100%" height="100%" viewBox="0 0 400 180" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id + 'sky'} x2="0%" y2="100%">
            <Stop offset="0" stopColor={sky} />
            <Stop offset=".65" stopColor={horizon} />
            <Stop offset="1" stopColor={far} />
          </LinearGradient>
          <LinearGradient id={id + 'mist'} x2="100%" y2="0%">
            <Stop offset="0" stopColor="#FFFDF4" stopOpacity=".84" />
            <Stop offset=".47" stopColor="#FFFDF4" stopOpacity={tone === 'bay' ? 0.88 : 0.58} />
            <Stop offset=".71" stopColor="#FFFDF4" stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id={id + 'hill'} x2="15%" y2="95%">
            <Stop offset="0" stopColor={far} />
            <Stop offset="1" stopColor={near} />
          </LinearGradient>
          <LinearGradient id={id + 'grass'} x2="80%" y2="30%">
            <Stop offset="0" stopColor={mid} />
            <Stop offset="1" stopColor={dark} />
          </LinearGradient>
        </Defs>
        <Rect width="400" height="180" fill={fill('sky')} />
        <Path
          fill="#FFF"
          opacity=".42"
          d="M170 63Q178 54 190 55Q210 26 236 52Q250 47 259 59L278 63Z M330 37Q346 20 359 26Q382 -6 410 18V37Z"
        />
        <Path fill={far} opacity=".55" d="M0 78Q60 61 113 94T225 97Q261 72 298 89T400 66V126H0Z" />
        <Path
          fill={mid}
          opacity=".5"
          d="M0 94Q44 70 95 102T216 123H0Z M208 121Q245 87 284 99T353 83T400 71V133H208Z"
        />
        <Path fill={fill('hill')} d="M0 121Q77 113 156 131C249 151 343 109 400 87V180H0Z" />
        <Path
          fill={horizon}
          opacity=".6"
          d="M140 123H294L210 131L258 134L183 146L236 136L179 133L258 125Z"
        />
        <Path fill={fill('grass')} d="M75 180C146 171 189 186 234 155S325 158 400 113V180Z" />
        <Path fill={near} opacity=".65" d="M0 137C80 127 129 186 249 180H0Z" />
        <Path fill={dark} d="M240 180Q282 170 320 163T400 137V180Z" />
        <Rect width="400" height="180" fill={fill('mist')} />
      </Svg>
      <View
        style={{
          position: 'absolute',
          right: 0,
          bottom: 0,
          height: '100%',
          maxHeight: 218,
          aspectRatio: 1.04,
        }}
      >
        <Svg width="100%" height="100%" viewBox="0 0 188 180">
          <Defs>
            <RadialGradient id={id + 'light'}>
              <Stop offset="0" stopColor="#FFEE9B" />
              <Stop offset="1" stopColor="#FFF2AE" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="68" cy="72" r="70" fill={fill('light')} />
          <Circle cx="68" cy="72" r="29" fill="#FFFAD9" />
          {tone === 'dusk' && (
            <G fill="#FFFBF2" stroke="#FFFFFF" strokeWidth="2">
              <Rect
                x="52"
                y="46"
                width="57"
                height="74"
                rx="8"
                transform="rotate(-16 82 114)"
                opacity=".72"
              />
              <Rect
                x="76"
                y="42"
                width="57"
                height="74"
                rx="8"
                transform="rotate(13 105 110)"
                opacity=".86"
              />
              <Path d="M92 52L119 58M90 59L108 63" stroke="#CFBCE1" strokeLinecap="round" />
            </G>
          )}
          {tone === 'bay' && (
            <G transform="translate(32 109) scale(.38)">
              <Path d="M30 135L45 66H60L70 135Z" fill="#FFF6DD" />
              <Path d="M44 76L61 76L63 88H41ZM38 104H66L68 116H35Z" fill="#E78965" />
              <Path d="M42 67V56L52 48L62 56V67Z" fill="#305D73" />
              <Rect x="46" y="58" width="12" height="7" fill="#FFEDA7" />
              <Path d="M0 164Q28 109 77 131L110 161L0 180Z" fill={near} />
            </G>
          )}
          <Path
            d="M108 29q5 -1 9 4q2 -6 9 -7M133 41q4 -2 7 2q2 -4 6 -4"
            fill="none"
            stroke={dark}
            strokeWidth="1.7"
            strokeLinecap="round"
            opacity=".68"
          />
          <G fill={mid}>
            <Ellipse cx="184" cy="134" rx="8" ry="25" transform="rotate(20 184 134)" />
            <Ellipse cx="165" cy="138" rx="7" ry="23" transform="rotate(-27 165 138)" />
          </G>
          <G fill={dark}>
            <Ellipse cx="181" cy="158" rx="12" ry="27" transform="rotate(46 181 158)" />
            <Ellipse cx="162" cy="162" rx="8" ry="19" transform="rotate(-43 162 162)" />
          </G>
          <Path
            d="M38 131v12m-6 -6h12M158 99v8m-4 -4h8M141 157v7m-3 -3.5h6"
            stroke="#FFFCEE"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </Svg>
      </View>
    </View>
  );
}

export function ReadingGuide({
  name,
  size = 112,
  interactive = false,
  mood = 'read',
}: {
  name: MascotKey;
  size?: number;
  interactive?: boolean;
  mood?: GuideMood;
}) {
  const id = 'paper' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View style={{ width: size, height: size }}>
      <Guide name={name} size={size} mood={mood} interactive={interactive} />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: size,
          height: size,
          top: size * (name === 'memo' || name === 'loci' ? 0.16 : 0.13),
        }}
      >
        <Svg width={size} height={size} viewBox="0 0 112 112">
          <Defs>
            <LinearGradient id={id} x2="100%" y2="0%">
              <Stop stopColor="#FFFCDB" offset="0" />
              <Stop stopColor="#FFE7AA" offset=".44" />
              <Stop stopColor="#E1B781" offset=".5" />
              <Stop stopColor="#FFFFF0" offset=".65" />
              <Stop stopColor="#FFF1C6" offset="1" />
            </LinearGradient>
          </Defs>
          <G rotation={-6} origin="56,76">
            <Path
              d="M15 62L55 70L99 62L94 91L56 98L20 90Z"
              fill="#132F2D"
              stroke="#113834"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <Path
              d="M18 60Q36 56 56 68Q78 56 96 60L92 87Q67 87 56 94Q41 87 22 87Z"
              fill={'url(#' + id + ')'}
              stroke="#FFFCE7"
              strokeWidth="2"
            />
            <Path
              d="M56 69V94M23 66Q39 65 51 72M61 72Q76 66 90 66"
              stroke="#DDB676"
              fill="none"
              strokeWidth="1.3"
            />
            <Path d="M76 62l5 -1v15l-3 -2l-2 3Z" fill="#E0653C" />
          </G>
        </Svg>
      </View>
    </View>
  );
}
