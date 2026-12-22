import { landscape } from '../../lib/landscape';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon as Ionicons } from '../ui/Icon';
import { LinearGradient } from 'expo-linear-gradient';
import { coastXP } from '../../lib/coast';
import type { ExtraWorld } from '../../lib/worlds';
import { worldThemes } from './worldKit';
import { useAppearance } from './useAppearance';
import { Button, Link, font, ink, u, useReduced } from './ui';

type Props = {
  world: 1 | ExtraWorld;
  onWorlds: () => void;
  step: number;
  title: string;
  nextTitle: string;
  onClose: () => void;
  onNext: () => void;
  waiting: boolean;
  replay?: boolean;
};

const gold = '#DA910D';
const rays = [
  [-0.28, 0.02, 17],
  [-0.2, -0.15, 23],
  [-0.09, -0.24, 14],
  [0.12, -0.22, 21],
  [0.26, -0.1, 15],
  [0.3, 0.05, 19],
];
const worldTotal = Array.from({ length: 12 }, (_, i) => coastXP(i + 1)).reduce(
  (sum, x) => sum + x,
  0,
);

export function WorldMedal({
  world,
  diameter,
  complete = false,
}: {
  world: 1 | ExtraWorld;
  diameter: number;
  complete?: boolean;
}) {
  const { color, icon } = worldThemes[world];
  const ring = (scale: number) => ({
    width: diameter * scale,
    height: diameter * scale,
    borderRadius: (diameter * scale) / 2,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  });
  return (
    <LinearGradient
      colors={['#FFEA9E', '#CD8424', '#FFF1B6', '#AA6615']}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[ring(1), { borderWidth: 1, borderColor: '#AD7826' }]}
    >
      <View style={[ring(0.9), { backgroundColor: color }]}>
        <View style={[ring(0.81), { borderColor: '#F6CF7C', borderWidth: 1 }]}>
          <Ionicons name={icon} color="#FFE196" size={diameter * 0.43} />
          {complete && (
            <View style={{ flexDirection: 'row', gap: diameter * 0.04 }}>
              {[0, 1, 2].map((n) => (
                <Ionicons key={n} name="star" color="#FFDF87" size={diameter * 0.085} />
              ))}
            </View>
          )}
        </View>
      </View>
    </LinearGradient>
  );
}

