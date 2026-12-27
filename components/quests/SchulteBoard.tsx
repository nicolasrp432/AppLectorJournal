import React from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Icon as Ionicons } from '../ui/Icon';
import { font, ink } from './ui';
import { useAppearance } from './useAppearance';

export function SchulteBoard({
  size,
  cells,
  order,
  count,
  miss,
  touch,
}: {
  size: number;
  cells: number[];
  order: number[];
  count: number;
  miss?: number;
  touch: (n: number) => void;
}) {
  const { accent, tint } = useAppearance();
  const { height } = useWindowDimensions();
  return (
    <View
      style={{
        gap: 4,
        width: '100%',
        maxWidth: Math.min(480, Math.max(size * 48, height - 296)),
        alignSelf: 'center',
      }}
    >
      {Array.from({ length: size }, (_, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 4 }}>
          {cells.slice(i * size, (i + 1) * size).map((n) => {
            const done = order.indexOf(n) < count;
            const wrong = n === miss;
            return (
              <Pressable
                key={n}
                accessibilityRole="button"
                accessibilityLabel={String(n)}
                disabled={done}
                accessibilityState={{ disabled: done }}
                onPress={() => touch(n)}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: 44,
                  aspectRatio: 1,
                  borderRadius: size >= 5 ? 11 : 17,
                  justifyContent: 'center',
                  alignItems: 'center',
                  backgroundColor: done ? tint : wrong ? '#FCE6DB' : pressed ? accent : '#FFFEFA',
                  borderWidth: 1,
                  borderColor: wrong ? '#A64622' : done ? 'transparent' : '#D4DBD1',
                })}
              >
                {({ pressed }) =>
                  done ? (
                    <Ionicons name="checkmark" size={21} color={accent} />
                  ) : (
                    <Text
                      style={{
                        fontFamily: font.bodyBold,
                        color: pressed ? 'white' : wrong ? '#A64622' : ink,
                        fontSize: size >= 5 ? 20 : 26,
                      }}
                    >
                      {n}
                    </Text>
                  )
                }
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
