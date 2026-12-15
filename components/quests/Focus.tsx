import React, { useEffect, useId, useRef } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

type Mood = 'welcome' | 'think' | 'cheer' | 'hint' | 'read';
type FocusProps = { size?: number; mood?: Mood; reduced?: boolean };

const ink = '#18243E';
const cream = '#FFF5DC';
const native = Platform.OS !== 'web';
const ease = Easing.out(Easing.cubic);

// Degrees at rest, and the two small accents in the entrance gesture.
// The actor holds the final pose even if the device suppresses all motion.
const poses = {
  welcome: { head: [-3, 4, -3], left: [110, 125, 110], right: [-9, -17, -9] },
  think:   { head: [8, 3, 8], left: [8, 5, 8], right: [0, 0, 0] },
  cheer:   { head: [-5, 2, -5], left: [115, 127, 115], right: [-115, -127, -115] },
  hint:    { head: [-5, 0, -5], left: [11, 6, 11], right: [-97, -110, -97] },
  read:    { head: [2, 0, 2], left: [0, 0, 0], right: [0, 0, 0] },
};

function Glint({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <Path transform={`translate(${x} ${y}) scale(${scale})`}
      d="M0 -12 Q1 -2 9 0 Q1 2 0 12 Q-1 2 -9 0 Q-1 -2 0 -12Z" fill="#FFC94A" />
  );
}

/** Focus, the reading fox. Layers share a 240-unit stage, with independent
 * shoulder pivots, head tilt and eyelids. No JS work per SVG path per frame. */
