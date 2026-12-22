import React from 'react';
import { Linking, Text } from 'react-native';
import { Link, u } from './ui';
import type { FilmProps } from './filmProps';

// Native builds can open a published film in the system player. The films shipped in
// public/ are served only by the web build, so here the lesson is read instead.
export function LessonFilm({ lesson, onFail, room }: FilmProps) {
  if (!lesson.src.startsWith('https://'))
    return room ? null : <Text style={u.body}>{lesson.transcript}</Text>;
  return (
    <Link
      icon="play-circle-outline"
      label="Ver clase en vídeo"
      run={() => void Linking.openURL(lesson.src).catch(onFail)}
    />
  );
}
