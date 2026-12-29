import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, AppState, Pressable, Text, View } from 'react-native';
import { Icon as Ionicons } from '../ui/Icon';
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
  return <Campaign key={offer} offer={offer} reduced={reduced} dismiss={() => show(null)} />;
}

const duration = 4;
function Campaign({
  offer,
  reduced,
  dismiss,
}: {
  offer: Benefit | 'premium';
  reduced: boolean;
  dismiss: () => void;
}) {
  const timed = offer === 'trial' && !reduced;
  const [left, setLeft] = useState(timed ? duration : 0);
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!timed) {
      setLeft(0);
      return;
    }
    const start = Date.now();
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: duration * 1000,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    animation.start();
    const tick = setInterval(() => {
      const seconds = Math.max(0, duration - Math.floor((Date.now() - start) / 1000));
      setLeft(seconds);
      if (!seconds) clearInterval(tick);
    }, 250);
    return () => {
      clearInterval(tick);
      animation.stop();
    };
  }, [timed, progress]);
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
          onPress={dismiss}
          disabled={left > 0}
          accessibilityState={{ disabled: left > 0 }}
          accessibilityLabel={
            left
              ? 'Cerrar en ' + left + (left === 1 ? ' segundo' : ' segundos')
              : 'Cerrar promoción'
          }
          accessibilityRole="button"
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          {left ? (
            <Text style={[u.body, { color: ink }]}>{left} s</Text>
          ) : (
            <Ionicons name="close" size={23} color={ink} />
          )}
        </Pressable>
      </View>
      {timed && (
        <View
          style={{ gap: 6, marginBottom: 8 }}
          accessible
          accessibilityLabel="Lee, recuerda y resuelve"
        >
          <View style={u.between}>
            {['Lee', 'Recuerda', 'Resuelve'].map((word, i) => {
              const start = i * 0.32;
              const inputRange = [start, start + 0.22];
              return (
                <Animated.View
                  key={word}
                  style={{
                    opacity: progress.interpolate({
                      inputRange,
                      outputRange: [0, 1],
                      extrapolate: 'clamp',
                    }),
                    transform: [
                      {
                        translateY: progress.interpolate({
                          inputRange,
                          outputRange: [6, 0],
                          extrapolate: 'clamp',
                        }),
                      },
                    ],
                  }}
                >
                  <Text style={[u.note, { color: '#783813' }]}>{word}</Text>
                </Animated.View>
              );
            })}
          </View>
          <View
            style={{ height: 4, borderRadius: 3, overflow: 'hidden', backgroundColor: '#DFCAA9' }}
          >
            <Animated.View
              style={{
                height: 4,
                backgroundColor: '#914018',
                width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
              }}
            />
          </View>
        </View>
      )}
      <View style={u.row}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[u.h2, { fontSize: 21, lineHeight: 26 }]}>
            {book
              ? 'Tienes Premium pendiente'
              : premium
                ? '¿Seguimos con la historia?'
                : '¿Qué pista se te escapó?'}
          </Text>
          <Text style={u.body}>
            {book
              ? 'Tu compra en LectorLab incluye LectorApp Premium. Actívalo cuando quieras, sin renovación.'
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
          dismiss();
          router.push(premium ? '/premium' : '/cuenta');
        }}
      />
    </Reveal>
  );
}