export function Focus({ size = 144, mood = 'welcome', reduced = false }: FocusProps) {
  const id = 'fox' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const beat = useRef(new Animated.Value(0)).current;
  const lids = useRef(new Animated.Value(1)).current;
  const reading = mood === 'read';
  const cheering = mood === 'cheer';
  const thinking = mood === 'think';
  const hint = mood === 'hint';
  const pose = poses[mood];
  const unit = size / 240;

  useEffect(() => {
    beat.setValue(0);
    lids.setValue(1);
    if (reduced) return;
    const move = (toValue: number, duration: number) =>
      Animated.timing(beat, { toValue, duration, easing: ease, useNativeDriver: native });
    const gesture = Animated.sequence([
      move(1, cheering ? 200 : 290), move(2, 240),
      ...(mood === 'welcome' ? [move(1, 200), move(2, 220)] : []),
    ]);
    gesture.start();

    // Rest between blinks. The reading and smiling poses stay perfectly still.
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    const blink = Animated.sequence([
      Animated.timing(lids, { toValue: 0.075, duration: 80, useNativeDriver: native }),
      Animated.timing(lids, { toValue: 1, duration: 125, useNativeDriver: native }),
    ]);
    function scheduleBlink() {
      timer = setTimeout(() => {
        blink.reset();
        blink.start(({ finished }) => { if (active && finished) scheduleBlink(); });
      }, 3600 + Math.random() * 2800);
    }
    if (!reading && !cheering) scheduleBlink();
    return () => {
      active = false;
      if (timer !== undefined) clearTimeout(timer);
      gesture.stop();
      blink.stop();
    };
  }, [beat, lids, mood, reduced, reading, cheering]);

  const rotate = (values: number[]) => beat.interpolate({
    inputRange: [0, 1, 2], outputRange: values.map(v => v + 'deg'),
  });
  const lift = beat.interpolate({
    inputRange: [0, 1, 2], outputRange: [0, unit * (cheering ? -10 : reading ? 2 : -3), 0],
  });
  const lookX = thinking ? 5 : hint ? 4 : 0;
  const lookY = reading ? 5 : thinking ? -4 : 0;
  const arm = (side: 'left' | 'right') => (
    <Animated.View style={{
      position: 'absolute', top: unit * 97, left: unit * (side === 'left' ? (cheering || mood === 'welcome' ? 6 : 13) : (cheering ? 92 : 85)),
      height: 132 * unit, width: 132 * unit, transform: [{ rotate: rotate(pose[side]) }],
    }}>
      <Svg width="100%" height="100%" viewBox="0 0 132 132">
        <Path d="M54 68 C52 50 77 48 79 65 L79 100 Q78 115 66 116 Q53 115 53 99Z" fill="#D45121"/>
        <Path d="M54 66 C54 50 75 50 76 65 L75 103 L54 101Z" fill="#FF862E"/>
        <Path d="M58 67 L58 89" stroke="#FFA54B" strokeWidth="4" strokeLinecap="round"/>
        <Path d="M53 94 Q65 101 79 94 L80 109 C81 130 51 130 52 109Z" fill={ink}/>
        <Path d="M55 101 Q65 105 76 100 C80 115 69 117 62 115 Q54 113 55 101Z" fill="#30405D"/>
        {(cheering || (mood === 'welcome' && side === 'left')) && (
          <G fill="#FFA081">
            <Ellipse cx="66" cy="106" rx="6" ry="4.5"/>
            <Circle cx="59" cy="112" r="2"/><Circle cx="66" cy="115" r="2"/><Circle cx="73" cy="112" r="2"/>
          </G>
        )}
      </Svg>
    </Animated.View>
  );

  return (
    <View pointerEvents="none" accessible={false} accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 240 240" style={{ position: 'absolute' }}>
        <Ellipse cx="121" cy="219" rx="88" ry="9" fill={ink} opacity={0.10}/>
        <Ellipse cx="117" cy="218" rx="58" ry="5" fill={ink} opacity={0.13}/>
      </Svg>
      <Animated.View style={{ width: size, height: size, transform: [{ translateY: lift }] }}>
        <Svg width={size} height={size} viewBox="0 0 240 240" style={{ position: 'absolute' }}>
          <Defs>
            <LinearGradient id={id + 'body'} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0" stopColor="#C14B24"/><Stop offset=".54" stopColor="#F77824"/>
              <Stop offset="1" stopColor="#D65320"/>
            </LinearGradient>
          </Defs>
          {/* Brush tail with a paper-white tip. */}
          <Path d="M137 212 C195 237 234 183 217 113 C206 136 163 131 149 164Z" fill="#D64A21"/>
          <Path d="M144 203 C196 222 228 173 217 113 C201 140 169 126 148 169Z" fill="#FF8B2F"/>
          <Path d="M169 147 C186 133 207 135 217 113 Q225 142 218 168 L207 156 L205 170 L192 152 L188 164Z" fill={cream}/>
          <Path d="M70 208 C62 183 72 163 86 135 H147 C163 160 173 184 161 209 Q118 230 70 208Z" fill={`url(#${id}body)`}/>
          <Path d="M96 149 Q79 171 91 199 Q115 221 140 199 Q151 172 134 149Z" fill={cream}/>
          <Path d="M80 194 C56 192 55 222 76 221 H94 C110 221 108 197 80 194Z M151 194 C175 192 176 222 155 221 H137 C121 221 123 197 151 194Z" fill={ink}/>
          <Path d="M69 206 Q78 198 88 206 M143 206 Q152 198 161 206" stroke="#374664" strokeWidth="6" strokeLinecap="round"/>
          {cheering && <><Glint x={21} y={91}/><Glint x={207} y={66} scale={1.3}/><Glint x={189} y={29} scale={.65}/></>}
          {hint && <Glint x={213} y={119}/>}
          {thinking && <><Circle cx="194" cy="53" r="4" fill="#FFB233"/><Glint x={208} y={34}/></>}
        </Svg>
        {!reading && arm('left')}
        {!reading && !thinking && arm('right')}
        {/* Rolled indigo neckerchief with a brass north-star pin. */}
        <Svg width={size} height={size} viewBox="0 0 240 240" style={{ position: 'absolute' }}>
          <Path d="M89 152 Q66 167 47 161 L53 173 L41 175 Q64 188 92 159Z" fill="#253C76"/>
          <Path d="M85 153 Q68 172 47 161 L53 173 Q67 177 85 153Z" fill="#4665C5"/>
          <Path d="M73 135 Q115 149 158 135 L157 151 Q119 179 78 155Z" fill="#203560"/>
          <Path d="M73 132 Q115 144 158 132 L157 146 Q116 167 74 148Z" fill="#4766CF"/>
          <Circle cx="90" cy="154" r="11" fill={ink}/><Glint x={90} y={154} scale={.82}/>
        </Svg>
        <Animated.View style={{ width: size, height: 166 * unit, transform: [{ rotate: rotate(pose.head) }] }}>
          <Svg width="100%" height="100%" viewBox="0 0 240 166">
            <Defs>
              <LinearGradient id={id + 'fur'} x1="30%" y1="0%" x2="53%" y2="100%">
                <Stop offset="0" stopColor="#FFB043"/><Stop offset=".5" stopColor="#FF8429"/>
                <Stop offset="1" stopColor="#E65922"/>
              </LinearGradient>
            </Defs>
            {[false, true].map(mirror => (
              <G key={String(mirror)} transform={mirror ? 'translate(230 0) scale(-1 1)' : undefined}>
                <Path d="M42 86 Q24 49 37 19 Q40 10 51 15 Q84 27 94 58Z" fill={ink}/>
                <Path d="M42 86 Q31 64 32 38 Q45 43 57 37 L57 30 L72 34 L94 58Z" fill="#FF872E"/>
                <Path d="M49 78 Q39 52 45 34 Q67 43 78 60Z" fill="#B63D26"/>
                <Path d="M52 72 Q45 54 48 43 Q65 51 71 64Z" fill="#FFAB8B"/>
              </G>
            ))}
            <Path d="M43 69 Q65 32 103 38 L95 28 Q110 28 121 37 Q128 30 146 32 L137 41 Q177 46 190 77 L201 86 L194 89 Q201 103 210 109 L198 113 L203 120 Q171 147 115 149 Q57 148 27 120 L32 113 L20 109 Q32 100 36 89 L29 86Z" fill={`url(#${id}fur)`}/>
            <Path d="M25 108 Q62 86 97 108 Q115 117 133 108 Q168 86 205 108 L196 113 L201 119 Q166 150 115 149 Q63 150 29 119 L34 113Z" fill="#F4CF9F"/>
            <Path d="M25 108 C50 91 76 96 94 106 Q115 117 136 106 C154 96 180 91 205 108 L193 111 L198 117 Q164 144 115 143 Q66 144 32 117 L37 111Z" fill={cream}/>
            <Path d="M52 73 Q63 53 87 49" stroke="#FFC05D" strokeWidth="5" fill="none" strokeLinecap="round"/>
            <Ellipse cx="61" cy="113" rx="10" ry="5" fill="#FFB28F"/>
            <Ellipse cx="169" cy="113" rx="10" ry="5" fill="#FFB28F"/>
            <Path d={thinking ? 'M68 64 Q76 69 86 66 M142 60 Q151 54 161 60' : hint ? 'M68 64 Q78 57 85 62 M144 69 Q153 69 160 64' : 'M68 65 Q75 58 85 62 M145 62 Q155 58 162 65'}
              stroke="#873722" strokeWidth="5" strokeLinecap="round" fill="none"/>
            <Path d="M105 110 Q115 105 125 110 Q128 115 115 121 Q102 115 105 110Z" fill={ink}/>
            <Path d="M110 111 L115 110.5" stroke="#7C879A" strokeWidth="2" strokeLinecap="round"/>
            {cheering ? (
              <Path d="M102 123 Q115 127 128 123 Q126 137 115 137 Q104 137 102 123Z" fill={ink}/>
            ) : (
              <Path d={thinking ? 'M119 130 Q124 127 129 130' : reading ? 'M109 126 Q115 131 121 126' : 'M104 125 Q116 136 129 123'}
                fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round"/>
            )}
          </Svg>
          <Animated.View style={{ position: 'absolute', left: 50 * unit, top: 71 * unit, width: 130 * unit,
            height: 40 * unit, transform: [{ scaleY: lids }] }}>
            <Svg width="100%" height="100%" viewBox="0 0 130 40">
              {[29, 101].map(x => cheering ? (
                <Path key={x} d={`M${x-12} 22 q12 -18 24 0`} stroke={ink} strokeWidth="7" strokeLinecap="round" fill="none"/>
              ) : (
                <G key={x} transform={`translate(${x + lookX} ${18 + lookY})`}>
                  <Ellipse rx="12" ry={reading ? 11 : 15} fill={ink}/>
                  <Circle cx="-3.5" cy="-5" r="4.3" fill="#FFF"/>
                  <Circle cx="4" cy="5" r="2" fill="#ADB9ED"/>
                </G>
              ))}
            </Svg>
          </Animated.View>
        </Animated.View>
        {thinking && (
          <Svg width={size} height={size} viewBox="0 0 240 240" style={{ position: 'absolute' }}>
            <Path d="M157 161 Q158 188 141 182 Q123 175 122 149 L140 143Z" fill="#F5802A"/>
            <Path d="M124 159 C100 144 130 124 139 142 L144 153 Q137 165 124 159Z" fill={ink}/>
          </Svg>
        )}
        {reading && (
          <Svg width={size} height={size} viewBox="0 0 240 240" style={{ position: 'absolute' }}>
            <Path d="M55 158 L115 169 L175 158 L169 209 L115 221 L61 209Z" fill={ink}/>
            <Path d="M61 157 Q88 149 115 166 Q141 149 169 157 L167 168 L115 177 L64 168Z" fill={cream}/>
            <Path d="M55 160 L115 173 L175 160 L168 204 L115 216 L62 204Z" fill="#3454AE"/>
            <Path d="M55 160 L115 173 L115 216 L62 204Z" fill="#5379DE"/>
            <Path d="M112 171 H118 V216 H112Z" fill="#223568"/>
            <Path d="M143 165 L143 188 L149 184 L155 186 L155 162Z" fill="#FFC94A"/>
            <Ellipse cx="61" cy="185" rx="12" ry="14" fill={ink}/>
            <Ellipse cx="169" cy="185" rx="12" ry="14" fill={ink}/>
          </Svg>
        )}
      </Animated.View>
    </View>
  );
}
