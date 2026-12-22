import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Icon as Ionicons } from '../ui/Icon';
import { ink, u, useReduced } from '../quests/ui';

interface FlashCardProps {
  front: string;
  back: string;
  hint?: string;
  color?: string;
  isFlipped: boolean;
  onFlip: () => void;
  disabled?: boolean;
}

export default function FlashCard({
  front,
  back,
  hint,
  isFlipped,
  onFlip,
  disabled,
}: FlashCardProps) {
  const reduced = useReduced();
  const wide = useWindowDimensions().width >= 980;
  const turn = useRef(new Animated.Value(isFlipped ? 1 : 0)).current;
  useEffect(() => {
    const toValue = isFlipped ? 1 : 0;
    if (reduced) {
      turn.setValue(toValue);
      return;
    }
    const motion = Animated.timing(turn, {
      toValue,
      duration: 295,
      easing: Easing.bezier(0.33, 0.05, 0.22, 1),
      useNativeDriver: Platform.OS !== 'web',
    });
    motion.start();
    return () => motion.stop();
  }, [isFlipped, turn, reduced]);
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      accessibilityLabel={
        isFlipped ? 'Respuesta. ' + back : 'Pregunta. ' + front + (hint ? '. Pista. ' + hint : '')
      }
      accessibilityHint={isFlipped ? 'Volver a la pregunta' : 'Mostrar respuesta'}
      style={{ width: '100%', maxWidth: 720, alignSelf: 'center' }}
      onPress={onFlip}
    >
      {[false, true].map((side) => {
        const active = side === isFlipped;
        const rotateY = turn.interpolate({
          inputRange: [0, 1],
          outputRange: side ? ['-180deg', '0deg'] : ['0deg', '180deg'],
        });
        const opacity = turn.interpolate({
          inputRange: [0, 0.499, 0.501, 1],
          outputRange: side ? [0, 0, 1, 1] : [1, 1, 0, 0],
        });
        return (
          <Animated.View
            key={String(side)}
            pointerEvents="none"
            accessibilityElementsHidden={!active}
            importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
            aria-hidden={!active}
            style={[
              u.card,
              {
                width: '100%',
                minHeight: wide ? 266 : 228,
                padding: 23,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 0,
                backgroundColor: side ? '#F3E2D9' : '#E3EDDA',
              },
              !active && { position: 'absolute', top: 0, left: 0 },
              reduced
                ? { opacity: active ? 1 : 0 }
                : { opacity, transform: [{ perspective: 1200 }, { rotateY }] },
            ]}
          >
            <Text style={u.label}>{side ? 'Respuesta' : 'Pregunta'}</Text>
            <Text style={[u.h2, { textAlign: 'center' }, wide && { fontSize: 31, lineHeight: 39 }]}>
              {side ? back : front}
            </Text>
            {!side && !!hint && <Text style={u.note}>{hint}</Text>}
            <View style={u.row}>
              <Ionicons name="sync" color={ink} size={18} />
              <Text style={u.note}>{side ? 'Ver pregunta' : 'Toca para revelar'}</Text>
            </View>
          </Animated.View>
        );
      })}
    </Pressable>
  );
}
