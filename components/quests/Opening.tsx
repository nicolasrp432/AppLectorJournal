import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTrail } from '../../store/useTrail';
import { ink, paper, useReduced } from './ui';

// Overlay while session and fonts hydrate. The navigator stays mounted for deep links.
export function Opening() {
  const ready = useTrail((s) => s.ready);
  const reduced = useReduced();
  const [shown, show] = useState(true);
  const open = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!shown) return;
    if (reduced) {
      open.setValue(1);
      return;
    }
    const motion = Animated.timing(open, {
      toValue: 1,
      duration: 430,
      easing: Easing.bezier(0.16, 0.88, 0.25, 1),
      useNativeDriver: Platform.OS !== 'web',
    });
    motion.start();
    return () => motion.stop();
  }, [open, reduced, shown]);
  useEffect(() => {
    if (!ready || !shown) return;
    if (reduced) {
      show(false);
      return;
    }
    const fade = Animated.timing(opacity, {
      toValue: 0,
      delay: 260,
      duration: 175,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    });
    fade.start(({ finished }) => {
      if (finished) show(false);
    });
    return () => fade.stop();
  }, [ready, opacity, reduced, shown]);
  if (!shown) return null;
  return (
    <Animated.View
      pointerEvents={ready ? 'none' : 'auto'}
      style={[
        StyleSheet.absoluteFill,
        {
          opacity,
          backgroundColor: paper,
          justifyContent: 'center',
          alignItems: 'center',
          gap: 12,
        },
      ]}
    >
      <Animated.View
        style={{
          transform: [
            { scaleX: open.interpolate({ inputRange: [0, 1], outputRange: [0.34, 1] }) },
            { translateY: open.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
          ],
        }}
      >
        <Svg width={82} height={78} viewBox="0 0 34 32">
          <Path fill={ink} d="M1 5Q10 5 15 11V30Q9 25 1 25ZM18 11Q23 5 33 5V25Q24 25 18 30Z" />
          <Path fill="#BE542C" d="M15 8Q11 3 6 2Q14 -1 18 3L22 1Q21 5 15 8" />
        </Svg>
      </Animated.View>
      <View accessible accessibilityLabel="Abriendo LectorApp">
        <Text style={{ fontWeight: '700', fontSize: 35, letterSpacing: -1.6, color: ink }}>
          Lector<Text style={{ fontWeight: '400' }}>App</Text>
        </Text>
      </View>
    </Animated.View>
  );
}
