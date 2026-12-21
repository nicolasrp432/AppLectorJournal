import { COLORS } from '../../constants/colors';
import React, { useState } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { asLocalDate, type activityReport, type DayCounts } from '../../lib/activity';
import { Guide } from './Guide';
import { useAppearance } from './useAppearance';
import { font, ink, u, useReduced } from './ui';

// A rolling week shows the most recent practice even on Monday. Empty days
// have no fill, so a first visit never looks like a fictional training history.
export function WeekChart({
  report,
  detail,
}: {
  report: ReturnType<typeof activityReport>;
  detail: (counts?: DayCounts) => string;
}) {
  const reduced = useReduced();
  const grow = React.useRef(new Animated.Value(reduced ? 1 : 0)).current;
  React.useEffect(() => {
    if (reduced) {
      grow.setValue(1);
      return;
    }
    const rise = Animated.timing(grow, {
      toValue: 1,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
      isInteraction: false,
    });
    rise.start();
    return () => rise.stop();
  }, [grow, reduced]);
  const [picked, pick] = useState<number>();
  const { accent } = useAppearance();
  const week = Array.from({ length: 7 }, (_, i) => report.today - 6 + i);
  const values = week.map((day) => report.days.get(day)?.total ?? 0);
  const total = values.reduce((sum, n) => sum + n, 0);
  const peak = Math.max(1, ...values);
  const selected = picked !== undefined && week.includes(picked) ? picked : report.today;
  return (
    <View style={[u.card, { gap: 10 }]}>
      <View style={u.between}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={u.note}>Últimos 7 días</Text>
          <Text style={u.h2} accessibilityRole="header">
            {total + (total === 1 ? ' sesión' : ' sesiones')}
          </Text>
        </View>
        <Guide name="joy" size={62} mood={total ? 'success' : 'idle'} interactive />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {week.map((day, i) => {
          const value = values[i],
            active = day === selected;
          return (
            <Pressable
              key={day}
              accessibilityRole="button"
              onPress={() => pick(day)}
              accessibilityLabel={
                asLocalDate(day).toLocaleDateString('es-ES', { dateStyle: 'full' }) +
                ', ' +
                value +
                (value === 1 ? ' sesión' : ' sesiones')
              }
              accessibilityState={{ selected: active }}
              style={({ pressed }) => ({
                flex: 1,
                gap: 5,
                alignItems: 'center',
                opacity: pressed ? 0.65 : 1,
              })}
            >
              <Text style={[u.note, { color: active ? accent : '#536960', fontFamily: font.body }]}>
                {value}
              </Text>
              <View
                style={{
                  height: 76,
                  width: '68%',
                  maxWidth: 36,
                  justifyContent: 'flex-end',
                  backgroundColor: '#F2F4F0',
                  borderRadius: 12,
                  overflow: 'hidden',
                  borderWidth: active ? 1.5 : 0,
                  borderColor: accent,
                }}
              >
                {value > 0 && (
                  <Animated.View
                    style={{
                      height: grow.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0%', `${(value / peak) * 100}%`],
                      }),
                    }}
                  >
                    <LinearGradient
                      colors={active ? [COLORS.readerLime, '#4FAC77'] : ['#A8E3C6', '#399573']}
                      style={{ flex: 1, borderRadius: 10 }}
                    />
                  </Animated.View>
                )}
              </View>
              <Text
                style={[
                  u.note,
                  {
                    fontFamily: active ? font.bodyBold : font.bodyLight,
                    color: active ? accent : ink,
                  },
                ]}
              >
                {day === report.today ? 'Hoy' : 'LMXJVSD'[(asLocalDate(day).getDay() + 6) % 7]}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text accessibilityLiveRegion="polite" style={[u.note, { fontSize: 13 }]}>
        {asLocalDate(selected).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} ·{' '}
        {detail(report.days.get(selected))}
      </Text>
    </View>
  );
}
