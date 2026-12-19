import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Path } from 'react-native-svg';
import { worldThemes, type MapWorld } from './worldKit';
const native = Platform.OS !== 'web';
const paper = '#FFFAE9';

export const plates = {
  1: require('../../assets/quests/harbor.jpg'),
  2: require('../../assets/quests/atlas2.jpg'),
  3: require('../../assets/quests/atlas3.jpg'),
  4: require('../../assets/quests/atlas4.jpg'),
  6: require('../../assets/quests/atlas6.jpg'),
};

export function RouteStroke({ world, d, done }: { world: MapWorld; d: string; done: boolean }) {
  const ink = worldThemes[world].color;
  if (world === 2)
    return (
      <>
        <Path d={d} stroke={paper} strokeWidth={17} fill="none" opacity={0.75} />
        <Path
          d={d}
          stroke={done ? ink : '#936943'}
          strokeWidth={16}
          strokeDasharray="3 8"
          fill="none"
        />
        <Path d={d} stroke={done ? ink : '#6D513F'} strokeWidth={10} fill="none" />
        <Path d={d} stroke={done ? '#F6A54D' : paper} strokeWidth={5} fill="none" />
      </>
    );
  if (world === 6)
    return (
      <>
        <Path d={d} stroke="#122448" strokeWidth={7} fill="none" />
        <Path d={d} stroke={done ? '#FFD16D' : '#BDDAFC'} strokeWidth={done ? 4 : 2} fill="none" />
      </>
    );
  return (
    <>
      <Path
        d={d}
        stroke={paper}
        strokeWidth={world === 4 ? 12 : 10}
        strokeLinejoin="round"
        fill="none"
        opacity={0.9}
      />
      <Path
        d={d}
        stroke={done ? ink : world === 3 ? '#597B42' : world === 4 ? '#87639C' : '#806F49'}
        strokeWidth={done ? 5 : world === 4 ? 3 : 4}
        strokeLinejoin="round"
        strokeDasharray={done || world === 4 ? undefined : world === 3 ? '7 9' : '2 10'}
        strokeLinecap="round"
        fill="none"
      />
    </>
  );
}
export function Weather({ world }: { world: Exclude<MapWorld, 1> }) {
  const phase = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(phase, {
        toValue: 1,
        duration: world === 6 ? 5200 : 7300,
        easing: Easing.linear,
        useNativeDriver: native,
        isInteraction: false,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [phase, world]);
  const stars = world === 6,
    petals = world === 4,
    steam = world === 2;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false}>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const size = steam ? 11 : stars ? 10 : petals ? 8 : 5;
        const t = Animated.modulo(Animated.add(phase, i / 6), 1);
        const motion = (from: number, to: number) =>
          t.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
        const x = steam ? 25 + (i % 3) * 1.5 : [6, 19, 80, 89, 13, 94][i];
        const y = steam
          ? 16
          : stars
            ? [11, 42, 7, 54, 72, 26][i]
            : petals
              ? [2, 8, 66, 34, 41, 20][i]
              : [30, 50, 73, 55, 72, 35][i];
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              top: `${y}%`,
              left: `${x}%`,
              width: size,
              height: petals ? size * 0.62 : size,
              backgroundColor: stars
                ? 'transparent'
                : petals
                  ? '#ECB9EF'
                  : steam
                    ? '#FFFBEB'
                    : '#F9EE80',
              borderRadius: size,
              opacity: t.interpolate({
                inputRange: [0, 0.22, 0.52, 1],
                outputRange: [0, steam ? 0.45 : 0.94, 0.68, 0],
              }),
              transform: [
                { translateY: motion(0, stars ? 0 : steam ? -58 : petals ? 85 : -24) },
                { translateX: motion(0, stars ? 0 : steam ? 23 : i % 2 ? 17 : -14) },
                { scale: motion(steam ? 0.55 : 1, steam ? 2.8 : 1.25) },
                {
                  rotate: t.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', petals ? '210deg' : '0deg'],
                  }),
                },
              ],
            }}
          >
            {stars && <Ionicons name="sparkles" size={size} color="#FFE79A" />}
          </Animated.View>
        );
      })}
    </View>
  );
}
