import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon } from '../ui/Icon';
import { academyLessons, lessonTime } from '../../constants/lessons';
import type { CourseEntry } from '../../constants/course';
import { openLesson } from './Academy';
import { LessonThumb } from './LessonThumb';
import { font, ink, u } from './ui';
import { useAppearance } from './useAppearance';
import { useCourse } from './useCourse';

// A door into the Academy: the next unseen lesson, or the next one about a skill.
export function NextClass({ skill }: { skill?: CourseEntry['skill'] }) {
  const course = useCourse();
  const { tint } = useAppearance();
  const pool = skill ? academyLessons.filter((l) => l.skill === skill) : academyLessons;
  const item = skill
    ? (pool.find((l) => !course.done(l.slug)) ?? pool[0])
    : (course.next ?? pool[0]);
  if (!item) return null;
  const { lesson, slug } = item;
  const second = course.second(lesson.src);
  const meta = course.done(slug)
    ? 'Clase vista'
    : second
      ? 'Sigue la clase'
      : 'Clase · ' + lessonTime(lesson.seconds);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={meta + ' · ' + lesson.title}
      onPress={() => openLesson(slug)}
      style={({ pressed }) => [
        u.card,
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          padding: 9,
          borderRadius: 24,
          backgroundColor: pressed ? tint : '#FFF',
        },
      ]}
    >
      <View style={{ width: 104 }}>
        <LessonThumb
          lesson={lesson}
          size={74}
          radius={17}
          done={course.done(slug)}
          progress={second / lesson.seconds}
        />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={u.note}>{meta}</Text>
        <Text style={{ fontFamily: font.bodyBold, fontSize: 17, lineHeight: 22, color: ink }}>
          {lesson.title}
        </Text>
      </View>
      <Icon name="chevron-forward" size={18} color={ink} />
    </Pressable>
  );
}
