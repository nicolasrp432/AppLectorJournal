import { OfflineStatus } from '../../components/quests/OfflineStatus';
import React from 'react';
import { Tabs } from 'expo-router';
import { useReduced } from '../../components/quests/ui';
import { Easing, useWindowDimensions } from 'react-native';
import { useAppearance } from '../../components/quests/useAppearance';
import { GlassNavbar } from '../../components/ui/GlassNavbar';
import { TABS, TAB_LABELS } from '../../components/ui/GlassNavbarShared';

export default function TabLayout() {
  const { width } = useWindowDimensions();
  const { accent, paper } = useAppearance();
  const reduced = useReduced();
  return (
    <>
    <OfflineStatus compact/>
    <Tabs
      initialRouteName="ruta"
      backBehavior="history"
      tabBar={(props) => <GlassNavbar {...props} accentColor={accent} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: paper },
        animation: reduced ? 'none' : 'fade',
        ...(reduced
          ? {}
          : {
              transitionSpec: {
                animation: 'timing' as const,
                config: { duration: 190, easing: Easing.bezier(0.2, 0.76, 0.25, 1) },
              },
            }),
        tabBarPosition: width >= 980 ? 'top' : 'bottom',
      }}
    >
      {TABS.map((name) => (
        <Tabs.Screen key={name} name={name} options={{ title: TAB_LABELS[name] }} />
      ))}
      <Tabs.Screen name="progreso" options={{ href: null, title: 'Progreso' }} />
      <Tabs.Screen name="tienda" options={{ href: null }} />
      <Tabs.Screen name="clasica" options={{ href: null }} />
      <Tabs.Screen name="historial" options={{ href: null }} />
    </Tabs>
    </>
  );
}
