import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { LessonRoom } from '../../components/quests/LessonRoom';

export default function Lesson() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LessonRoom key={id} slug={id} />;
}
