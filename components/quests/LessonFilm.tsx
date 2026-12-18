import React from 'react';
import { Linking, Text } from 'react-native';
import type { Lesson } from '../../constants/lessons';
import { Link, u } from './ui';

// Native builds can open a published film in the system player. The sample
// shipped in public/ is served only by the web build.
export function LessonFilm({ lesson, onFail }: { lesson: Lesson; onFail: () => void }) {
  if (!lesson.src.startsWith('https://')) return <Text style={u.body}>{lesson.transcript}</Text>;
  return (
    <Link
      icon="play-circle-outline"
      label="Ver clase en vídeo"
      run={() => void Linking.openURL(lesson.src).catch(onFail)}
    />
  );
}
