import React, { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInstall } from '../../lib/install';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { HarborWindow } from './HarborWindow';
import { Wordmark } from './Guide';
import { Button, Link, Meter, Reveal, font, ink, serif, u, useReduced } from './ui';
import { useAppearance } from './useAppearance';

const tour = [
  {
    name: 'Focus',
    title: 'Tu próxima parada',
    text: 'En Inicio, toca el paso iluminado para abrir tu reto. Prueba aquí.',
  },
  {
    name: 'Swift',
    title: 'Lee por bloques',
    text: 'Lee la frase en dos partes. En el lector puedes ajustar el ritmo con los botones − y +.',
  },
  {
    name: 'Memo',
    title: '¿Qué recuerdas?',
    text: '¿Qué hizo la barca cuando se encendió el faro?',
  },
];
const blocks = ['Al encenderse el faro,', 'la barca volvió al puerto.'];
export function Intro({ welcome, done }: { welcome: boolean; done: () => void }) {
  const [step, go] = useState(welcome ? -1 : 0);
  const [reached, reach] = useState(false);
  const [block, choose] = useState(0);
  const [answer, reply] = useState<number>();
  const scroll = useRef<ScrollView>(null);
  const { width, height } = useWindowDimensions();
  const wide = width >= 900,
    small = !wide && height < 720;
  const reduced = useReduced();
  const { paper, accent, tint } = useAppearance();
  const installed = useInstall((s) => s.status === 'installed' || s.status === 'accepted');
  const page = tour[step];
  function move(n: number) {
    if (n === tour.length) {
      done();
      return;
    }
    reply(undefined);
    choose(0);
    reach(false);
    go(n);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <ScrollView
        ref={scroll}
        contentContainerStyle={{
          flexGrow: 1,
          width: '100%',
          maxWidth: 1240,
          alignSelf: 'center',
          paddingHorizontal: wide ? 44 : 19,
          paddingBottom: small ? 16 : 28,
        }}
      >
        <View style={[u.between, { paddingVertical: small ? 6 : 12 }]}>
          <Wordmark />
          {!page ? (
            <Link label="Entrar" icon="log-in-outline" run={() => router.push('/(auth)/login')} />
          ) : (
            <Link label="Saltar tour" run={done} />
          )}
        </View>
        <View
          style={{
            flexDirection: wide ? 'row' : 'column',
            flexGrow: 1,
            alignItems: 'center',
            justifyContent: 'center',
            gap: wide ? 54 : small ? 14 : 22,
          }}
        >
          {!page ? (
            <View
              style={{
                width: wide ? '48%' : '100%',
                maxWidth: wide
                  ? Math.min(548, Math.max(346, height - 144))
                  : Math.min(460, height * 0.48),
                aspectRatio: wide ? 1 : small ? 1.14 : 1,
                borderRadius: wide ? 34 : 24,
                overflow: 'hidden',
                backgroundColor: '#001F0E',
              }}
            >
              <Image
                source={require('../../assets/quests/folio.jpg')}
                resizeMode="cover"
                style={{ width: '100%', height: '100%' }}
                accessible={false}
              />
            </View>
          ) : (
            <HarborWindow
              wide={wide}
              step={step}
              mood={
                step === 0
                  ? reached
                    ? 'success'
                    : 'think'
                  : step === 2
                    ? answer === undefined
                      ? 'think'
                      : answer === 1
                        ? 'success'
                        : 'retry'
                    : step === 1 && !block
                      ? 'idle'
                      : 'read'
              }
            />
          )}
          <View
            style={{
              width: '100%',
              maxWidth: wide ? 476 : 540,
              flexShrink: 1,
              gap: small ? 10 : 16,
            }}
          >
            {!page ? (
              <Reveal reduced={reduced} style={{ gap: small ? 10 : 17 }}>
                <Text
                  accessibilityRole="header"
                  style={[
                    u.h1,
                    {
                      fontFamily: font.bodyBold,
                      fontSize: wide ? 53 : width < 360 ? 33 : 40,
                      lineHeight: wide ? 61 : width < 360 ? 38 : 46,
                      letterSpacing: -1.9,
                    },
                  ]}
                >
                  Lee a tu ritmo.{'\n'}
                  <Text
                    style={{
                      color: accent,
                      fontFamily: serif,
                      fontStyle: 'italic',
                      letterSpacing: -1,
                    }}
                  >
                    Recuerda más.
                  </Text>
                </Text>
                <Text style={[u.body, { fontSize: wide ? 19 : 16, lineHeight: wide ? 29 : 24 }]}>
                  Entrena tu atención y comprensión con lecturas breves. Empieza con tres minutos.
                </Text>
                <Button label="Probar sin cuenta" run={() => move(0)} />
                <View style={[u.between, { flexWrap: 'wrap', gap: 0 }]}>
                  <Link
                    label="Crear una cuenta"
                    icon="person-add-outline"
                    run={() => router.push('/(auth)/register')}
                  />
                  {!installed && (
                    <Link
                      label="Instalar"
                      icon="download-outline"
                      run={() => router.push('/instalar')}
                    />
                  )}
                </View>
              </Reveal>
            ) : (
              <>
                <View style={u.row}>
                  <Text style={u.label}>{page.name}</Text>
                  <Meter value={(step + 1) / tour.length} />
                  <Text style={u.note}>{step + 1} de 3</Text>
                </View>
                <Reveal key={step} reduced={reduced} style={{ gap: 12 }}>
                  <Text
                    accessibilityRole="header"
                    accessibilityLiveRegion="polite"
                    style={[u.h1, !wide && { fontSize: 30, lineHeight: 35 }]}
                  >
                    {page.title}
                  </Text>
                  <Text style={u.body}>{page.text}</Text>
                  {step === 0 ? (
                    <View style={[u.card, { gap: 10, padding: 14 }]}>
                      <View style={[u.row, { justifyContent: 'center', gap: 0 }]}>
                        <Ionicons name="checkmark-circle" size={28} color={accent} />
                        <View style={{ height: 3, width: '20%', backgroundColor: accent }} />
                        <Pressable
                          onPress={() => reach(true)}
                          accessibilityRole="button"
                          accessibilityLabel="Abrir el paso iluminado"
                          style={({ pressed }) => ({
                            width: 60,
                            height: 60,
                            backgroundColor: accent,
                            borderRadius: 30,
                            borderWidth: 5,
                            borderColor: '#DBEE99',
                            alignItems: 'center',
                            justifyContent: 'center',
                            opacity: pressed ? 0.7 : 1,
                          })}
                        >
                          <Ionicons name={reached ? 'checkmark' : 'book'} color="white" size={26} />
                        </Pressable>
                        <View style={{ height: 3, width: '20%', backgroundColor: '#DFE4DA' }} />
                        <Ionicons name="lock-closed" size={21} color="#6D7972" />
                      </View>
                      <Text
                        accessibilityLiveRegion="polite"
                        style={[u.note, { textAlign: 'center' }]}
                      >
                        {reached
                          ? 'Reto abierto. Ahora lee con Swift.'
                          : 'En Mundos puedes cambiar de ruta.'}
                      </Text>
                    </View>
                  ) : step === 1 ? (
                    <View style={[u.card, { gap: 10 }]}>
                      <Text
                        style={{
                          fontFamily: serif,
                          fontSize: 23,
                          lineHeight: 32,
                          color: ink,
                          textAlign: 'center',
                        }}
                      >
                        {blocks.map((text, i) => (
                          <Text
                            key={text}
                            style={{ backgroundColor: block === i ? '#E2F99A' : 'transparent' }}
                          >
                            {i ? ' ' : ''}
                            {text}
                          </Text>
                        ))}
                      </Text>
                      <View style={{ alignSelf: 'center' }}>
                        <Link
                          icon={block ? 'refresh' : 'play'}
                          label={block ? 'Volver al inicio' : 'Siguiente bloque'}
                          run={() => choose(1 - block)}
                        />
                      </View>
                    </View>
                  ) : (
                    <View style={{ gap: 9 }}>
                      {['Salió a pescar', 'Volvió al puerto'].map((choice, i) => (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityState={{ selected: i === answer }}
                          key={choice}
                          onPress={() => reply(i)}
                          style={({ pressed }) => [
                            u.card,
                            u.between,
                            {
                              minHeight: 50,
                              padding: 13,
                              backgroundColor: pressed
                                ? tint
                                : answer === i
                                  ? i
                                    ? '#E0F5DE'
                                    : '#FCE8D7'
                                  : 'white',
                            },
                          ]}
                        >
                          <Text style={[u.body, { flex: 1, fontFamily: font.body }]}>{choice}</Text>
                          <Ionicons
                            name={
                              answer === i
                                ? i
                                  ? 'checkmark-circle'
                                  : 'refresh-circle'
                                : 'ellipse-outline'
                            }
                            size={21}
                            color={accent}
                          />
                        </Pressable>
                      ))}
                      {answer !== undefined && (
                        <Text accessibilityLiveRegion="polite" style={u.note}>
                          {answer
                            ? 'Exacto. En Libros, Memo te ayudará a repasar lo que leíste.'
                            : 'La pista es «volvió». Puedes intentarlo otra vez o volver a leer.'}
                        </Text>
                      )}
                    </View>
                  )}
                </Reveal>
                <Button
                  label={
                    step === 2 ? 'Ir al inicio' : step === 1 ? 'Probar mi memoria' : 'Siguiente'
                  }
                  run={() => move(step + 1)}
                />
                {(step > 0 || welcome) && (
                  <Link label="Atrás" icon="arrow-back" run={() => move(step - 1)} />
                )}
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
