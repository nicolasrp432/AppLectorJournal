import React from 'react';
import { Redirect } from 'expo-router';

// The address used by calendar reminders and by the first readers of the routine.
export default function TodayLink() {
  return <Redirect href="/(tabs)/ruta?vista=hoy" />;
}
