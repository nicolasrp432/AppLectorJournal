import React, { useEffect } from 'react';
import { Redirect } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { useRoutineInvite } from '../store/useRoutineInvite';

// The link the test group receives. Opening it turns the routine on here.
export default function JoinRoutine() {
  const { ready, invited, join } = useRoutineInvite();
  useEffect(() => {
    if (ready) join();
  }, [ready, join]);
  if (!invited || !ready) return <ActivityIndicator />;
  return <Redirect href="/(tabs)/ruta?vista=hoy" />;
}
