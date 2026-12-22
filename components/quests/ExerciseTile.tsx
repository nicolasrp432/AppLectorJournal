import { EXERCISE_TONES as palettes } from '../../constants/colors';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon as Glyph } from '../ui/Icon';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { font, ink as text, sub, u, type Icon } from './ui';
import { useAppearance } from './useAppearance';

type Hue = keyof typeof palettes;
const hues: Record<string, Hue> = {
  schulte: 'mint',
  shapes: 'iris',
  switch: 'peach',
  center: 'ocean',
  radar: 'rose',
  focus_circle: 'mint',
  rhythm: 'peach',
  baseline: 'ocean',
  reading: 'mint',
  reading_test: 'iris',
  tray: 'rose',
  intruder: 'ocean',
  wordspan: 'peach',
  loci: 'iris',
  comprehension: 'mint',
  freereading: 'ocean',
  boss: 'rose',
};
const spare: Hue[] = ['ocean', 'peach', 'iris', 'mint', 'rose'];
const storyIcons: Icon[] = ['storefront', 'time', 'podium', 'pie-chart', 'ticket', 'leaf', 'train'];

type Tone = { deep: string; ink: string };
const W = '#FFFFFF';
const line = (x: number, y: number, w: number, fill: string, o = 1) => (
  <Rect key={x + '-' + y} x={x} y={y} width={w} height={6} rx={3} fill={fill} opacity={o} />
);
// Each drawing shows the one thing the reader does in that exercise. Canvas is 120 by 76.
const drawings: Record<string, (t: Tone) => React.ReactNode> = {
  schulte: ({ ink, deep }) =>
    [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
      <Rect
        key={i}
        x={33 + (i % 3) * 19}
        y={10 + Math.floor(i / 3) * 19}
        width={16}
        height={16}
        rx={4.5}
        fill={i === 4 ? ink : i === 5 || i === 1 ? deep : W}
      />
    )),
  shapes: ({ ink, deep }) => (
    <>
      <Path d="M37 16L52 42H22Z" fill={W} strokeLinejoin="round" stroke={W} strokeWidth={4} />
      <Rect x={47} y={34} width={26} height={26} rx={6} fill={deep} />
      <Circle cx={83} cy={34} r={17} fill={ink} />
      <Circle cx={83} cy={34} r={22} fill="none" stroke={W} strokeWidth={2.5} />
    </>
  ),
  switch: ({ ink, deep }) => (
    <>
      <Rect x={22} y={14} width={44} height={30} rx={9} fill={W} />
      <Rect x={54} y={32} width={44} height={30} rx={9} fill={ink} />
      <Circle cx={44} cy={29} r={7} fill={deep} />
      <Path
        d="M70 47H82M78 42L83 47L78 52"
        stroke={W}
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  center: ({ ink, deep }) => (
    <>
      <Circle cx={60} cy={38} r={27} fill={W} opacity={0.65} />
      <Circle cx={60} cy={38} r={17} fill={deep} />
      <Circle cx={60} cy={38} r={6} fill={ink} />
      <Path d="M22 14l7 12h-14Z" fill={ink} opacity={0.55} />
      <Rect x={92} y={50} width={11} height={11} rx={3} fill={ink} opacity={0.55} />
    </>
  ),
  radar: ({ ink, deep }) => (
    <>
      <Path d="M22 14V64" stroke={ink} strokeWidth={3} strokeLinecap="round" />
      <Path d="M22 15H50L42 25L50 35H22Z" fill={ink} />
      {[62, 86].map((x, i) => (
        <G key={x}>
          <Path
            d={`M${x} 24V60`}
            stroke={ink}
            strokeWidth={2}
            opacity={0.6}
            strokeLinecap="round"
          />
          <Path d={i ? `M${x} 25h19l-5 7 5 7h-19Z` : `M${x} 25h19v14h-19Z`} fill={i ? W : deep} />
        </G>
      ))}
    </>
  ),
  focus_circle: ({ ink, deep }) => (
    <>
      {[30, 21].map((r, i) => (
        <Circle key={r} cx={60} cy={38} r={r} fill={i ? W : deep} opacity={i ? 0.9 : 0.55} />
      ))}
      <Circle cx={60} cy={38} r={10} fill={ink} />
    </>
  ),
  rhythm: ({ ink, deep }) => (
    <>
      <Path
        d="M32 54A28 28 0 0 1 88 54"
        stroke={W}
        strokeWidth={10}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M32 54A28 28 0 0 1 72 28.800"
        stroke={deep}
        strokeWidth={10}
        fill="none"
        strokeLinecap="round"
      />
      <Path d="M60 54L73 33" stroke={ink} strokeWidth={4} strokeLinecap="round" />
      <Circle cx={60} cy={54} r={6} fill={ink} />
    </>
  ),
  baseline: ({ ink, deep }) => (
    <>
      <Path d="M31 64V14" stroke={ink} strokeWidth={3.5} strokeLinecap="round" />
      <Path d="M32 15H62L55 25L62 35H32Z" fill={ink} />
      <Path d="M31 62H96" stroke={W} strokeWidth={5} strokeLinecap="round" strokeDasharray="8 9" />
      <Circle cx={88} cy={34} r={11} fill={W} />
      <Path d="M88 28V34L92 37" stroke={deep} strokeWidth={3} fill="none" strokeLinecap="round" />
    </>
  ),
  reading: ({ ink, deep }) => (
    <>
      {line(20, 19, 24, W)}
      <Rect x={48} y={13} width={42} height={18} rx={8} fill={ink} />
      {line(54, 19, 14, W)}
      {line(72, 19, 12, W)}
      {line(20, 38, 32, W)}
      {line(57, 38, 40, deep)}
      {line(20, 54, 44, W)}
      {line(69, 54, 18, W)}
    </>
  ),
  reading_test: ({ ink, deep }) => (
    <>
      <Rect x={26} y={10} width={44} height={56} rx={7} fill={W} />
      {line(34, 20, 28, deep)}
      {line(34, 32, 22, deep)}
      {line(34, 44, 28, deep)}
      <Circle cx={80} cy={46} r={15} fill={ink} />
      <Path
        d="M80 37V46L86 49"
        stroke={W}
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  tray: ({ ink, deep }) => (
    <>
      <Rect x={18} y={48} width={84} height={12} rx={6} fill={ink} />
      <Circle cx={36} cy={35} r={11} fill={W} />
      <Rect
        x={50}
        y={25}
        width={21}
        height={21}
        rx={6}
        fill="none"
        stroke={ink}
        strokeWidth={2.5}
        strokeDasharray="4 4"
      />
      <Path d="M86 23L98 46H74Z" fill={deep} />
    </>
  ),
  intruder: ({ ink, deep }) => (
    <>
      {line(22, 16, 56, W)}
      {line(22, 30, 70, W)}
      <Rect x={16} y={39} width={62} height={17} rx={8} fill={ink} />
      {line(24, 44.5, 34, deep)}
      <Circle cx={88} cy={47} r={11} fill="none" stroke={ink} strokeWidth={4} />
      <Path d="M96 55L104 63" stroke={ink} strokeWidth={5} strokeLinecap="round" />
    </>
  ),
  wordspan: ({ ink, deep }) => (
    <>
      <Path
        d="M26 38Q43 14 60 38T94 38"
        stroke={ink}
        strokeWidth={3}
        fill="none"
        strokeDasharray="2 6"
        strokeLinecap="round"
      />
      <Circle cx={26} cy={38} r={12} fill={W} />
      <Circle cx={60} cy={38} r={12} fill={deep} />
      <Circle cx={94} cy={38} r={12} fill={ink} />
    </>
  ),
  loci: ({ ink, deep }) => (
    <>
      <Path d="M60 9L96 28H24Z" fill={ink} strokeLinejoin="round" stroke={ink} strokeWidth={3} />
      {[31, 53, 75].map((x, i) => (
        <Rect key={x} x={x} y={33} width={14} height={26} rx={3} fill={i === 1 ? deep : W} />
      ))}
      <Rect x={22} y={60} width={76} height={6} rx={3} fill={ink} />
    </>
  ),
  comprehension: ({ ink, deep }) => (
    <>
      <Path d="M60 20C50 13 38 12 26 14V58C38 56 50 57 60 64Z" fill={W} />
      <Path d="M60 20C70 13 82 12 94 14V58C82 56 70 57 60 64Z" fill={deep} />
      <Circle cx={44} cy={36} r={6} fill={ink} />
      <Circle cx={77} cy={36} r={6} fill={ink} />
      <Path
        d="M44 36Q60 48 77 36"
        stroke={ink}
        strokeWidth={2.5}
        fill="none"
        strokeDasharray="3 4"
      />
    </>
  ),
  freereading: ({ ink, deep }) => (
    <>
      <Path
        d="M24 18H76Q84 18 84 26V42Q84 50 76 50H46L34 60V50H24Q16 50 16 42V26Q16 18 24 18Z"
        fill={W}
      />
      {[28, 38, 48, 58, 68].map((x, i) => (
        <Rect
          key={x}
          x={x}
          y={34 - [5, 10, 7, 11, 4][i]}
          width={5}
          height={[10, 20, 14, 22, 8][i]}
          rx={2.5}
          fill={i % 2 ? ink : deep}
        />
      ))}
      <Circle cx={96} cy={52} r={11} fill={ink} />
    </>
  ),
  boss: ({ ink, deep }) => (
    <>
      <Path d="M60 44L96 56L60 68L24 56Z" fill={ink} />
      <Path d="M60 27L96 39L60 51L24 39Z" fill={deep} />
      <Path d="M60 10L96 22L60 34L24 22Z" fill={W} />
    </>
  ),
};

export function ExerciseArt({
  id,
  icon,
  index,
  height,
}: {
  id: string;
  icon?: Icon;
  index: number;
  height: number;
}) {
  const [light, deep, ink] = palettes[hues[id] ?? spare[index % 5]];
  const draw = drawings[id];
  return (
    <View
      aria-hidden
      style={{
        height,
        borderRadius: 18,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: light,
      }}
    >
      {draw ? (
        <Svg width={height * 1.42} height={height * 0.9} viewBox="0 0 120 76">
          {draw({ deep, ink })}
        </Svg>
      ) : (
        <View
          style={{
            width: height * 0.66,
            height: height * 0.66,
            borderRadius: height,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: deep,
          }}
        >
          <Glyph
            name={icon ?? storyIcons[index % storyIcons.length]}
            size={height * 0.36}
            color={ink}
          />
        </View>
      )}
    </View>
  );
}

export function LevelBars({ value, total }: { value: number; total: number }) {
  const { accent } = useAppearance();
  return (
    <View style={{ flexDirection: 'row', gap: 3, height: 5 }}>
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            borderRadius: 3,
            backgroundColor: i < value ? accent : '#122F291C',
          }}
        />
      ))}
    </View>
  );
}

