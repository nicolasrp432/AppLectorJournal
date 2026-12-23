import React from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Icon } from '../ui/Icon';
import { type Lesson, lessonTime } from '../../constants/lessons';
import { moduleTones } from '../../constants/course';
import { plate } from './LessonThumb';
import { font, ink, u } from './ui';

type Props = {
  lesson: Lesson;
  label: string;
  // Seconds already watched.
  second: number;
  small?: boolean;
  run: () => void;
};

function Play({ size, color }: { size: number; color: string }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        paddingLeft: size * 0.06,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: color,
        boxShadow: '0 3px 14px #04100C66',
      }}
    >
      <Icon name="play" size={size * 0.52} color="#10241E" />
    </View>
  );
}

// The player before it plays: its illustration, a play button and the time. The film itself
// opens in VideoLesson, so nothing is downloaded and nothing sounds until it is chosen.
export function FilmCard({ lesson, label, second, small, run }: Props) {
  const { height } = useWindowDimensions();
  const tone = moduleTones[lesson.module ?? 'bases'];
  const seen = second >= lesson.seconds;
  const time = lessonTime(lesson.seconds);
  const state = seen ? 'Volver a ver' : second ? 'Seguir desde ' + lessonTime(second) : 'Vídeo';
  const frame = (
    <Image
      source={plate(lesson, !small)}
      accessible={false}
      resizeMode="cover"
      style={StyleSheet.absoluteFill}
    />
  );
  const rail = (
    <View style={{ flexGrow: 1, height: 5, borderRadius: 5, backgroundColor: '#FFFFFF3D' }}>
      <View
        style={{
          height: 5,
          borderRadius: 5,
          backgroundColor: tone.accent,
          width: `${Math.min(100, (second / lesson.seconds) * 100)}%`,
        }}
      />
    </View>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} · ${state} · ${lesson.title} · ${time}`}
      onPress={run}
      style={({ pressed }) => [
        { width: '100%', alignSelf: 'center', overflow: 'hidden', opacity: pressed ? 0.85 : 1 },
        small
          ? [u.card, { padding: 8, borderRadius: 20, flexDirection: 'row', gap: 12 }]
          : { maxWidth: 640, borderRadius: 20, backgroundColor: '#0A1613' },
      ]}
    >
      {small ? (
        <>
          <View style={[s.frame, s.thumb, { backgroundColor: tone.deep }]}>
            {frame}
            <Play size={36} color={tone.accent} />
            {second > 0 && <View style={s.mark}>{rail}</View>}
          </View>
          <View style={{ flex: 1, justifyContent: 'center', gap: 2 }}>
            <Text style={{ fontFamily: font.bodyBold, fontSize: 16, lineHeight: 21, color: ink }}>
              {label}
            </Text>
            <Text style={u.note}>
              {state} · {time}
            </Text>
          </View>
        </>
      ) : (
        <>
          {/* On a short screen the frame gives way, so the exercise stays in sight. */}
          <View
            style={[
              s.frame,
              { aspectRatio: 16 / 9, maxHeight: Math.max(150, height * 0.26) },
              { backgroundColor: tone.deep },
            ]}
          >
            {frame}
            <Play size={60} color={tone.accent} />
          </View>
          <View style={s.bar}>
            <View style={{ flexDirection: 'row' }}>{rail}</View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
              <Icon name={seen ? 'refresh' : 'play'} size={17} color="white" />
              <Text style={s.label}>{label}</Text>
              <Text style={s.time}>
                {second && !seen ? lessonTime(second) + ' / ' : ''}
                {time}
              </Text>
            </View>
          </View>
        </>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  frame: { width: '100%', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  thumb: { width: 132, height: 74, borderRadius: 14 },
  mark: { position: 'absolute', left: 8, right: 8, bottom: 6, flexDirection: 'row' },
  bar: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 9, gap: 7 },
  label: { flex: 1, color: 'white', fontFamily: font.bodyBold, fontSize: 15, lineHeight: 20 },
  time: {
    color: '#E3ECE6',
    fontFamily: font.body,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
});
