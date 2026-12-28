import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button, font, ink, Link, u } from '../ui';

// When the stories are over, the routine goes on with a real book.
export function OwnBook({
  minutes,
  close,
  done,
}: {
  minutes: number;
  close: () => void;
  done: (seconds: number) => void;
}) {
  const [reading, start] = useState(false);
  // Wall clock on purpose: the phone is meant to sleep while the book is open.
  const since = useRef(0);
  const elapsed = () =>
    Math.min(10800, Math.max(1, Math.round((Date.now() - since.current) / 1000)));
  const [spent, tick] = useState(0);
  useEffect(() => {
    if (!reading) return;
    const timer = setInterval(() => tick(elapsed()), 1000);
    return () => clearInterval(timer);
  }, [reading]);
  const left = Math.max(0, Math.ceil(minutes - spent / 60));
  return (
    <>
      <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 16 }}>
        <Text accessibilityRole="header" style={u.h2}>
          Hoy lees tu libro
        </Text>
        <Text style={u.body}>
          Coge uno que tengas a mano y deja el móvil al lado. Son {minutes} minutos.
        </Text>
        {reading ? (
          <View accessible style={{ paddingVertical: 20 }}>
            <Text style={{ fontFamily: font.bodyBold, fontSize: 68, lineHeight: 76, color: ink }}>
              {left}
            </Text>
            <Text style={u.body}>
              {left
                ? left === 1
                  ? 'minuto o menos'
                  : 'minutos por delante'
                : 'Ya has llegado. Sigue si te apetece.'}
            </Text>
          </View>
        ) : (
          <Link
            icon="book-outline"
            label="No tengo ninguno, ver libros"
            run={() => {
              close();
              router.navigate('/(tabs)/libros');
            }}
          />
        )}
      </ScrollView>
      {reading ? (
        <Button label="He terminado" disabled={spent < 60} run={() => done(elapsed())} />
      ) : (
        <Button
          label="Empezar a leer"
          run={() => {
            since.current = Date.now();
            start(true);
          }}
        />
      )}
    </>
  );
}

export function TellIt({ done }: { done: (hits: number) => void }) {
  return (
    <>
      <ScrollView contentContainerStyle={{ gap: 16 }}>
        <Text accessibilityRole="header" style={u.h2}>
          Cuéntalo con el libro cerrado
        </Text>
        <Text style={u.body}>
          Di en voz alta, en dos o tres frases, qué ha pasado en lo que has leído. Explicarlo es la
          forma de saber si lo has entendido.
        </Text>
      </ScrollView>
      <Button label="He podido contarlo" run={() => done(1)} />
      <Button label="Me he perdido" secondary run={() => done(0)} />
    </>
  );
}
