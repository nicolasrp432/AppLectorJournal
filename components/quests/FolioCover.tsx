import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useReduced } from './ui';

// Position each mote in the light above the spine, then drift to a different
// depth. The photograph stays fixed, including its responsive crop.
const motes = [
  [16, 49, 2, 12, 22, 0.12],
  [33, 43, 3, -7, 31, 0.21],
  [44, 54, 1.8, 12, 29, 0.08],
  [52, 60, 3.2, 15, 34, 0.16],
  [53, 48, 1.7, -3, 26, 0.29],
  [57, 59, 2, 19, 44, 0.1],
  [66, 47, 3, 7, 23, 0.36],
  [70, 55, 1.6, -4, 34, 0.24],
  [77, 46, 2.4, 8, 19, 0.17],
  [85, 57, 1.8, 6, 25, 0.34],
  [27, 33, 1.6, -4, 15, 0.04],
  [60, 37, 2.5, 8, 24, 0.05],
] as const;

export function FolioCover({
  wide,
  small,
  height,
}: {
  wide: boolean;
  small: boolean;
  height: number;
}) {
  const reduced = useReduced();
  const focused = useIsFocused();
  const [loaded, ready] = useState(false);
  const [width, measure] = useState(0);
  const [cycle, replay] = useState(0);
  const time = useRef(new Animated.Value(0)).current;
  const run = loaded && focused && !reduced && width > 0;
  useEffect(() => {
    time.setValue(0);
    if (!run) return;
    const anim = Animated.timing(time, {
      toValue: 1,
      duration: 4700,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    });
    anim.start();
    return () => anim.stop();
  }, [time, run, cycle]);
  const interpolate = (inputRange: number[], outputRange: number[]) =>
    time.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
  const rise = small ? width / 1.14 : width;
  return (
    <Pressable
      disabled={reduced}
      accessible={!reduced}
      accessibilityRole="button"
      accessibilityLabel="Repetir la animación de la portada"
      onPress={() => replay((n) => n + 1)}
      onLayout={(e) => measure(e.nativeEvent.layout.width)}
      style={{
        width: wide ? '48%' : '100%',
        maxWidth: wide ? Math.min(548, Math.max(346, height - 144)) : Math.min(460, height * 0.48),
        aspectRatio: wide ? 1 : small ? 1.14 : 1,
        borderRadius: wide ? 34 : 24,
        overflow: 'hidden',
        backgroundColor: '#001F0E',
      }}
    >
      <Image
        source={require('../../assets/quests/folio.jpg')}
        onLoad={() => ready(true)}
        resizeMode="cover"
        style={{ width: '100%', height: '100%' }}
        accessible={false}
      />
      {run && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill} aria-hidden>
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                opacity: interpolate([0, 0.27, 0.68, 1], [0, 0.88, 0.51, 0]),
                transform: [
                  { translateX: interpolate([0, 0.48, 1], [-width * 0.86, 0, width * 0.98]) },
                ],
              },
            ]}
          >
            <LinearGradient
              style={StyleSheet.absoluteFill}
              colors={[
                '#FFCF6500',
                '#FFE7A52E',
                '#FFF9D554',
                '#FFFFD813',
                '#FFEBA028',
                '#FFE6AB00',
              ]}
              locations={[0.26, 0.41, 0.48, 0.50, 0.56, 0.74]}
              start={{ x: 0, y: 0.36 }}
              end={{ x: 1, y: 0.64 }}
            />
          </Animated.View>
          {motes.map(([x, y, d, dx, dy, start], i) => (
            <Animated.View
              key={i}
              style={{
                position: 'absolute',
                width: d,
                height: d,
                borderRadius: d,
                backgroundColor: i % 3 === 0 ? '#EDFF98' : '#FFE9A7',
                left: (x * width) / 100,
                top: (y * rise) / 100,
                opacity: interpolate(
                  [start, start + 0.12, start + 0.32, start + 0.54],
                  [0, 0.94, 0.65, 0],
                ),
                transform: [
                  {
                    translateX: interpolate(
                      [start, start + 0.24, start + 0.54],
                      [0, dx * width * 0.003, dx * width * 0.01],
                    ),
                  },
                  { translateY: interpolate([start, start + 0.54], [0, -dy * rise * 0.01]) },
                ],
              }}
            />
          ))}
        </View>
      )}
    </Pressable>
  );
}
