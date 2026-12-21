import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useReader } from '../../store/useReaderSettings';
import { calendarDay } from '../../lib/activity';
import {
  delayedRecall,
  overview,
  progress,
  season,
  schedule,
  type SerialWorld,
} from '../../lib/serials';
import { font, u, useNow } from './ui';
import { useAppearance } from './useAppearance';

export function openSeries(world: SerialWorld) {
  router.push({ pathname: '/historias', params: { mundo: String(world) } });
}
export function SerialLink({ world, compact = false }: { world: SerialWorld; compact?: boolean }) {
  const { journal } = useReader();
  const { accent, tint } = useAppearance();
  const day = calendarDay(useNow());
  const { completed, nextLab } = progress(season(journal, world));
  const due = schedule(journal, world).some((q) => q.day <= day);
  const title = due ? 'Repasar' : nextLab ? 'Dominio' : 'Historias';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        'Historias del mundo ' +
        world +
        ', ' +
        completed +
        ' de 8 episodios' +
        (due ? ', repaso disponible' : nextLab ? ', reto de dominio' : '')
      }
      onPress={() => openSeries(world)}
      style={({ pressed }) => ({
        minHeight: 44,
        justifyContent: 'center',
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View
        style={[
          u.row,
          {
            gap: 5,
            backgroundColor: tint,
            borderRadius: 18,
            paddingVertical: 7,
            paddingHorizontal: compact ? 7 : 10,
          },
        ]}
      >
        <Ionicons
          name={due ? 'refresh' : nextLab ? 'ribbon-outline' : 'book-outline'}
          size={16}
          color={accent}
        />
        <Text style={{ fontFamily: font.bodyBold, color: accent, fontSize: 13 }}>
          {title}
          {!compact && completed && !due && !nextLab ? ' · ' + completed + '/8' : ''}
        </Text>
        {!compact && <Ionicons name="chevron-forward" size={14} color={accent} />}
      </View>
    </Pressable>
  );
}
export function SerialSummary({ practice = false }: { practice?: boolean }) {
  const { journal, mapWorld } = useReader();
  const { accent, tint } = useAppearance();
  const day = calendarDay(useNow());
  const { completed, seals, reviews, due, queue } = overview(journal, day);
  if (practice && !due) return null;
  const { solo, checked } = delayedRecall(journal);
  const target = due ? queue[0].world : (mapWorld ?? 1);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => openSeries(target)}
      style={({ pressed }) => [
        u.row,
        {
          gap: 12,
          borderRadius: 18,
          backgroundColor: tint,
          padding: 16,
          opacity: pressed ? 0.72 : 1,
        },
      ]}
    >
      <Ionicons name={due ? 'refresh-circle-outline' : 'book-outline'} size={25} color={accent} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[u.body, { fontFamily: font.bodyBold }]}>
          {practice ? 'Repasa una historia' : 'Historias · ' + completed + '/48'}
        </Text>
        <Text style={u.note}>
          {practice
            ? 'Mundo 0' + target + ' · Recupera lo que leíste sin mirar.'
            : seals +
              ' de 24 sellos · ' +
              reviews +
              (reviews === 1 ? ' repaso' : ' repasos') +
              (due ? ' · Repasar hoy' : '')}
        </Text>
        {!practice && checked > 0 && (
          <Text style={u.note}>
            Últimos repasos · {solo}/{checked} aciertos sin releer
          </Text>
        )}
      </View>
      <Ionicons name="chevron-forward" size={20} color={accent} />
    </Pressable>
  );
}
