import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Text, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SymbolView } from './VisualSymbol';
import { ink, teal, serif, Reveal, font } from './ui';

type Frame = { step: number; reduced: boolean };
const board = [4, 1, 7, 3, 6, 9, 8, 2, 5];
export function NumberTrail({ step, reduced, order }: Frame & { order: number[] }) {
  const pos = board.indexOf(order[step]);
  const x = (pos % 3) * 44,
    y = Math.floor(pos / 3) * 40;
  const cursor = useRef(new Animated.ValueXY({ x, y })).current;
  useEffect(() => {
    if (reduced) {
      cursor.setValue({ x, y });
      return;
    }
    const motion = Animated.timing(cursor, {
      toValue: { x, y },
      duration: 370,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    motion.start();
    return () => motion.stop();
  }, [cursor, reduced, x, y]);
  return (
    <View style={s.grid}>
      {board.map((n) => (
        <View
          key={n}
          style={[s.cell, order.indexOf(n) < step && s.done, n === order[step] && s.active]}
        >
          <Text
            style={{
              fontFamily: font.bodyBold,
              color: n === order[step] ? 'white' : ink,
              fontSize: 17,
            }}
          >
            {n}
          </Text>
        </View>
      ))}
      <Animated.View
        pointerEvents="none"
        style={[s.cursor, { transform: cursor.getTranslateTransform() }]}
      />
    </View>
  );
}

export function VisualSearch({
  step,
  reduced,
  level,
  center,
}: Frame & { level: number; center: boolean }) {
  const codes = [
    [0, 1, 2],
    [4, 5, 6],
    [13, 5, 6],
  ][level] ?? [0, 1, 2];
  return (
    <Reveal key={step} reduced={reduced} style={{ alignItems: 'center', gap: 12 }}>
      {center ? (
        step === 0 ? (
          <View style={s.point} />
        ) : (
          <View style={s.grid}>
            {[2, 2, 0, 1, 1, 2, 2, 1, 2].map((n, i) => (
              <View key={i} style={[s.cell, step === 2 && (i === 2 || i === 4) && s.done]}>
                <SymbolView code={n} color={ink} size={21} withDot={false} />
              </View>
            ))}
          </View>
        )
      ) : (
        <>
          <View style={[s.cell, s.active]}>
            <SymbolView code={codes[1]} color="white" withDot={level === 2} size={30} />
          </View>
          <View style={{ flexDirection: 'row', gap: 9, opacity: step === 0 ? 0 : 1 }}>
            {codes.map((code, i) => (
              <View key={code} style={[s.cell, i === 1 && step === 2 && s.done]}>
                <SymbolView code={code} color={ink} withDot={level === 2} size={30} />
              </View>
            ))}
          </View>
        </>
      )}
    </Reveal>
  );
}

export function GuidedLine({ step, reduced }: Frame) {
  return (
    <Reveal key={step} reduced={reduced} style={{ alignItems: 'center', gap: 7 }}>
      {step === 2 ? (
        <Text style={s.words}>¿Adónde volvió la barca?</Text>
      ) : (
        ['Al encenderse el faro,', 'la barca volvió al puerto.'].map((w, i) => (
          <Text key={w} style={[s.words, i === step && s.done]}>
            {w}
          </Text>
        ))
      )}
    </Reveal>
  );
}
// Keep the first cue anchored so the association is visible even with motion disabled.
export function Association({
  step,
  reduced,
  palace,
  word,
}: Frame & { palace: boolean; word: string }) {
  const arrive = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const target = step === 0 ? 0 : 1;
    if (reduced) {
      arrive.setValue(target);
      return;
    }
    const motion = Animated.timing(arrive, {
      toValue: target,
      duration: 540,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    motion.start();
    return () => motion.stop();
  }, [step, reduced, arrive]);
  const recall = step === 2 && palace;
  return (
    <View style={{ alignItems: 'center', gap: 12 }}>
      <View style={{ width: 152, height: 68, justifyContent: 'center', alignItems: 'center' }}>
        <Animated.View
          style={{
            transform: [
              { translateX: arrive.interpolate({ inputRange: [0, 1], outputRange: [0, -38] }) },
            ],
            backgroundColor: '#FFFCF1',
            padding: 11,
            borderRadius: 18,
          }}
        >
          <Ionicons
            name={palace ? 'home' : 'sunny'}
            size={40}
            color={palace ? '#73569A' : '#D87916'}
          />
        </Animated.View>
        <Animated.View
          style={{
            position: 'absolute',
            right: 7,
            opacity: arrive,
            transform: [
              { translateY: arrive.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
              {
                rotate: arrive.interpolate({ inputRange: [0, 1], outputRange: ['-25deg', '0deg'] }),
              },
            ],
            padding: 11,
            backgroundColor: recall ? '#FFFCF1' : teal,
            borderRadius: 18,
          }}
        >
          <Ionicons
            name={recall ? 'help' : palace ? 'key' : 'boat'}
            size={40}
            color={recall ? teal : '#FFF7D9'}
          />
        </Animated.View>
      </View>
      <Reveal key={step} reduced={reduced}>
        <Text style={s.words}>{word}</Text>
      </Reveal>
    </View>
  );
}

const s = StyleSheet.create({
  words: {
    fontFamily: serif,
    color: ink,
    fontSize: 21,
    lineHeight: 29,
    paddingHorizontal: 5,
    borderRadius: 6,
    textAlign: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, width: 126 },
  cell: {
    width: 38,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#FFFFFFEC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  done: { backgroundColor: '#D7FF79' },
  active: { backgroundColor: teal },
  point: { width: 14, height: 14, borderRadius: 8, backgroundColor: teal },
  cursor: {
    position: 'absolute',
    top: -2,
    left: -2,
    width: 42,
    height: 38,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#317959',
  },
});
