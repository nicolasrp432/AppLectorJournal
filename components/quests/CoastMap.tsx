import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { Guide } from './Guide';
import { worldThemes, type WorldStep, type MapWorld } from './worldKit';
import { font, ink, useReduced, Reveal } from './ui';
import { useAppearance } from './useAppearance';
import * as haptics from '../../lib/haptics';

const native = Platform.OS !== 'web';
const turns = [0.405, 0.565, 0.418, 0.568, 0.444, 0.586, 0.404, 0.57, 0.415, 0.56, 0.41, 0.5];
type Props = {
  world: MapWorld;
  steps: WorldStep[];
  completed: number;
  selected: number;
  waiting: boolean;
  wide: boolean;
  onChoose: (n: number) => void;
  center: number;
  paused: boolean;
};

function Signal({ animate }: { animate: boolean }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!animate) return;
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 2100,
        easing: Easing.out(Easing.quad),
        useNativeDriver: native,
        isInteraction: false,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, animate]);
  return animate ? (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          borderRadius: 90,
          borderColor: '#DB8B11',
          borderWidth: 2,
          opacity: pulse.interpolate({ inputRange: [0, 0.13, 1], outputRange: [0, 0.8, 0] }),
          transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.42] }) }],
        },
      ]}
    />
  ) : null;
}
function Node({
  steps,
  n,
  x,
  y,
  selected,
  completed,
  waiting,
  wide,
  onChoose,
  animate,
  width,
}: { n: number; x: number; y: number; animate: boolean; width: number } & Omit<
  Props,
  'paused' | 'center'
>) {
  const item = steps[n - 1];
  const done = n <= completed;
  const active = !done && n === completed + 1;
  const chosen = selected === n;
  const size = active ? (wide ? 86 : 68) : wide ? 58 : 50;
  const scale = useRef(new Animated.Value(1)).current;
  const spring = (v: number) => {
    if (animate)
      Animated.spring(scale, {
        toValue: v,
        stiffness: 560,
        damping: 34,
        mass: 0.78,
        useNativeDriver: native,
      }).start();
  };
  const caption = active && waiting ? 'En espera' : item.short;
  const tag = active && !wide;
  const left = x > width * 0.5;
  const room = (left ? x : width - x) - size / 2 - 9;
  const ring = chosen && !active;
  return (
    <View
      style={{
        position: 'absolute',
        top: y - size / 2,
        left: x - size / 2,
        width: size,
        height: size,
      }}
    >
      <Signal animate={active && animate} />
      <Pressable
        onPressIn={() => spring(0.91)}
        onPressOut={() => spring(1)}
        onPress={() => {
          void haptics.tap();
          onChoose(n);
        }}
        accessibilityRole="button"
        accessibilityState={{ selected: chosen }}
        accessibilityLabel={
          'Paso ' +
          n +
          ', ' +
          item.title +
          ', ' +
          (done ? 'completado' : active ? (waiting ? 'en espera' : 'actual') : 'por desbloquear')
        }
        style={{ flex: 1 }}
      >
        {({ pressed }) => (
          <Animated.View
            style={{
              flex: 1,
              borderRadius: size,
              backgroundColor: active ? '#B9740B' : done ? '#748A38' : '#A6A389',
              transform: [{ scale }],
              opacity: pressed ? 0.85 : 1,
              shadowColor: '#4D391A',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.19,
              shadowRadius: 5,
              elevation: 4,
            }}
          >
            <LinearGradient
              colors={
                active
                  ? ['#FFE68C', '#FABB3A', '#F4A922']
                  : done
                    ? ['#DCE7A7', '#ABC367']
                    : ['#F9F5DC', '#DFDDBD']
              }
              style={{
                height: size - 3,
                borderWidth: ring ? 2 : 1,
                borderColor: ring ? ink : '#FFFAE3',
                borderRadius: size,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Ionicons
                name={done ? 'checkmark' : active && waiting ? 'time-outline' : item.icon}
                size={Math.round(size * 0.49)}
                color={ink}
              />
            </LinearGradient>
            {!done && !active && (
              <View
                style={{
                  position: 'absolute',
                  bottom: -1,
                  right: -3,
                  width: 21,
                  height: 21,
                  borderRadius: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#FDF9E9',
                }}
              >
                <Ionicons name="lock-closed" color="#596055" size={12} />
              </View>
            )}
          </Animated.View>
        )}
      </Pressable>
      {active && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -20,
            ...(left || wide ? { right: -18 } : { left: -18 }),
            transform: [{ scaleX: left || wide ? 1 : -1 }, { rotate: '19deg' }],
          }}
        >
          <Svg width={36} height={32} viewBox="0 0 36 32">
            <Path
              d="M4 13 L3 3 M14 16 L21 3 M23 24 L33 19"
              stroke={ink}
              strokeWidth={3.5}
              strokeLinecap="round"
            />
          </Svg>
        </View>
      )}
      {tag && (
        <Pressable
          onPress={() => onChoose(n)}
          accessible={false}
          style={{
            position: 'absolute',
            top: size / 2 - 20,
            ...(left ? { right: size + 5 } : { left: size + 5 }),
            width: Math.min(room, Math.max(98, caption.length * 8.15 + 30)),
            minHeight: 44,
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              backgroundColor: ink,
              borderRadius: 24,
              paddingHorizontal: width < 360 ? 9 : 12,
              paddingVertical: 8,
            }}
          >
            <Text
              style={{
                fontFamily: font.bodyBold,
                fontSize: width < 360 ? 12 : 13,
                color: 'white',
                textAlign: 'center',
              }}
            >
              {caption}
            </Text>
          </View>
          <View
            pointerEvents="none"
            style={{ position: 'absolute', bottom: 38, ...(left ? { right: 4 } : { left: 4 }) }}
          >
            <Guide name={item.guide} size={34} still={!animate} />
          </View>
        </Pressable>
      )}
    </View>
  );
}
export function CoastMap({ center, paused, ...props }: Props) {
  const { completed, wide, world } = props;
  const theme = worldThemes[world];
  const [{ width, height }, measure] = useState({ width: 0, height: 0 });
  const reduced = useReduced();
  const focused = useIsFocused();
  const scroll = useRef<ScrollView>(null);
  const { paper } = useAppearance();
  const count = height > 750 ? 6 : height >= 485 ? 5 : height >= 390 ? 4 : height >= 300 ? 3 : 2;
  const pad = Math.max(wide ? 71 : 63, height / (count * 2));
  const row = Math.max(87, (height - 2 * pad) / (count - 1));
  const points = turns.map((t, i) => ({
    x: width * (world === 3 || world === 6 ? 1 - t : t),
    y: pad + i * row,
  }));
  const total = points[11].y + pad;
  const animate = !reduced && focused && !paused;
  const positioned = useRef(false);
  useEffect(() => {
    if (!height || !width || !focused) return;
    const y = Math.max(
      0,
      Math.min(total - height, (Math.min(11, completed) - Math.floor((count - 1) / 2)) * row),
    );
    const task = requestAnimationFrame(() => {
      scroll.current?.scrollTo({ y, animated: positioned.current && !reduced });
      positioned.current = true;
    });
    return () => cancelAnimationFrame(task);
  }, [completed, height, width, center, total, count, row, reduced, focused]);
  return (
    <View
      style={{ flex: 1, overflow: 'hidden' }}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        measure({ width, height });
      }}
    >
      {width > 0 && height > 0 && (
        <Reveal reduced={reduced} style={{ flex: 1 }}>
          <Image
            accessible={false}
            source={
              world !== 1
                ? theme.art
                : width / height > 0.84
                  ? require('../../assets/quests/coast-wide.jpg')
                  : require('../../assets/quests/coast.jpg')
            }
            style={{ width, height, position: 'absolute' }}
            resizeMode="stretch"
          />
          {world !== 1 && animate && <Weather world={world} />}
          <ScrollView
            ref={scroll}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ height: total }}
            scrollEventThrottle={32}
          >
            <Svg pointerEvents="none" width={width} height={total} style={{ position: 'absolute' }}>
              {points.slice(1).map(({ x, y }, i) => {
                const from = points[i];
                const path =
                  'M' +
                  from.x +
                  ' ' +
                  from.y +
                  ' C ' +
                  from.x +
                  ' ' +
                  (from.y + row * 0.58) +
                  ' ' +
                  x +
                  ' ' +
                  (y - row * 0.58) +
                  ' ' +
                  x +
                  ' ' +
                  y;
                return (
                  <Path
                    key={i}
                    d={path}
                    fill="none"
                    stroke={i < completed ? theme.color : world === 1 ? '#6D7957' : '#665439'}
                    strokeDasharray="1 11"
                    strokeLinecap="round"
                    strokeWidth={wide ? 5 : 4}
                    opacity={i <= completed ? 1 : 0.75}
                  />
                );
              })}
            </Svg>
            {points.map(({ x, y }, i) => (
              <Node key={i} {...props} x={x} y={y} n={i + 1} animate={animate} width={width} />
            ))}
          </ScrollView>
          <LinearGradient
            pointerEvents="none"
            colors={[paper, paper + '00']}
            style={{ position: 'absolute', top: 0, width: '100%', height: 26 }}
          />
          <LinearGradient
            pointerEvents="none"
            colors={[paper + '00', paper]}
            style={{ position: 'absolute', bottom: 0, width: '100%', height: 25 }}
          />
        </Reveal>
      )}
    </View>
  );
}

// A single clock for the small accents at the edges of the print. The reading area stays still.
function Weather({ world }: { world: Exclude<MapWorld, 1> }) {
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
        const x = steam ? 9 + (i % 3) * 1.5 : [6, 19, 80, 89, 13, 94][i];
        const y = steam
          ? 33
          : stars
            ? [9, 17, 5, 21, 4, 13][i]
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
