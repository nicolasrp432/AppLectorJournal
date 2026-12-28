import React, { useState } from 'react';
import { Redirect } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { Intro } from '../../components/quests/Intro';
import { useTrail } from '../../store/useTrail';

export default function WelcomeScreen() {
  const { owner, ready, trail, send } = useTrail();
  const [begin, start] = useState(false);
  if (!ready) return <ActivityIndicator />;
  // One tap from the cover to the first page of the story.
  if (begin) return <Redirect href="/(tabs)/ruta?empezar=1" />;
  if (owner !== 'guest' || trail.introduced || trail.draft || Object.keys(trail.records).length)
    return <Redirect href="/(tabs)/ruta" />;
  return (
    <Intro
      welcome
      done={() => {
        start(true);
        send({ type: 'introDone' });
      }}
    />
  );
}
