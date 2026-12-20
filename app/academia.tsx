import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { academyLessons } from '../constants/lessons';
import { useShallow } from 'zustand/react/shallow';
import { useAcademy, useAcademyStorage } from '../store/useAcademy';
import { useTrail } from '../store/useTrail';
import { SaveLesson, VideoLesson } from '../components/quests/VideoLesson';
import { Practice } from '../components/quests/Practice';
import { Link, font, ink, u } from '../components/quests/ui';
import { useAppearance } from '../components/quests/useAppearance';

export default function Academy() {
  const owner = useTrail((s) => s.owner);
  const favorites = useAcademy(
    useShallow((s) =>
      academyLessons.filter(({ lesson }) => owner && s.readers[owner]?.[lesson.src]?.favorite),
    ),
  );
  const unavailable = useAcademyStorage((s) => s.unavailable);
  const [onlySaved, filter] = useState(false);
  const [active, practice] = useState<string>();
  const [watching, watch] = useState<string>();
  // Removing the bookmark from the player must not unmount a video in progress.
  const visible = onlySaved
    ? academyLessons.filter((item) => favorites.includes(item) || item.lesson.src === watching)
    : academyLessons;
  const { accent, paper, tint } = useAppearance();
  const wide = useWindowDimensions().width >= 1060;
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/libros'));
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <ScrollView
        contentContainerStyle={{
          width: '100%',
          maxWidth: wide ? 1220 : 680,
          alignSelf: 'center',
          paddingHorizontal: wide ? 32 : 18,
          paddingVertical: wide ? 36 : 12,
          gap: 12,
        }}
      >
        <View style={{ alignSelf: 'flex-start' }}>
          <Link icon="arrow-back" label="Biblioteca" run={goBack} />
        </View>
        <Text accessibilityRole="header" style={[u.h1, wide && { fontSize: 47, lineHeight: 52 }]}>
          Academia
        </Text>
        <Text style={u.body}>Mira una clase breve y practica a tu ritmo.</Text>
        <View
          style={[
            u.row,
            {
              gap: 4,
              padding: 4,
              borderRadius: 16,
              backgroundColor: tint,
              width: '100%',
              maxWidth: 370,
            },
          ]}
        >
          {[false, true].map((saved) => {
            const selected = saved === onlySaved;
            return (
              <Pressable
                key={String(saved)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => filter(saved)}
                style={({ pressed }) => [
                  u.row,
                  {
                    flex: 1,
                    minHeight: 44,
                    justifyContent: 'center',
                    borderRadius: 13,
                    backgroundColor: selected ? accent : 'transparent',
                    opacity: pressed ? 0.76 : 1,
                  },
                ]}
              >
                {saved && (
                  <Ionicons name="bookmark-outline" size={16} color={selected ? 'white' : ink} />
                )}
                <Text
                  style={{
                    fontFamily: font.bodyBold,
                    fontSize: 14,
                    color: selected ? 'white' : ink,
                  }}
                >
                  {saved ? 'Favoritas · ' + favorites.length : 'Todas'}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={{ gap: wide ? 22 : 8, flexDirection: wide ? 'row' : 'column' }}>
          {visible.map(({ lesson, exercise, skill }) => {
            const start = () => practice(exercise);
            return (
              <View key={lesson.src} style={[{ gap: 4 }, wide && { flex: 1, maxWidth: 380 }]}>
                <View style={u.between}>
                  <Text style={[u.label, { color: accent }]}>{skill}</Text>
                  <SaveLesson lesson={lesson} />
                </View>
                <VideoLesson
                  featured
                  shelf
                  lesson={lesson}
                  run={start}
                  onVisibilityChange={(open) => watch(open ? lesson.src : undefined)}
                />
                {wide && (
                  <Text style={[u.note, { flexGrow: 1, paddingTop: 10 }]}>{lesson.goal}</Text>
                )}
                <View style={{ alignSelf: 'flex-start' }}>
                  <Link
                    icon="arrow-forward-circle-outline"
                    label={'Practicar ' + skill.toLowerCase()}
                    run={start}
                  />
                </View>
              </View>
            );
          })}
        </View>
        {onlySaved && !visible.length && (
          <View style={{ gap: 8, alignItems: 'center', paddingVertical: 36 }}>
            <Ionicons name="bookmark-outline" size={33} color={accent} />
            <Text style={u.h2}>Tus favoritas</Text>
            <Text style={[u.note, { textAlign: 'center' }]}>
              Pulsa el marcador de una clase para guardarla aquí.
            </Text>
            <Link label="Ver todas las clases" run={() => filter(false)} />
          </View>
        )}
        {unavailable ? (
          <Text accessibilityRole="alert" style={u.note}>
            No se pudieron guardar tus cambios en este dispositivo.
          </Text>
        ) : (
          <Text style={u.note}>
            Al entrar se sincronizan tus favoritas y el punto de reproducción. Puedes pausarlo en tu perfil.
          </Text>
        )}
      </ScrollView>
      {active && (
        <Practice
          initial={active}
          origin="Academia"
          lessonSpan={active === 'rhythm' ? 2 : undefined}
          onClose={() => practice(undefined)}
        />
      )}
    </SafeAreaView>
  );
}
