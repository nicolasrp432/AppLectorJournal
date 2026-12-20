import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { accountPlan, plansPilot, type Plan } from '../../lib/learningPlan';
import { readAccount } from '../../lib/lectorlab';
import { useTrail } from '../../store/useTrail';
import { supabase } from '../../lib/supabase';
import { disconnected } from '../../lib/offline';
import { Link, u } from './ui';
import { useAppearance } from './useAppearance';

const Context = createContext<Plan>(plansPilot ? 'pending' : 'legacy');
export const usePlan = () => useContext(Context);

export function LearningPlan({ children }: React.PropsWithChildren) {
  const owner = useTrail((s) => (s.ready ? s.owner : null));
  const remote = plansPilot && owner && owner !== 'guest' && owner !== 'local';
  const [snapshot, setSnapshot] = useState<{ id: string; plan: Plan; end: number }>();
  const plan = !plansPilot
    ? 'legacy'
    : !owner
      ? 'pending'
      : !remote
        ? 'free'
        : snapshot?.id !== owner || Date.now() >= snapshot.end
          ? 'pending'
          : snapshot.plan;
  const path = usePathname();
  const billing = ['/cuenta', '/suscripcion', '/premium'].includes(path);
  useEffect(() => {
    if (!remote || !owner) {
      setSnapshot(undefined);
      return;
    }
    const id = owner;
    let generation = 0;
    let timer: ReturnType<typeof setTimeout>;
    let deadline: ReturnType<typeof setTimeout>;
    function stop() {
      generation++;
      clearTimeout(timer);
      clearTimeout(deadline);
    }
    async function refresh() {
      stop();
      const request = generation;
      const valid = () => request === generation && useTrail.getState().owner === owner;
      const offline = () => {
        if (!valid()) return;
        stop();
        setSnapshot({ id, plan: 'offline', end: Infinity });
        timer = setTimeout(refresh, 60_000);
      };
      if(disconnected()) return offline();
      deadline = setTimeout(offline, 8000);
      try {
        const { data, error } = await supabase.rpc('lectorlab_account').single();
        if (!valid()) return;
        clearTimeout(deadline);
        const account = !error && readAccount(data, id);
        const now = Date.now();
        const value = accountPlan(account, id, now);
        if (!account || value === 'offline') return offline();

        const remaining = account.expires_at ? Date.parse(account.expires_at) - now : Infinity;
        setSnapshot({ id, plan: value, end: now + remaining });
        timer = setTimeout(
          () => {
            if (remaining <= 300000) setSnapshot(undefined);
            void refresh();
          },
          Math.min(300000, remaining),
        );
      } catch {
        offline();
      }
    }
    void refresh();
    if(typeof window!=='undefined') window.addEventListener?.('online',refresh);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
      else stop();
    });
    return () => {
      stop();
      if(typeof window!=='undefined')window.removeEventListener?.('online',refresh);
      listener.remove();
    };
  }, [owner, billing, remote]);
  return <Context.Provider value={plan}>{children}</Context.Provider>;
}

export function PlanLink({ label }: { label: string }) {
  const plan = usePlan();
  const { accent, tint } = useAppearance();
  if (plan === 'pending') return <Text style={u.note}>Comprobando tu plan…</Text>;
  if (plan === 'offline')
    return (
      <View style={{ gap: 4 }}>
        <Text style={u.note}>No pudimos comprobar tu plan. Puedes seguir practicando gratis.</Text>
        <Link label="Comprobar mi cuenta" icon="refresh" run={() => router.push('/cuenta')} />
      </View>
    );
  return (
    <View
      style={{ backgroundColor: tint, borderRadius: 16, paddingHorizontal: 12, paddingTop: 12 }}
    >
      <Text style={[u.label, { color: accent }]}>Premium</Text>
      <Link label={label} icon="add-circle-outline" run={() => router.push('/premium')} />
    </View>
  );
}
