import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Text, View } from 'react-native';
import { Icon as Ionicons } from '../ui/Icon';
import { Daylight } from './Daylight';
import { Guide, type GuideMood } from './Guide';
import { u, ink, useReduced } from './ui';
import type { MascotKey } from '../ui/MascotChar';

const skies = {
  calm: 'bay',
  swift: 'bay',
  memo: 'dusk',
  loci: 'dusk',
  joy: 'morning',
  focus: 'estuary',
  boss: 'morning',
} as const;
export type Outcome = { label: string; value: string; detail?: string };

export function PracticeMoment({
  name,
  mood,
  outcome,
  still,
  children,
}: {
  name: MascotKey;
  mood: GuideMood;
  outcome: Outcome;
  still?: boolean;
  children?: React.ReactNode;
}) {
  const reduced = useReduced();
  const success = mood === 'success';
  const rise = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!success || reduced || still) {
      rise.setValue(1);
      return;
    }
    rise.setValue(0);
    const animation = Animated.timing(rise, {
      toValue: 1,
      duration: 660,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [success, reduced, still, rise]);
  return (
    <View style={[u.card, { padding: 0, overflow: 'hidden', gap: 0, borderRadius: 24 }]}>
      <View style={[u.row, { paddingHorizontal: 17, paddingVertical: 16, minHeight: 143 }]}>
        <Daylight tone={skies[name]} />
        <View style={{ flex: 1, gap: 5 }} accessibilityLiveRegion="polite">
          <Text style={[u.label, { color: ink }]}>{outcome.label}</Text>
          <Text style={[u.h2, { color: ink, fontSize: 26, lineHeight: 30 }]}>{outcome.value}</Text>
          {!!outcome.detail && <Text style={[u.note, { color: ink }]}>{outcome.detail}</Text>}
        </View>
        <View>
          <Guide name={name} mood={mood} size={92} interactive still={reduced || still} />
          {success &&
            [-1, 1].map((side) => (
              <Animated.View
                key={side}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: side === 1 ? 6 : -4,
                  left: side === 1 ? 77 : -4,
                  opacity: rise,
                  transform: [
                    { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
                    {
                      scale: rise.interpolate({
                        inputRange: [0, 0.65, 1],
                        outputRange: [0.2, 1.3, 1],
                      }),
                    },
                  ],
                }}
              >
                <Ionicons name="sparkles" size={side === 1 ? 16 : 21} color={ink} />
              </Animated.View>
            ))}
        </View>
      </View>
      {!!children && <View style={{ gap: 14, padding: 15 }}>{children}</View>}
    </View>
  );
}
