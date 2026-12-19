import { LinearGradient as Wash } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, View, StyleSheet } from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  Path,
  G,
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import type { Landscape, Motif, Scene } from '../../lib/landscape';
import type { SerialWorld } from '../../lib/serials';
const ink = '#392D32',
  gold = '#F9B743',
  red = '#C94322',
  teal = '#14726D',
  ivory = '#FFF6D6';
const constellations = {
  1: [
    [15, 23],
    [105, 23],
    [105, 77],
    [15, 77],
    [15, 23],
    [60, 56],
    [105, 23],
  ],
  2: [
    [9, 51],
    [30, 51],
    [40, 21],
    [59, 88],
    [76, 12],
    [88, 51],
    [111, 51],
  ],
  3: [
    [12, 87],
    [31, 71],
    [27, 38],
    [58, 19],
    [103, 12],
    [96, 53],
    [60, 77],
    [31, 71],
    [69, 38],
  ],
  4: [
    [60, 78],
    [12, 64],
    [12, 20],
    [60, 35],
    [108, 20],
    [108, 64],
    [60, 78],
    [60, 35],
  ],
  5: [
    [20, 10],
    [20, 90],
    [96, 50],
    [20, 10],
  ],
  6: [
    [60, 6],
    [72, 36],
    [109, 39],
    [81, 61],
    [90, 93],
    [60, 75],
    [30, 93],
    [39, 61],
    [11, 39],
    [48, 36],
    [60, 6],
  ],
};
function Art({ kind, world, id }: { kind: Motif; world: SerialWorld; id: string }) {
  switch (kind) {
    case 'stars': {
      const points = constellations[world];
      const d = 'M' + points.map((p) => p.join(' ')).join('L');
      return (
        <>
          <Path d={d} fill="none" stroke="#1D3554" strokeWidth={4} />
          <Path d={d} stroke={ivory} strokeWidth={1.6} fill="none" />
          {points.slice(0, -1).map(([x, y], i) => (
            <G key={i} x={x} y={y}>
              <Circle r={9} fill={gold} opacity={0.35} />
              <Path
                d="M0 -9 L2 -2 8 0 2 2 0 9 -2 2 -8 0 -2 -2Z"
                fill={ivory}
                stroke="#8E4710"
                strokeWidth={1}
              />
            </G>
          ))}
        </>
      );
    }
    case 'gulls':
      return (
        <>
          {[
            [4, 29, 0.92],
            [53, 12, 0.64],
            [51, 58, 0.81],
          ].map(([x, y, s], i) => (
            <G key={x} transform={'translate(' + x + ' ' + y + ') scale(' + s + ')'}>
              <Path
                d={
                  i === 2
                    ? 'M0 19Q20 5 39 15Q59 -1 78 7Q56 7 41 25L31 24L22 30L23 22Z'
                    : 'M0 4 Q24 -3 39 16Q57 3 81 13Q56 10 41 26L28 21L19 24L26 17Z'
                }
                fill={ivory}
                stroke="#21404A"
                strokeWidth={2.2}
              />
              <Path d="M33 18L41 22L55 13" fill="none" stroke="#9D8878" strokeWidth={2} />
            </G>
          ))}
        </>
      );
    case 'boat':
      return (
        <>
          <Path
            d="M3 83Q26 80 46 84T110 82 M41 90H80M13 87H27"
            stroke={ivory}
            fill="none"
            strokeWidth={2}
          />
          <Path d="M58 6V79M20 70L58 13L99 70" fill="none" stroke={ink} strokeWidth={2} />
          <Path d="M55 15Q27 46 21 66L55 61Z" fill={ivory} stroke={ink} />
          <Path d="M63 17Q90 43 94 62L63 66Z" fill={red} stroke={ink} />
          <Path d="M71 30L71 60M77 38V59M83 47V59" stroke={gold} />
          <Path d="M57 7L39 10L57 15Z" fill={red} />
          <Path d="M10 69L108 65L90 81H28Z" fill="#133B40" stroke={ink} />
          <Path d="M19 72L101 69L94 74H22Z" fill={gold} />
        </>
      );
    case 'beam':
      return (
        <>
          <Defs>
            <LinearGradient id={id} x1="0%" x2="100%" y1="0%" y2="0%">
              <Stop offset="0" stopColor="#FFFAB0" stopOpacity="0" />
              <Stop offset="1" stopColor="#FFED83" stopOpacity=".93" />
            </LinearGradient>
          </Defs>
          <Path d="M0 16L113 48V52L0 84Z" fill={'url(#' + id + ')'} />
          <Circle cx="113" cy="50" r="8" fill={gold} opacity={0.65} />
          <Circle cx="113" cy="50" r="4" fill="white" />
        </>
      );
    case 'signal':
      return (
        <G stroke={ink} strokeWidth={2}>
          <Path d="M55 34H65V91H55ZM43 90H77V96H43Z" fill="#75503C" />
          <Path d="M35 10H85V56H35Z" fill="#27352F" />
          <Path d="M30 13L39 5H81L90 13Z" fill={red} />
          <Circle cx={60} cy={33} r={18} fill={gold} />
          <Circle cx={60} cy={33} r={14} fill="#68EEA2" />
          <Circle cx={56} cy={28} r={5} fill={ivory} stroke="none" />
          <Path d="M48 60H73M48 70H73M48 80H73" />
        </G>
      );
    case 'balloon':
      return (
        <G stroke={ink} strokeWidth={1.5}>
          <Path d="M50 72C10 38 30 4 60 4S110 38 70 72Z" fill={red} />
          <Path d="M55 72C31 33 46 5 60 4C74 5 89 33 65 72Z" fill={ivory} />
          <Path d="M58 72Q43 25 60 4Q77 25 62 72Z" fill={gold} />
          <Path d="M31 40Q60 52 89 40L86 50Q60 62 34 50Z" fill={teal} />
          <Path d="M50 72L54 89M70 72L66 89M51 85H69L67 95H53Z" fill="#AA5529" />
        </G>
      );
    case 'clock':
      return (
        <G stroke={ink}>
          <Path d="M57 19V0H63V19" fill={gold} />
          <Circle cx="60" cy="54" r="39" strokeWidth="3" fill={gold} />
          <Circle cx="60" cy="54" r="33" fill={ivory} />
          {Array.from({ length: 12 }, (_, i) => (
            <Path
              key={i}
              d="M60 24V30"
              transform={'rotate(' + 30 * i + ' 60 54)'}
              strokeWidth={2}
            />
          ))}
          <Path d="M41 43L60 54L78 36" strokeWidth={3} fill="none" />
          <Circle cx="60" cy="54" r="4" fill={red} />
        </G>
      );
    case 'wings':
      return (
        <>
          {[
            [20, 42, 1],
            [78, 26, 0.75],
            [87, 78, 0.52],
          ].map(([x, y, k], i) => (
            <G
              key={i}
              transform={
                'translate(' +
                x +
                ' ' +
                y +
                ') rotate(' +
                (i === 1 ? 22 : -18) +
                ') scale(' +
                k +
                ')'
              }
              stroke={ink}
              strokeWidth="2"
            >
              <Path
                d="M0 0Q-26 -34 -19 -4Q-19 2 -11 4Q-17 19 -6 15L0 6L6 15Q17 19 11 4Q19 2 19 -4Q26 -34 0 0Z"
                fill={i === 1 ? ivory : gold}
              />
              <Path d="M0 9V-3L5 -12M0 -3L-6 -12M-15 -6L0 5L15 -6" fill="none" />
            </G>
          ))}
        </>
      );
    case 'dragonfly':
      return (
        <G transform="rotate(34 60 50)" stroke="#164841" strokeWidth={2}>
          <Path
            d="M60 38C-11 -7 -12 34 60 42C-16 46 10 78 60 46C110 78 136 46 60 42C132 34 131 -7 60 38Z"
            fill="#DEFFF0"
            fillOpacity={0.9}
          />
          <Path d="M13 22L60 41L105 22M21 54L60 43L100 54" fill="none" strokeWidth={1} />
          <Path d="M56 30Q51 49 60 92Q69 49 64 30Z" fill={teal} />
          <Circle cx={60} cy={26} r={6} fill={gold} />
          <Path d="M56 52H64M57 61H63M58 71H62" stroke={gold} />
        </G>
      );
    case 'bloom':
      return (
        <>
          {[
            [21, 55, 14],
            [59, 41, 20],
            [89, 74, 14],
            [100, 21, 10],
            [34, 82, 9],
          ].map(([x, y, r], i) => (
            <G key={i} x={x} y={y}>
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <Ellipse
                  key={a}
                  cx={0}
                  cy={r * 0.63}
                  rx={r * 0.52}
                  ry={r * 0.86}
                  transform={'rotate(' + a + ')'}
                  fill={i % 2 ? ivory : '#FFBE39'}
                  stroke="#9C5116"
                />
              ))}
              <Circle r={r * 0.46} fill={i % 2 ? gold : '#AF4317'} />
            </G>
          ))}
        </>
      );
    case 'lantern':
      return (
        <G stroke={ink} strokeWidth={2}>
          <Path d="M60 0V22M54 19H66L86 36H34Z" fill="#9E5826" />
          <Path d="M37 36H83L75 78H45Z" fill="#FFF6A3" />
          <Path d="M47 36L53 79H66L73 36M39 78H81L68 86H52Z" fill={gold} />
          <Path d="M60 86V98" strokeWidth={4} />
        </G>
      );
    case 'crane':
      return (
        <G stroke="#534468" strokeWidth="1.5" strokeLinejoin="round">
          <Path d="M4 28L23 21L45 54L56 4L73 51L115 24L69 73L39 65L19 29Z" fill={ivory} />
          <Path d="M45 54L80 35L69 73L57 96L55 61Z" fill="#E0BBE6" />
          <Path d="M55 61L80 35L57 96Z" fill="#9369A6" />
          <Path d="M23 21L19 29L4 28Z" fill={red} />
        </G>
      );
    case 'pages':
      return (
        <G stroke="#573956" strokeWidth="2">
          <Path d="M6 48Q40 41 60 56Q80 41 114 48V85Q81 78 60 91Q36 78 6 85Z" fill="#7E3458" />
          <Path d="M10 41Q38 35 60 54Q82 35 110 41V78Q82 72 60 86Q38 72 10 78Z" fill={ivory} />
          <Path d="M60 85V54Q41 35 46 16Q69 20 73 38L60 54" fill="#FFE3A0" />
          {[48, 55, 62, 69].map((y) => (
            <Path
              key={y}
              d={'M17 ' + y + 'q16 -1 35 7m16 0q19 -8 35 -7'}
              strokeWidth="1"
              fill="none"
            />
          ))}
        </G>
      );
    case 'kite':
      return (
        <>
          <Path d="M53 62C31 63 44 82 25 83Q9 84 7 99" stroke={ink} fill="none" strokeWidth={2} />
          <G stroke={ink} strokeWidth={1.5}>
            <Path d="M55 68L44 24L81 4L96 42Z" fill={ivory} />
            <Path d="M55 68L44 24L96 42L81 4Z" fill={red} />
            <Path d="M32 63L49 75V65L31 73Z M19 77L31 88L33 79L18 86Z" fill={gold} />
          </G>
        </>
      );
    case 'flags':
    case 'lights':
      return (
        <>
          <Path d="M1 22Q60 71 119 22" fill="none" stroke={ink} strokeWidth="2" />
          {Array.from({ length: 9 }, (_, i) => {
            const t = (i + 1) / 10;
            return (
              <G key={i} x={1 + t * 118} y={22 + 98 * t * (1 - t)}>
                {kind === 'lights' ? (
                  <>
                    <Circle r={11} cy="8" fill={gold} opacity=".35" />
                    <Circle r="4" cy="8" fill="#FFF3AD" stroke="#A85B12" />
                  </>
                ) : (
                  <Path
                    d="M-6 0H6L0 19Z"
                    fill={[red, gold, teal][i % 3]}
                    stroke={ink}
                    strokeWidth=".7"
                    transform={'rotate(' + (4 - i) * 9 + ')'}
                  />
                )}
              </G>
            );
          })}
        </>
      );
    case 'comet':
      return (
        <>
          <Path d="M15 81L119 9L25 79Z" fill={ivory} />
          <Path d="M13 71L79 25M32 78L88 36" fill="none" stroke="#BFDFFD" />
          <Circle cx="18" cy="79" r="11" fill={gold} opacity=".35" />
          <Circle cx="18" cy="79" r="4" fill="white" />
        </>
      );
    case 'planet':
      return (
        <G transform="rotate(-24 60 50)">
          <Circle cx={60} cy={50} r={28} fill="#F9D694" />
          <Path
            d="M40 31Q59 41 83 36M33 43Q63 58 86 47M39 65Q61 76 81 64"
            stroke="#D79068"
            strokeWidth="4"
            fill="none"
          />
          <Path
            d="M34 41C-33 42 13 76 95 59Q141 45 86 42"
            stroke="#D9D5FF"
            strokeWidth="4"
            fill="none"
          />
        </G>
      );
    case 'aurora':
      return (
        <>
          <Defs>
            <LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0" stopColor="#7757FF" stopOpacity="0" />
              <Stop offset=".39" stopColor="#28AEF3" stopOpacity=".17" />
              <Stop offset=".68" stopColor="#37F7CC" stopOpacity=".59" />
              <Stop offset=".81" stopColor="#9EFF9F" stopOpacity=".8" />
              <Stop offset="1" stopColor="#3CE4FF" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          {Array.from({ length: 96 }, (_, i) => {
            const t = i / 95;
            const y = 70 - 12 * Math.sin(10 * t) - 4 * Math.cos(21 * t);
            const height = 50 + 7 * Math.sin(7 * t) + 11 * Math.cos(28 * t) + 5 * Math.sin(193 * t);
            return (
              <Path
                key={i}
                opacity={Math.sin(Math.PI * t) * (0.68 + 0.18 * Math.cos(2.4 * i))}
                d={'M' + i * 1.25 + ' ' + y + 'l5 -' + height + 'h1.48l-5 ' + height + 'Z'}
                fill={'url(#' + id + ')'}
              />
            );
          })}
        </>
      );
  }
}

