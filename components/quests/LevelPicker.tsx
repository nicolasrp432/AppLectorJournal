import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon } from '../ui/Icon';
import { levelNames } from '../../lib/levels';
import { font, ink, u } from './ui';
import { useAppearance } from './useAppearance';

// Six steps, one glance: which ones are done, which one is chosen, and what it asks for.
export function LevelPicker({
  level,
  best = 0,
  note,
  onChange,
}: {
  level: number;
  best?: number;
  note: string;
  onChange: (level: number) => void;
}) {
  const { accent, tint } = useAppearance();
  return (
    <View style={{ gap: 9 }}>
      <View style={{ flexDirection: 'row', gap: 5 }}>
        {levelNames.map((name, i) => {
          const n = i + 1;
          const on = n === level;
          const done = n <= best;
          return (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={'Nivel ' + n + ', ' + name + (done ? ', superado' : '')}
              accessibilityState={{ selected: on }}
              onPress={() => onChange(n)}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 54,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
                backgroundColor: on ? accent : tint,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Text style={{ fontFamily: font.bodyBold, fontSize: 18, color: on ? 'white' : ink }}>
                {n}
              </Text>
              {done ? (
                <Icon name="checkmark" size={13} color={on ? 'white' : accent} />
              ) : (
                <View
                  style={{
                    width: 5,
                    height: 5,
                    borderRadius: 3,
                    marginVertical: 4,
                    backgroundColor: on ? '#FFFFFF80' : '#122F2930',
                  }}
                />
              )}
            </Pressable>
          );
        })}
      </View>
      <Text style={u.note} accessibilityLiveRegion="polite">
        <Text style={{ fontFamily: font.bodyBold, color: ink }}>{levelNames[level - 1]}. </Text>
        {note}
      </Text>
    </View>
  );
}
