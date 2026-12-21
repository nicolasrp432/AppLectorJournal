import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { BrandMark, BrandName } from './Brand';
import { useTrail } from '../../store/useTrail';
import { paper, useReduced } from './ui';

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
            { scale: open.interpolate({ inputRange: [0, 1], outputRange: [0.87, 1] }) },
            { translateY: open.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
          ],
        }}
      >
        <BrandMark size={76} />
      </Animated.View>
      <View accessible accessibilityLabel="Abriendo LectorApp">
        <BrandName size={30} />
      </View>
    </Animated.View>
  );
}
