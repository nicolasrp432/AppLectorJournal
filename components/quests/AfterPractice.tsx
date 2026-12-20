import React, { useEffect, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { supabase } from '../../lib/supabase';
import { useTrail } from '../../store/useTrail';
import type { Benefit } from '../../lib/lectorlab';
import { Guide } from './Guide';
import { ink, Link, Reveal, u, useReduced } from './ui';

// This component mounts only once the results are visible. An unverified
// plan, a slow response or lost focus must never interrupt the session.
export function AfterPractice({ owner }: { owner: string }) {
  const [offer, show] = useState<Benefit | 'premium' | null>(null);
  const reduced = useReduced();
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused || owner === 'guest' || owner === 'local') return;
    let live = true;
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        live = false;
        show(null);
      }
    });
    const timer = setTimeout(async () => {
      if (!live || owner !== useTrail.getState().owner) return;
      try {
        const { data, error } = await supabase.rpc('lectorlab_promotion', {
          p_expected_owner: owner,
        });
        if (
          live &&
          !error &&
          owner === useTrail.getState().owner &&
          (data === 'trial' || data === 'book' || data === 'premium')
        )
          show(data);
      } catch {
        /* No connection, no promotion. */
      }
    }, 350);
    const stop = setTimeout(() => {
      live = false;
    }, 4000);
    return () => {
      live = false;
      clearTimeout(timer);
      clearTimeout(stop);
      sub.remove();
      show(null);
    };
  }, [focused, owner]);
  if (!offer || !focused) return null;
  const book = offer === 'book';
  const premium = offer === 'premium';
  return (
    <Reveal
      reduced={reduced}
      style={{
        gap: 6,
        paddingHorizontal: 18,
        paddingBottom: 10,
        paddingTop: 6,
        backgroundColor: '#F7EAD4',
        borderRadius: 20,
      }}
    >
      <View style={u.between}>
        <Text style={[u.label, { color: '#783813', flex: 1 }]}>
          LectorLab · {book ? 'Tu beneficio' : 'Promoción'}
        </Text>
        <Pressable
          onPress={() => show(null)}
          accessibilityLabel="Cerrar promoción"
          accessibilityRole="button"
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="close" size={23} color={ink} />
        </Pressable>
      </View>
      <View style={u.row}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[u.h2, { fontSize: 21, lineHeight: 26 }]}>
            {book
              ? 'Tienes 30 días de Premium'
              : premium
                ? '¿Seguimos con la historia?'
                : '¿Qué pista se te escapó?'}
          </Text>
          <Text style={u.body}>
            {book
              ? 'Tu libro incluye un mes en LectorApp. Actívalo cuando quieras, sin renovación.'
              : premium
                ? 'Explora las seis series completas con Premium y prepara tu próxima sesión a tu ritmo.'
                : 'Resuelve cuatro misterios con Memo. Prueba Premium 7 días sin tarjeta.'}
          </Text>
        </View>
        <Guide name="memo" size={60} mood="think" still={reduced} />
      </View>
      <Link
        label={book ? 'Ver mi beneficio' : premium ? 'Ver planes' : 'Conocer la prueba'}
        icon="arrow-forward"
        run={() => {
          show(null);
          router.push(premium ? '/premium' : '/cuenta');
        }}
      />
    </Reveal>
  );
}