// Both the album and the full map use the same print coordinates. The art underneath never moves.
export function Landmark({
  entry,
  world,
  width,
  total,
  motion,
  detail = false,
}: {
  entry: Scene;
  world: SerialWorld;
  width: number;
  total: number;
  motion: boolean;
  detail?: boolean;
}) {
  const phase = useRef(new Animated.Value(0)).current;
  const id = 'land' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const kind = entry.motif;
  const beam = kind === 'beam',
    wide = kind === 'aurora',
    lights = kind === 'lights' || kind === 'flags',
    stars = kind === 'stars';
  const flying = ['gulls', 'balloon', 'wings', 'crane', 'dragonfly', 'comet', 'kite'].includes(
    kind,
  );
  const stationary =
    beam ||
    stars ||
    lights ||
    kind === 'clock' ||
    kind === 'signal' ||
    kind === 'bloom' ||
    kind === 'pages';
  const d =
    width *
    (beam ? 0.73 : wide ? 0.98 : lights ? 0.39 : stars ? 0.25 : kind === 'signal' ? 0.16 : 0.225);
  const h = wide ? d * 0.47 : (d * 5) / 6;
  useEffect(() => {
    if (!motion || (stationary && !stars && !beam && kind !== 'lights')) {
      phase.setValue(beam ? 0.5 : 0.27);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(phase, {
        toValue: 1,
        duration: beam
          ? 6200
          : kind === 'comet'
            ? 8000
            : stars
              ? 4700
              : kind === 'dragonfly'
                ? 3450
                : 6700 + world * 380,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
        isInteraction: false,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
      phase.setValue(0);
    };
  }, [phase, motion, kind, beam, stars, world, stationary]);
  const cycle = (range: number[]) =>
    phase.interpolate({
      inputRange: range.map((_, i) => i / (range.length - 1)),
      outputRange: range,
    });
  const bob = flying ? d * 0.09 : kind === 'boat' ? d * 0.025 : wide ? d * 0.03 : 0;
  const drift = flying ? d * 0.12 : kind === 'boat' ? d * 0.06 : 0;
  const opacity = beam
    ? phase.interpolate({
        inputRange: [0, 0.06, 0.12, 0.17, 0.23, 0.33, 0.48, 0.58, 0.67, 1],
        outputRange: [0.17, 1, 0.2, 1, 0.16, 0.17, 1, 1, 0.17, 0.17],
      })
    : kind === 'comet'
      ? cycle([0.12, 0.95, 1, 0.55, 0.12])
      : stars || wide || kind === 'lights'
        ? cycle([0.76, 1, 0.85, 0.96, 0.76])
        : 1;
  const glow = stars ? '#111D48' : world === 6 ? '#B99DFF' : '#FFDE79';
  return (
    <Animated.View
      pointerEvents="none"
      accessible={false}
      style={{
        position: 'absolute',
        width: d,
        height: h,
        left: width * entry.x - d * (beam ? 113 / 120 : 0.5),
        top: total * entry.y - h * 0.5,
        opacity,
        transform: [
          { translateX: cycle([0, -drift, -drift * 0.7, 0, drift * 0.65, drift, 0]) },
          { translateY: cycle([0, bob * 0.7, bob, 0, -bob, -bob * 0.65, 0]) },
          {
            rotate: phase.interpolate({
              inputRange: [0, 0.25, 0.5, 0.75, 1],
              outputRange:
                stationary || wide
                  ? ['0deg', '0deg', '0deg', '0deg', '0deg']
                  : ['0deg', '-3deg', '0deg', '3deg', '0deg'],
            }),
          },
        ],
      }}
    >
      {!beam && !wide && (
        <View style={[StyleSheet.absoluteFill, { transform: [{ scale: detail ? 1.95 : 1.55 }] }]}>
          <Svg width="100%" height="100%" viewBox="0 0 120 100">
            <Defs>
              <RadialGradient id={id + 'glow'} cx=".5" cy=".5" rx=".5" ry=".5">
                <Stop offset="0" stopColor={glow} stopOpacity={stars ? 0.94 : 0.58} />
                <Stop offset="1" stopColor={glow} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Ellipse cx="60" cy="50" rx="60" ry="50" fill={'url(#' + id + 'glow)'} />
          </Svg>
        </View>
      )}
      <View style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" viewBox="0 0 120 100" preserveAspectRatio="none">
          <Art kind={kind} world={world} id={id} />
        </Svg>
      </View>
    </Animated.View>
  );
}
// A reveal changes the light on its own stretch of the route, under all interactive pins.
const tints = {
  1: ['#FFBC69', '#44ABBD', '#E65537'],
  2: ['#FFCC74', '#B44C25', '#7E2937'],
  3: ['#FAE167', '#2CC7B1', '#A8C63F'],
  4: ['#F3AD50', '#C279C6', '#8343CA'],
  5: ['#FFA766', '#44B9C1', '#ED6448'],
  6: ['#5269E2', '#B475FC', '#57C9BD'],
};
export function Sky({ world, index }: { world: SerialWorld; index: number }) {
  const color = tints[world][index] ?? '#172455';
  return (
    <Wash
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      colors={[color + (index === 3 ? '6A' : '45'), color + '08', color + '00', color + '38']}
      start={{ x: 0, y: 0.5 }}
      end={{ x: 1, y: 0.5 }}
      locations={[0, 0.42, 0.64, 1]}
    />
  );
}
export function Scenery({
  atlas,
  width,
  total,
  motion,
}: {
  atlas: Landscape;
  width: number;
  total: number;
  motion: boolean;
}) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false}>
      {atlas.count > 0 && (
        <Wash
          style={StyleSheet.absoluteFill}
          colors={[
            tints[atlas.world][0] + (atlas.entries[0].unlocked ? '48' : '00'),
            tints[atlas.world][0] + '00',
            tints[atlas.world][1] + (atlas.entries[1].unlocked ? '38' : '00'),
            tints[atlas.world][2] + '00',
            tints[atlas.world][2] + (atlas.entries[2].unlocked ? '61' : '00'),
          ]}
          locations={[0, 0.3, 0.5, 0.67, 1]}
        />
      )}
      {atlas.entries[3].unlocked && <Sky world={atlas.world} index={3} />}
      {atlas.entries.map((entry) =>
        entry.unlocked ? (
          <Landmark
            key={entry.title}
            world={atlas.world}
            entry={entry}
            width={width}
            total={total}
            motion={motion}
          />
        ) : null,
      )}
    </View>
  );
}
