import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { activityReport, asLocalDate, calendarWindow } from '../../lib/activity';
import { useReader } from '../../store/useReaderSettings';
import { useAppearance } from './useAppearance';
import { font, ink, u } from './ui';

export function Week({ report }: { report: ReturnType<typeof activityReport> }) {
  const { goal } = useReader();
  const { accent, tint } = useAppearance();
  const days = calendarWindow(report.today, 1, 0).weeks[0];
  const count = days.filter((day) => report.days.has(day)).length;
  return (
    <View style={{ gap: 12 }}>
      <View style={u.between}>
        <Text style={[u.body, { fontFamily: font.bodyBold, flex: 1 }]}>
          {count >= goal ? 'Meta cumplida' : 'Esta semana'}
        </Text>
        <Text style={[u.note, { color: accent }]}>
          {count} de {goal} {goal === 1 ? 'día' : 'días'}
        </Text>
      </View>
      <View style={[u.row, { gap: 4, justifyContent: 'space-between' }]}>
        {days.map((day, i) => {
          const done = report.days.has(day),
            today = report.today === day;
          return (
            <View
              key={day}
              accessible
              accessibilityLabel={
                asLocalDate(day).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' }) +
                (done ? ', completado' : today ? ', hoy' : '')
              }
              style={{ alignItems: 'center', gap: 6, flex: 1 }}
            >
              <Text style={[u.note, today && { fontFamily: font.bodyBold, color: ink }]}>
                {'LMXJVSD'[i]}
              </Text>
              <View
                style={{
                  width: '100%',
                  maxWidth: 36,
                  aspectRatio: 1,
                  borderRadius: 24,
                  justifyContent: 'center',
                  alignItems: 'center',
                  backgroundColor: done ? accent : today ? tint : '#F0F0E9',
                  borderWidth: today ? 1.5 : 0,
                  borderColor: accent,
                }}
              >
                {done ? (
                  <Ionicons name="checkmark" size={18} color="white" />
                ) : (
                  <Text
                    style={{
                      color: today ? accent : '#53665C',
                      fontFamily: font.body,
                      fontSize: 13,
                    }}
                  >
                    {asLocalDate(day).getDate()}
                  </Text>
                )}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}