export function ExerciseTile({
  id,
  icon,
  index,
  title,
  note,
  level,
  width,
  run,
}: {
  id: string;
  icon?: Icon;
  index: number;
  title: string;
  note?: string;
  // What the reader has reached, in words and as steps.
  level?: { label: string; value: number; total: number };
  width: number;
  run: () => void;
}) {
  const { tint } = useAppearance();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title + (level ? ', ' + level.label : '')}
      onPress={run}
      style={({ pressed }) => [
        u.card,
        {
          width,
          padding: 9,
          gap: 10,
          borderRadius: 26,
          backgroundColor: pressed ? tint : '#FFF',
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
    >
      <ExerciseArt id={id} icon={icon} index={index} height={width < 210 ? 92 : 112} />
      <View style={{ paddingHorizontal: 6, paddingBottom: 6, gap: 4, flex: 1 }}>
        <Text
          style={{
            fontFamily: font.bodyBold,
            fontSize: 16,
            lineHeight: 20,
            letterSpacing: -0.3,
            color: text,
          }}
        >
          {title}
        </Text>
        {!!note && (
          <Text style={{ fontFamily: font.bodyLight, fontSize: 13, lineHeight: 18, color: sub }}>
            {note}
          </Text>
        )}
        {level && (
          <View style={{ marginTop: 'auto', paddingTop: 6, gap: 6 }}>
            <Text style={{ fontFamily: font.body, fontSize: 13, color: text }}>{level.label}</Text>
            <LevelBars value={level.value} total={level.total} />
          </View>
        )}
      </View>
    </Pressable>
  );
}
