import { PracticeMoment, type Outcome } from './PracticeMoment';
import { useTrail } from '../../store/useTrail';
import { useReaderSettings, useReader } from '../../store/useReaderSettings';
import React, { useState } from 'react';
import { Animated, Platform, Pressable, Text, View } from 'react-native';
import { Icon as Ionicons } from '../ui/Icon';
import { LinearGradient } from 'expo-linear-gradient';
import { Guide, type GuideMood } from './Guide';
import { font, ink, u, Reveal, useReduced } from './ui';
import { useAppearance } from './useAppearance';
import type { MascotKey } from '../ui/MascotChar';

export const voices = {
  focus: ['Focus', 'Atención', 'Si pierdes el hilo, vuelve al último elemento que reconociste.'],
  calm: [
    'Calm',
    'Concentración',
    'Haz una pausa al final de cada idea. Intenta decirla con tus palabras.',
  ],
  swift: [
    'Swift',
    'Ritmo',
    'Si dejas de entender, baja un paso. Antes de acelerar, intenta resumir la idea.',
  ],
  memo: ['Memo', 'Memoria', 'Convierte las palabras en imágenes y enlázalas en una escena.'],
  joy: ['Joy', 'Comprensión', 'Pregúntate qué cambió y qué frase lo demuestra.'],
  loci: [
    'Loci',
    'Memoria espacial',
    'Imagina un recorrido conocido. Coloca una imagen llamativa en cada parada.',
  ],
  boss: ['Boss', 'Estrategia', 'Divide el reto en pasos y comprueba cada condición por separado.'],
};
export function Coach({
  name,
  message,
  extra,
  mood = 'idle',
  result,
}: {
  name: MascotKey;
  message: string;
  extra?: string;
  mood?: GuideMood;
  result?: Outcome;
}) {
  const { accent, tint } = useAppearance();
  const reduced = useReduced();
  const [more, set] = useState(false);
  const [who, skill, tip] = voices[name];
  const dialogue = (
    <Pressable
      onPress={() => set(!more)}
      accessibilityRole="button"
      accessibilityState={{ expanded: more }}
      accessibilityHint="Alterna entre la indicación y un consejo"
      style={({ pressed }) => [
        u.row,
        {
          paddingVertical: 11,
          paddingHorizontal: 12,
          borderRadius: 21,
          overflow: 'hidden',
          backgroundColor: tint,
          opacity: pressed ? 0.76 : 1,
        },
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        style={{ position: 'absolute', top: 0, bottom: 0, right: 0, left: 0 }}
        colors={['#FFFFFFA8', tint]}
        start={{ x: 1, y: 0.3 }}
        end={{ x: 0, y: 0.8 }}
      />
      {!result && <Guide name={name} mood={more ? 'think' : mood} size={56} />}
      <View style={{ flex: 1, gap: 3 }}>
        <View style={u.between}>
          <Text style={{ color: accent, fontFamily: font.bodyBold, fontSize: 13, flex: 1 }}>
            {who} · {skill}
          </Text>
          <Ionicons name={more ? 'arrow-undo-outline' : 'bulb-outline'} size={18} color={accent} />
        </View>
        <Reveal reduced={reduced} key={String(more)}>
          <Text style={[u.note, { color: ink, fontSize: 15 }]}>
            {more ? (extra ?? tip) : message}
          </Text>
        </Reveal>
      </View>
    </Pressable>
  );
  return result ? (
    <PracticeMoment name={name} mood={more ? 'think' : mood} outcome={result}>
      {dialogue}
    </PracticeMoment>
  ) : (
    dialogue
  );
}

export function Selection({
  index,
  count,
  children,
}: {
  index: number;
  count: number;
  children: React.ReactNode;
}) {
  const reduced = useReduced();
  const { tint } = useAppearance();
  const [width, measure] = useState(0);
  const value = React.useRef(new Animated.Value(index)).current;
  React.useEffect(() => {
    if (reduced) {
      value.setValue(index);
      return;
    }
    Animated.spring(value, {
      toValue: index,
      stiffness: 675,
      damping: 52,
      mass: 1,
      overshootClamping: true,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [value, reduced, index]);
  const offset = React.useMemo(
    () => Animated.multiply(value, width / count),
    [count, value, width],
  );
  return (
    <View style={{ borderRadius: 18, backgroundColor: tint, padding: 4 }}>
      <View onLayout={(e) => measure(e.nativeEvent.layout.width)} style={{ flexDirection: 'row' }}>
        {width > 0 && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: 0,
              width: width / count,
              borderRadius: 14,
              backgroundColor: '#FFFEFA',
              transform: [{ translateX: offset }],
            }}
          />
        )}
        {children}
      </View>
    </View>
  );
}

export function Segment({
  values,
  selected,
  onChange,
}: {
  values: string[];
  selected: number;
  onChange: (i: number) => void;
}) {
  const { accent, tint } = useAppearance();
  return (
    <Selection index={selected} count={values.length}>
      {values.map((name, i) => (
        <Pressable
          key={name}
          accessibilityRole="button"
          accessibilityState={{ selected: i === selected }}
          onPress={() => {
            if (i !== selected) onChange(i);
          }}
          style={({ pressed }) => ({
            flex: 1,
            minHeight: 44,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 3,
            borderRadius: 13,
            backgroundColor: pressed ? tint : 'transparent',
          })}
        >
          <Text
            style={{
              fontFamily: font.bodyBold,
              color: selected === i ? accent : ink,
              fontSize: 14,
              textAlign: 'center',
            }}
          >
            {name}
          </Text>
        </Pressable>
      ))}
    </Selection>
  );
}

export function useLevel(id: string) {
  const owner = useTrail((s) => s.owner) ?? 'guest';
  const save = useReaderSettings((s) => s.save);
  const levels = useReader().levels ?? {};
  const level = levels[id] ?? 0;
  return [level, (next: number) => save(owner, { levels: { ...levels, [id]: next } })] as const;
}
