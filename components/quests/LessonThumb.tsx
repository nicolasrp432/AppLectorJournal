import React from 'react';
import { Image, Platform, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon } from '../ui/Icon';
import type { MascotKey } from '../ui/MascotChar';
import type { Lesson } from '../../constants/lessons';
import { moduleTones } from '../../constants/course';
import { Guide } from './Guide';

// The plates in public/ travel only with the web build. Elsewhere the guide takes their place.
export const plate = (lesson: Lesson, large = false) =>
  Platform.OS === 'web'
    ? { uri: lesson.src.replace(/\.mp4$/, large ? '-grande.webp' : '.webp') }
    : undefined;

// The still frame of a lesson: its illustration, or its module's light and the guide.
export function LessonThumb({
  lesson,
  size,
  done,
  progress = 0,
  radius = 20,
}: {
  lesson: Lesson;
  size: number;
  done?: boolean;
  progress?: number;
  radius?: number;
}) {
  const tone = moduleTones[lesson.module ?? 'bases'];
  const art = plate(lesson);
  return (
    <View
      style={{
        height: size,
        borderRadius: radius,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'flex-end',
        backgroundColor: tone.deep,
      }}
    >
      <LinearGradient
        colors={[tone.glow, tone.deep]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
      />
      {art ? (
        <Image
          source={art}
          accessible={false}
          resizeMode="cover"
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
        />
      ) : (
        <View style={{ marginBottom: -size * 0.12 }}>
          <Guide name={lesson.guide.toLowerCase() as MascotKey} size={size * 0.92} still />
        </View>
      )}
      {done && (
        <View
          style={{
            position: 'absolute',
            top: 7,
            right: 7,
            width: 24,
            height: 24,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: tone.accent,
          }}
        >
          <Icon name="checkmark" size={16} color="#10241E" />
        </View>
      )}
      {!done && progress > 0 && (
        <View
          style={{
            position: 'absolute',
            left: 8,
            right: 8,
            bottom: 7,
            height: 4,
            borderRadius: 4,
            backgroundColor: '#FFFFFF47',
          }}
        >
          <View
            style={{
              height: 4,
              borderRadius: 4,
              backgroundColor: tone.accent,
              width: `${Math.min(100, progress * 100)}%`,
            }}
          />
        </View>
      )}
    </View>
  );
}
