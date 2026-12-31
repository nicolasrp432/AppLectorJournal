import '../lib/install';
import { clearPeter } from '../lib/peterPush';
import { disconnected, localReader } from '../lib/offline';
import { afterLogin, accountLogin } from '../lib/lectorlab';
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
import {useLearningSync} from '../store/useLearningSync';
import { useFlashcardStore } from '../store/useFlashcardStore';
import { useReaderXP } from '../store/useReaderXP';
import { startReaderSync } from '../store/useReaderSettings';
import {useTrainingSync} from '../store/useTrainingSync';
import { LearningPlan } from '../components/quests/LearningPlan';
import { useTrail } from '../store/useTrail';
import { bindAccount, refreshAccount, useAccountSync } from '../store/useAccountSync';
import { useProgressStore } from '../store/useProgressStore';
import { usePrefsStore } from '../store/usePrefsStore';
import { useNodeStore } from '../store/useNodeStore';
import { useAchievementsStore } from '../store/useAchievementsStore';
import { useSessionStore } from '../store/useSessionStore';
import { useSubscriptionStore } from '../store/useSubscriptionStore';
import { useLeagueStore } from '../store/useLeagueStore';
import { scheduleDailyReminder } from '../lib/notifications';
import { swr, TTL } from '../lib/cache';
import { runInBackground } from '../lib/taskQueue';
import { unsubscribeAll } from '../lib/realtime';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useTrainingSync();
  useLearningSync();
  useAccountSync();
  useReaderXP();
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

  const fetchAll          = useProgressStore(s => s.fetchAll);
  const fetchCompleted    = useNodeStore(s => s.fetchCompleted);
  const fetchUnlocked     = useAchievementsStore(s => s.fetchUnlocked);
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
      if (useTrail.getState().owner !== userId || disconnected()) return;
      // Perfil, preferencias, biblioteca y tienda no comparten el TTL del
      // historial clásico. Se revalidan también en una sesión restaurada.
      await refreshAccount(userId);
      if (useTrail.getState().owner !== userId) return;
      await Promise.all([
        swr(`progress:${userId}`,   TTL.USER_DATA, () => fetchAll(userId),        { force }),
        swr(`nodes:${userId}`,      TTL.SLOW,      () => fetchCompleted(userId),  { force }),
        swr(`achievements:${userId}`, TTL.SLOW,    () => fetchUnlocked(userId),   { force }),
        swr(`sessions:${userId}`,   TTL.USER_DATA, () => fetchRecent(userId),     { force }),
      ]);

      if (useTrail.getState().owner !== userId) return;
      // Vincular las compras después de cargar el perfil, nunca con el perfil
      // que estaba en caché al cambiar de cuenta.
      useSubscriptionStore.getState().initialize().catch(() => {});
      // Schedule daily reminder using user's saved notification time
      const prefs = usePrefsStore.getState().prefs;
      if (prefs.notifications_enabled) {
        scheduleDailyReminder(prefs.notifications_time).catch(() => {});
      }
    });
  }, [fetchAll, fetchCompleted, fetchUnlocked, fetchRecent]);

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
      bindAccount(id);
      const cards=useFlashcardStore;
      if(id!=='guest' && id!=='local'){
        if(cards.persist.hasHydrated())cards.getState().bindReader(id);
        else {
          const release=cards.persist.onFinishHydration(()=>{
            release();
            if(useTrail.getState().owner===id)cards.getState().bindReader(id);
          });
        }
      }
      const opening = useTrail.getState().open(id);
      startReaderSync(id);
      return opening;
    };
    const restore = () => localReader() ?? 'guest';
    if(disconnected()) void open(restore());
    supabase.auth.getSession().then(({ data, error }) => {
      if (!live || receivedAuthEvent) return;
      void open(data.session?.user.id ?? (error || disconnected() ? restore() : 'guest'));
      if (data.session) syncUser(data.session.user.id);
    }).catch(() => { if (live && !receivedAuthEvent) void open(restore()); });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!live) return;
      receivedAuthEvent = true;
      const previous = useTrail.getState().owner;
      if(!session && event==='INITIAL_SESSION' && localReader()){
        void open(restore());
        return;
      }
      void open(session?.user.id ?? 'guest');
      if (event === 'PASSWORD_RECOVERY') {
        router.replace('/(auth)/reset-password');
      } else if (session) {
        // SIGNED_IN tras un login explícito fuerza el refresh; TOKEN_REFRESHED no.
        syncUser(session.user.id, { force: event === 'SIGNED_IN' });
        // Web session recovery can emit SIGNED_IN before INITIAL_SESSION.
        // Preserve the activity the reader opened directly in the browser.
        const entry = Platform.OS !== 'web' || typeof window === 'undefined' ||
          /^\/(?:welcome|login|register|signup|google-auth)?\/?$/.test(window.location.pathname);
        if (event === 'SIGNED_IN' && previous !== session.user.id && entry) router.replace(afterLogin());
      } else {
        // Al cerrar sesión hay que desvincular RevenueCat: si no, las compras
        // del usuario anterior quedan asociadas a quien entre después.
        void useSubscriptionStore.getState().reset();
        // Y cerrar TODOS los canales de Realtime: uno abierto seguiría
        // recibiendo eventos de los datos del usuario que acaba de salir.
        useLeagueStore.getState().reset();
        unsubscribeAll();
        if (event === 'SIGNED_OUT') { void clearPeter(); accountLogin(false); router.replace('/(auth)/welcome'); }
      }
    });

    const reconnect = async () => {
      try {
        const {data:{session}}=await supabase.auth.getSession();
        if(live && session && session.user.id===useTrail.getState().owner)
          syncUser(session.user.id,{force:true});
      } catch {
        // Account and learning channels keep their local queue until auth recovers.
      }
    };
    if(Platform.OS==='web')window.addEventListener('online',reconnect);
    return () => {
      live = false;
      subscription.unsubscribe();
      if(Platform.OS==='web')window.removeEventListener('online',reconnect);
    };
  }, [fontsLoaded, syncUser]);

  // On web, @expo-google-fonts uses CSS @font-face which may never resolve
  // the JS promise — render immediately and let fonts swap in asynchronously.
  if (!fontsLoaded && Platform.OS !== 'web') return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <LearningPlan>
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
      </LearningPlan>
      <Opening/>
    </GestureHandlerRootView>
  );
}
