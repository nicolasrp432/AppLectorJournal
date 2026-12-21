import React from 'react';
import { Animated, Easing, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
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
import { ReadingGuide } from './Daylight';
import { Guide, type GuideMood } from './Guide';
import { useReduced } from './ui';

// Keep the landscape still. The little launch and each guide move independently.
export function HarborWindow({
  wide,
  step = -1,
  mood,
}: {
  wide: boolean;
  step?: number;
  mood?: GuideMood;
}) {
  const { width, height } = useWindowDimensions();
  const reduced = useReduced();
  const focused = useIsFocused();
  const id = 'harbor' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const tide = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    tide.setValue(0);
    if (reduced || !focused) return;
    const move = Animated.timing(tide, {
      toValue: 1,
      duration: 6400,
      easing: Easing.inOut(Easing.sin),
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    });
    move.start();
    return () => move.stop();
  }, [reduced, focused, tide]);
  const h = wide
    ? Math.min(626, Math.max(406, height - 176))
    : Math.min(322, Math.max(156, height * (step < 0 ? 0.33 : 0.26)), width * 0.79);
  const size = Math.round(Math.min(wide ? 204 : 138, h * 0.45));
  const paint = (key: string) => 'url(#' + id + key + ')';
  const lead = step === 1 ? 'swift' : step === 2 ? 'memo' : 'focus';
  return (
    <View
      style={{
        width: wide ? '48%' : '100%',
        maxWidth: 550,
        height: h,
        overflow: 'hidden',
        borderRadius: wide ? 42 : 30,
        borderTopLeftRadius: wide ? 270 : 30,
        borderTopRightRadius: wide ? 270 : 30,
        backgroundColor: '#A0DFCE',
      }}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
        <Svg width="100%" height="100%" viewBox="0 0 480 420" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id={id + 'sky'} x2="0%" y2="100%">
              <Stop offset="0" stopColor="#92D8CB" />
              <Stop offset=".39" stopColor="#FEF1C0" />
              <Stop offset=".59" stopColor="#FFC588" />
              <Stop offset="1" stopColor="#FFE8BE" />
            </LinearGradient>
            <LinearGradient id={id + 'water'} x2="0%" y2="100%">
              <Stop offset="0" stopColor="#85D4BF" />
              <Stop offset=".6" stopColor="#268D86" />
              <Stop offset="1" stopColor="#135451" />
            </LinearGradient>
            <LinearGradient id={id + 'cliff'} x2="10%" y2="90%">
              <Stop offset="0" stopColor="#52896A" />
              <Stop offset="1" stopColor="#113D39" />
            </LinearGradient>
          </Defs>
          <Rect width="480" height="420" fill={paint('sky')} />
          <Path
            fill="#FFF8DE"
            opacity=".76"
            d="M-20 116Q8 76 41 96Q67 54 103 83Q115 93 122 90Q154 84 162 106L202 112Z M322 76Q342 68 358 70Q378 45 403 62Q438 28 478 59L500 78Z"
          />
          <Path
            fill="#DBA77E"
            opacity=".47"
            d="M0 139Q50 144 71 151T197 175T336 144T480 160V235H0Z"
          />
          <Path fill="#72AB90" d="M0 122C123 117 112 209 241 204C328 199 433 151 480 169V242H0Z" />
          <Rect y="220" width="480" height="200" fill={paint('water')} />
          <Path
            d="M124 221H314L267 226L211 227L279 235L223 242L176 241L249 235L172 229Z M167 250H261L195 255Z M54 271H161L114 274Z M278 280H376L327 284Z"
            fill="#FFF1AD"
            opacity=".85"
          />
          <Path d="M0 168Q61 179 82 206T165 239H0Z" fill={paint('cliff')} />
          <Path
            d="M480 134Q450 134 432 154C414 172 380 155 350 193L321 234L268 260H480Z"
            fill={paint('cliff')}
          />
          <Path d="M480 165L435 178L408 224L367 249L341 258L480 261Z" fill="#183F3F" />
          <Path d="M0 297Q58 265 159 323Q272 363 375 317L480 298V420H0Z" fill="#428A66" />
          <Path d="M0 343Q87 297 226 338T480 319V420H0Z" fill={paint('cliff')} />
          <Path d="M0 379Q135 329 296 367T480 357V420H0Z" fill="#143F37" />
        </Svg>
        <View
          style={{
            position: 'absolute',
            height: '52%',
            aspectRatio: 1,
            top: '6%',
            left: '43%',
            transform: [{ translateX: -0.26 * h }],
          }}
        >
          <Svg width="100%" height="100%" viewBox="0 0 220 220">
            <Defs>
              <RadialGradient id={id + 'glow'}>
                <Stop offset=".3" stopColor="#FFEE9B" />
                <Stop offset="1" stopColor="#FFF5AA" stopOpacity="0" />
              </RadialGradient>
              <LinearGradient id={id + 'sun'} x2="0%" y2="100%">
                <Stop offset="0" stopColor="#FFFECE" />
                <Stop offset="1" stopColor="#FFBB62" />
              </LinearGradient>
            </Defs>
            <Circle cx="110" cy="111" r="110" fill={paint('glow')} />
            <Circle cx="110" cy="111" r="45" fill={paint('sun')} />
            <Path
              d="M53 39q9 -2 17 7q3 -10 14 -11M89 54q6 -1 10 5q2 -6 9 -7M129 23q5 -1 9 3q2 -5 7 -6"
              fill="none"
              stroke="#285852"
              strokeLinecap="round"
              strokeWidth="3"
            />
          </Svg>
        </View>
        <View
          style={{
            position: 'absolute',
            bottom: '55%',
            height: '37%',
            right: '8%',
            aspectRatio: 0.69,
          }}
        >
          <Svg width="100%" height="100%" viewBox="0 0 80 116">
            <G>
              <Path d="M24 113L33 41H58L66 113Z" fill="#FFFADE" />
              <Path d="M49 41H58L66 113H52Z" fill="#E0B68A" />
              <Path d="M30 59H60L62 73H29ZM27 90H64L66 104H25Z" fill="#D75D36" />
              <Path
                d="M27 42V37H64V42ZM32 36V20H59V36ZM27 20L45 6L64 20ZM44 7V0H46V7Z"
                fill="#184D45"
              />
              <Rect x="36" y="23" width="11" height="11" rx="1" fill="#FFEC85" />
              <Rect x="50" y="23" width="6" height="11" fill="#FAD28B" />
              <Path d="M2 114L10 86H35L37 114Z" fill="#FFF2C8" />
              <Path d="M4 88L15 76H33L39 88Z" fill="#B44C28" />
              <Path d="M15 113V99Q20 93 25 99V113Z" fill="#265645" />
            </G>
          </Svg>
        </View>
        <Animated.View
          style={{
            position: 'absolute',
            top: '51%',
            left: '19%',
            width: h * 0.16,
            height: h * 0.1,
            transform: [
              { translateX: Animated.multiply(tide, h * 0.095) },
              {
                translateY: tide.interpolate({
                  inputRange: [0, 0.25, 0.5, 0.75, 1],
                  outputRange: [0, 2, 0, 2, 0],
                }),
              },
            ],
          }}
        >
          <Svg width="100%" height="100%" viewBox="0 0 70 42">
            <Path fill="#FFF7D6" d="M3 25H66L55 36H18Z M14 23L28 10H54L60 23Z" />
            <Path fill="#C55533" d="M9 29H62L60 32H13ZM31 10V4H41V10Z" />
            {[26, 35, 44].map((x) => (
              <Rect key={x} x={x} y="14" width="6" height="6" rx="1" fill="#28736B" />
            ))}
            <Ellipse cx="36" cy="39" rx="29" ry="1.5" fill="#FFF4BB" opacity=".7" />
          </Svg>
        </Animated.View>
        {[false, true].map((side) => (
          <View
            key={String(side)}
            style={{
              position: 'absolute',
              width: '27%',
              bottom: -4,
              height: '35%',
              ...(side ? { right: -2, transform: [{ scaleX: -1 }] } : { left: -2 }),
            }}
          >
            <Svg width="100%" height="100%" viewBox="0 0 108 129" preserveAspectRatio="none">
              <Path
                fill="#185750"
                d="M0 129V0Q44 27 26 81Q49 36 67 34Q77 73 48 110L97 91L100 130Z"
              />
              <Path
                fill="#59995A"
                d="M0 129L0 39Q27 51 24 99Q39 65 57 70Q63 90 40 122Q66 97 108 116L108 129Z"
              />
              <Path
                d="M17 128Q15 92 44 66M47 125L76 95"
                stroke="#FFDA7C"
                strokeWidth="2"
                fill="none"
              />
              <Circle cx="45" cy="64" r="5" fill="#FFD168" />
              <Circle cx="77" cy="94" r="4" fill="#FF9773" />
            </Svg>
          </View>
        ))}
      </View>
      <View
        style={{
          position: 'absolute',
          bottom: '10%',
          alignSelf: 'center',
          flexDirection: 'row',
          alignItems: 'flex-end',
        }}
      >
        {step < 0 && (
          <View style={{ marginRight: -size * 0.11 }}>
            <Guide name="memo" size={size * 0.59} interactive mood="think" />
          </View>
        )}
        <View style={{ zIndex: 1 }} key={lead}>
          <ReadingGuide name={lead} size={size} mood={mood} interactive />
        </View>
        {step < 0 && (
          <View style={{ marginLeft: -size * 0.11 }}>
            <Guide name="swift" size={size * 0.57} interactive />
          </View>
        )}
      </View>
    </View>
  );
}
