import React from 'react';
import { Redirect } from 'expo-router';
import { Home } from '../../components/quests/Home';
import { useTrail } from '../../store/useTrail';

export default function WelcomeScreen() {
  const owner = useTrail(s => s.owner);
  if (owner && owner !== 'guest') return <Redirect href="/(tabs)/ruta"/>;
  return <Home guest/>;
}
