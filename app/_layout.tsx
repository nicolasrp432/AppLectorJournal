import React, { useEffect, useRef } from 'react';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Opening } from '../components/quests/Opening';
import { useReduced, paper } from '../components/quests/ui';
import { Platform } from 'react-native';
import { Stack, router } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
} from '@expo-google-fonts/nunito';
import {
  Lexend_400Regular,
  Lexend_500Medium,
  Lexend_700Bold,
} from '@expo-google-fonts/lexend';
import { supabase } from '../lib/supabase';
import {useTrainingSync} from '../store/useTrainingSync';
import { useTrail } from '../store/useTrail';
import { useProfileStore } from '../store/useProfileStore';
import { useProgressStore } from '../store/useProgressStore';
import { usePrefsStore } from '../store/usePrefsStore';
import { useNodeStore } from '../store/useNodeStore';
import { useAchievementsStore } from '../store/useAchievementsStore';
import { useLibraryStore } from '../store/useLibraryStore';
import { useRewardsStore } from '../store/useRewardsStore';
import { useSessionStore } from '../store/useSessionStore';
import { useSubscriptionStore } from '../store/useSubscriptionStore';
import { useLeagueStore } from '../store/useLeagueStore';
import { scheduleDailyReminder } from '../lib/notifications';
import { swr, TTL } from '../lib/cache';
import { runInBackground, flushMutations } from '../lib/taskQueue';
import { unsubscribeAll } from '../lib/realtime';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useTrainingSync();
  const reduced=useReduced();
  const [fontsLoaded] = useFonts({
    ...Ionicons.font,
    ...MaterialCommunityIcons.font,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
    Lexend_400Regular,
    Lexend_500Medium,
    Lexend_700Bold,
  });

  const fetchProfile      = useProfileStore(s => s.fetchProfile);
  const fetchAll          = useProgressStore(s => s.fetchAll);
  const fetchPrefs        = usePrefsStore(s => s.fetchPrefs);
  const fetchCompleted    = useNodeStore(s => s.fetchCompleted);
  const fetchUnlocked     = useAchievementsStore(s => s.fetchUnlocked);
  const fetchLibrary      = useLibraryStore(s => s.fetchAll);
  const fetchOwned        = useRewardsStore(s => s.fetchOwned);
  const fetchRecent       = useSessionStore(s => s.fetchRecent);

  // Último usuario sincronizado: un cambio de cuenta fuerza re-sync completo.
  const lastSyncedUserId = useRef<string | null>(null);

  const syncUser = React.useCallback((userId: string, opts: { force?: boolean } = {}) => {
    // Si cambió el usuario respecto a la última sync, forzamos todo.
    const force = opts.force || lastSyncedUserId.current !== userId;
    lastSyncedUserId.current = userId;

    // Diferimos el trabajo de red para no competir con el primer render ni con la
    // animación de navegación. La UI ya está hidratada desde AsyncStorage.
    runInBackground(async () => {
      if (useTrail.getState().owner !== userId) return;
      // Reintenta cualquier escritura que quedara pendiente (modo offline-first).
      flushMutations();

      // Vincula las compras a este usuario y relee el entitlement desde el
      // servidor. Sin `identify()` RevenueCat usa un id anónimo por instalación,
      // así que la suscripción no sobrevivía a un reinstall ni llegaba a un
      // segundo dispositivo.
      useSubscriptionStore.getState().initialize().catch(() => {});

      // Cada dataset se revalida sólo si su TTL expiró. Las claves van namespaced
      // por usuario para que un cambio de cuenta nunca sirva datos de otra.
      await Promise.all([
        swr(`profile:${userId}`,    TTL.USER_DATA, () => fetchProfile(),         { force }),
        swr(`progress:${userId}`,   TTL.USER_DATA, () => fetchAll(userId),        { force }),
        swr(`prefs:${userId}`,      TTL.USER_DATA, () => fetchPrefs(userId),      { force }),
        swr(`nodes:${userId}`,      TTL.SLOW,      () => fetchCompleted(userId),  { force }),
        swr(`achievements:${userId}`, TTL.SLOW,    () => fetchUnlocked(userId),   { force }),
        swr(`library:${userId}`,    TTL.USER_DATA, () => fetchLibrary(userId),    { force }),
        swr(`rewards:${userId}`,    TTL.SLOW,      () => fetchOwned(userId),      { force }),
        swr(`sessions:${userId}`,   TTL.USER_DATA, () => fetchRecent(userId),     { force }),
      ]);

      if (useTrail.getState().owner !== userId) return;
      // Schedule daily reminder using user's saved notification time
      const prefs = usePrefsStore.getState().prefs;
      if (prefs.notifications_enabled) {
        scheduleDailyReminder(prefs.notifications_time).catch(() => {});
      }
    });
  }, [fetchProfile, fetchAll, fetchPrefs, fetchCompleted, fetchUnlocked, fetchLibrary, fetchOwned, fetchRecent]);

  useEffect(() => {
    if (!fontsLoaded && Platform.OS !== 'web') return;
    SplashScreen.hideAsync().catch(() => {});

    // On mount: restore existing session, then listen for auth changes.
    // El primer login (o cambio de usuario) fuerza una sincronización completa;
    // las restauraciones de sesión y los refresh de token reutilizan la caché si
    // sigue fresca (stale-while-revalidate), evitando re-leer Supabase cada vez.
    let live = true;
    let receivedAuthEvent = false;
    const open = (id: string) => {
      useRewardsStore.getState().setOwner(id === 'guest' ? null : id);
      return useTrail.getState().open(id);
    };
    supabase.auth.getSession().then(({ data }) => {
      if (!live || receivedAuthEvent) return;
      void open(data.session?.user.id ?? 'guest');
      if (data.session) syncUser(data.session.user.id);
    }).catch(() => { if (live && !receivedAuthEvent) void open('guest'); });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!live) return;
      receivedAuthEvent = true;
      const previous = useTrail.getState().owner;
      void open(session?.user.id ?? 'guest');
      if (event === 'PASSWORD_RECOVERY') {
        router.replace('/(auth)/reset-password');
      } else if (session) {
        // SIGNED_IN tras un login explícito fuerza el refresh; TOKEN_REFRESHED no.
        syncUser(session.user.id, { force: event === 'SIGNED_IN' });
        if (event === 'SIGNED_IN' && previous !== session.user.id) router.replace('/(tabs)/ruta');
      } else {
        // Al cerrar sesión hay que desvincular RevenueCat: si no, las compras
        // del usuario anterior quedan asociadas a quien entre después.
        void useSubscriptionStore.getState().reset();
        // Y cerrar TODOS los canales de Realtime: uno abierto seguiría
        // recibiendo eventos de los datos del usuario que acaba de salir.
        useLeagueStore.getState().reset();
        unsubscribeAll();
        if (event === 'SIGNED_OUT') router.replace('/(auth)/welcome');
      }
    });

    return () => { live = false; subscription.unsubscribe(); };
  }, [fontsLoaded, syncUser]);

  // On web, @expo-google-fonts uses CSS @font-face which may never resolve
  // the JS promise — render immediately and let fonts swap in asynchronously.
  if (!fontsLoaded && Platform.OS !== 'web') return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle:{backgroundColor:paper}, animation:reduced?'none':'fade' }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="exercise"
          options={{ presentation: 'fullScreenModal', animation: reduced?'none':'slide_from_bottom' }}
        />
        <Stack.Screen
          name="reader"
          options={{ presentation: 'fullScreenModal', animation: reduced?'none':'slide_from_bottom' }}
        />
      </Stack>
      <Opening/>
    </GestureHandlerRootView>
  );
}