export function CoastReward({
  world,
  onWorlds,
  step,
  title,
  nextTitle,
  onClose,
  onNext,
  waiting,
  replay = false,
}: Props) {
  const { width, height } = useWindowDimensions();
  const { paper, accent: readerAccent } = useAppearance();
  const theme = worldThemes[world];
  const accent = world === 1 ? readerAccent : theme.color;
  const reduced = useReduced();
  const chest = step === 5;
  const final = step === 12;
  const milestone = chest || final;
  const found = landscape(world, step).entries.find((entry) => entry.goal === step);
  const discovery = found && !replay && (
    <Text style={[u.note, { color: accent, fontFamily: font.bodyBold, textAlign: 'center' }]}>
      Nuevo paisaje · {found.title}
    </Text>
  );
  const mobile = width < 620;
  const size = Math.min(width, mobile ? 460 : 630, Math.max(260, height * 0.79));
  const appear = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  const glint = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) {
      appear.setValue(1);
      glint.setValue(0);
      return;
    }
    appear.setValue(0);
    glint.setValue(0);
    const useNativeDriver = Platform.OS !== 'web';
    const animation = Animated.parallel([
      Animated.timing(appear, {
        toValue: 1,
        duration: milestone ? 380 : 195,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      }),
      Animated.timing(glint, {
        toValue: 1,
        duration: milestone ? 770 : 500,
        delay: 90,
        useNativeDriver,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [step, milestone, reduced, appear, glint]);

  const entering = {
    opacity: appear,
    transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
  };
  const points = (
    <Animated.View
      style={[
        u.row,
        {
          justifyContent: 'center',
          transform: [
            {
              scale: appear.interpolate({ inputRange: [0, 0.8, 1], outputRange: [0.83, 1.04, 1] }),
            },
          ],
        },
      ]}
    >
      <Ionicons name="star" color={gold} size={22} />
      <Text style={{ fontFamily: font.bodyBold, color: ink, fontSize: 18 }}>
        {replay ? '' : '+'}
        {coastXP(step)} XP{replay ? ' ganados' : ''}
      </Text>
    </Animated.View>
  );
  return (
    <Modal
      visible
      transparent
      animationType="none"
      presentationStyle="overFullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: milestone ? paper : 'transparent',
          justifyContent: mobile ? 'flex-end' : 'center',
        }}
        accessibilityViewIsModal
      >
        {!milestone && (
          <Animated.View
            style={[StyleSheet.absoluteFill, { backgroundColor: '#072B26A6', opacity: appear }]}
          >
            <Pressable onPress={onClose} accessible={false} style={StyleSheet.absoluteFill} />
          </Animated.View>
        )}
        {milestone ? (
          <ScrollView contentContainerStyle={s.full}>
            <View style={s.content}>
              <Text style={[u.label, { color: accent, textAlign: 'center' }]}>
                {theme.title} · Paso {step} de 12
              </Text>
              <Text accessibilityRole="header" style={[u.h1, s.heading, !mobile && s.desktop]}>
                {chest ? (replay ? 'Tu recompensa' : '¡Cofre abierto!') : '¡Mundo completado!'}
              </Text>
              <Animated.View
                accessible={false}
                pointerEvents="none"
                style={{
                  width: size,
                  height: chest ? (size * 2) / 3 : size * 0.54,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: appear,
                  transform: [
                    {
                      scale: appear.interpolate({
                        inputRange: [0, 0.8, 1],
                        outputRange: [0.89, 1.015, 1],
                      }),
                    },
                  ],
                }}
              >
                {world !== 1 ? (
                  <>
                    <Image
                      source={theme.art}
                      resizeMode="cover"
                      style={{
                        position: 'absolute',
                        width: size,
                        height: chest ? (size * 2) / 3 : size * 0.54,
                      }}
                    />
                    <LinearGradient
                      style={StyleSheet.absoluteFill}
                      colors={[paper, paper + '00', paper + '00', paper]}
                      locations={[0, 0.22, 0.79, 1]}
                    />
                    <Animated.View
                      style={{
                        transform: [
                          {
                            translateY: appear.interpolate({
                              inputRange: [0, 1],
                              outputRange: [22, 0],
                            }),
                          },
                          {
                            rotate: appear.interpolate({
                              inputRange: [0, 0.82, 1],
                              outputRange: ['-14deg', '3deg', '0deg'],
                            }),
                          },
                          {
                            scale: appear.interpolate({
                              inputRange: [0, 0.86, 1],
                              outputRange: [0.6, 1.05, 1],
                            }),
                          },
                        ],
                      }}
                    >
                      <WorldMedal world={world} diameter={size * 0.37} complete={final} />
                    </Animated.View>
                  </>
                ) : chest ? (
                  <>
                    <Image
                      source={require('../../assets/quests/chest.jpg')}
                      resizeMode="contain"
                      style={{ width: size, height: (size * 2) / 3 }}
                    />
                    <LinearGradient
                      style={StyleSheet.absoluteFill}
                      colors={[paper, paper + '00', paper + '00', paper]}
                      locations={[0, 0.1, 0.91, 1]}
                    />
                    <LinearGradient
                      style={StyleSheet.absoluteFill}
                      colors={[paper, paper + '00', paper + '00', paper]}
                      locations={[0, 0.09, 0.91, 1]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                    />
                  </>
                ) : (
                  <View
                    style={[
                      s.medal,
                      { width: size * 0.4, height: size * 0.4, borderRadius: size * 0.2 },
                    ]}
                  >
                    <Ionicons name="trophy" size={size * 0.21} color={ink} />
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {[0, 1, 2].map((n) => (
                        <Ionicons key={n} name="star" size={size * 0.033} color={ink} />
                      ))}
                    </View>
                  </View>
                )}
                {!reduced &&
                  rays.map(([x, y, d], i) => (
                    <Animated.View
                      key={i}
                      style={{
                        position: 'absolute',
                        left: '50%',
                        top: '50%',
                        marginLeft: -d / 2,
                        marginTop: -d / 2,
                        opacity: glint.interpolate({
                          inputRange: [0, 0.25, 0.65, 1],
                          outputRange: [0, 1, 1, 0],
                        }),
                        transform: [
                          {
                            translateX: glint.interpolate({
                              inputRange: [0, 1],
                              outputRange: [x * size * 0.48, x * size],
                            }),
                          },
                          {
                            translateY: glint.interpolate({
                              inputRange: [0, 1],
                              outputRange: [y * size * 0.48, y * size],
                            }),
                          },
                          {
                            scale: glint.interpolate({
                              inputRange: [0, 0.48, 1],
                              outputRange: [0.05, 1, 0.25],
                            }),
                          },
                        ],
                      }}
                    >
                      <Ionicons name="sparkles" size={d} color={i % 2 ? gold : '#B16C03'} />
                    </Animated.View>
                  ))}
              </Animated.View>
              <Animated.View style={[s.copy, entering]}>
                <Text style={[u.h2, s.heading]}>
                  {chest ? theme.badge : worldTotal + ' XP en este mundo'}
                </Text>
                <Text style={[u.body, s.center]}>
                  {chest
                    ? 'La insignia ya está en tu colección. Puedes verla en tu perfil.'
                    : 'Con los últimos ' +
                      coastXP(step) +
                      ' XP del desafío final has completado los 12 pasos de ' +
                      theme.title +
                      '.'}
                </Text>
                {discovery}
                {chest && points}
              </Animated.View>
            </View>
            <View style={s.actions}>
              {final ? (
                <>
                  <Button label="Explorar mundos" run={onWorlds} icon="compass-outline" />
                  <View style={{ alignSelf: 'center' }}>
                    <Link label="Volver a la ruta" run={onClose} icon="map-outline" />
                  </View>
                </>
              ) : (
                <Button label="Volver a la ruta" run={onClose} icon="map-outline" />
              )}
            </View>
          </ScrollView>
        ) : (
          <Animated.View
            style={[s.sheet, { backgroundColor: paper, borderRadius: mobile ? 0 : 26 }, entering]}
          >
            <ScrollView
              bounces={false}
              contentContainerStyle={{
                paddingHorizontal: mobile ? 20 : 30,
                paddingTop: 24,
                paddingBottom: 16,
                gap: 16,
              }}
            >
              <View style={u.between}>
                <View style={[u.row, { flex: 1 }]}>
                  <Ionicons name="checkmark-circle" size={24} color={accent} />
                  <Text style={[u.label, { color: accent, flexShrink: 1 }]}>
                    Paso {step} de 12 completado
                  </Text>
                </View>
                {points}
              </View>
              <Text accessibilityRole="header" style={[u.h2, { fontWeight: 'bold' }]}>
                {title}
              </Text>
              {discovery}
              {waiting ? (
                <Text style={u.body}>
                  El repaso se abre 24 horas después de completar el paso 9. Cuando vuelvas, intenta
                  recordar la historia sin mirar.
                </Text>
              ) : (
                <Button label={'Siguiente · ' + nextTitle} run={onNext} />
              )}
              {waiting ? (
                <Button label="Volver a la ruta" run={onClose} icon="map-outline" />
              ) : (
                <View style={{ alignSelf: 'center' }}>
                  <Link label="Volver a la ruta" run={onClose} />
                </View>
              )}
            </ScrollView>
          </Animated.View>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const s = StyleSheet.create({
  full: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    gap: 28,
  },
  content: { alignItems: 'center', justifyContent: 'center', gap: 12, width: '100%' },
  heading: { fontWeight: 'bold', textAlign: 'center', paddingHorizontal: 16 },
  desktop: { fontSize: 48, lineHeight: 53 },
  copy: { alignItems: 'center', gap: 12, maxWidth: 442, paddingHorizontal: 18 },
  center: { textAlign: 'center' },
  actions: { width: '100%', maxWidth: 470, paddingHorizontal: 20 },
  medal: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFCF62',
    borderWidth: 4,
    borderColor: '#DB980D',
    gap: 6,
  },
  sheet: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 536,
    maxHeight: '100%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    overflow: 'hidden',
  },
});
