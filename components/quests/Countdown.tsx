import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { Icon } from '../ui/Icon';
import { font, ink } from './ui';
import { useAppearance } from './useAppearance';

// The clock of the hardest levels. `left` lives in the game, so a pause keeps the exact
// time that remained instead of granting a new turn.
export function Countdown({
  seconds,
  left,
  onEnd,
}: {
  seconds: number;
  left: React.RefObject<number | undefined>;
  onEnd: () => void;
}) {
  const { accent } = useAppearance();
  const [start] = useState(() => left.current ?? seconds);
  const [shown, show] = useState(Math.ceil(start));
  const bar = useRef(new Animated.Value(start / seconds)).current;
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    const deadline = Date.now() + start * 1000;
    const rest = () => Math.max(0, (deadline - Date.now()) / 1000);
    const animation = Animated.timing(bar, {
      toValue: 0,
      duration: start * 1000,
      easing: Easing.linear,
      isInteraction: false,
      useNativeDriver: false,
    });
    animation.start();
    const tick = setInterval(() => show(Math.ceil(rest())), 250);
    const timer = setTimeout(() => {
      left.current = 0;
      end.current();
    }, start * 1000);
    return () => {
      if (left.current !== 0) left.current = rest();
      animation.stop();
      clearInterval(tick);
      clearTimeout(timer);
    };
  }, [bar, left, start]);
  return (
    <View
      accessible
      accessibilityLabel={'Quedan ' + shown + ' segundos'}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
    >
      <Icon name="timer-outline" size={18} color={accent} />
      <View
        style={{
          flex: 1,
          height: 7,
          borderRadius: 7,
          overflow: 'hidden',
          backgroundColor: '#122F2918',
        }}
      >
        <Animated.View
          style={{
            height: 7,
            width: '100%',
            borderRadius: 7,
            backgroundColor: accent,
            transform: [
              { translateX: bar.interpolate({ inputRange: [0, 1], outputRange: ['-100%', '0%'] }) },
            ],
          }}
        />
      </View>
      <Text
        style={{
          minWidth: 30,
          textAlign: 'right',
          fontFamily: font.bodyBold,
          fontSize: 14,
          color: ink,
          fontVariant: ['tabular-nums'],
        }}
      >
        {shown} s
      </Text>
    </View>
  );
}
