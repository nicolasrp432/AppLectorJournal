import React, { useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ExtraWorld } from '../../lib/worlds';
import { AIChatbot } from '../ui/AIChatbot';
import { Coach } from './Coach';
import { useAppearance } from './useAppearance';
import { font, ink, Meter, Reveal, u, useReduced } from './ui';
import { worldThemes, type WorldStep, type MapWorld } from './worldKit';
import { coastSteps } from './coastSteps';
import { World2, world2Steps } from './World2';
import { World3, world3Steps } from './World3';
import { World4, world4Steps } from './World4';
import { World6, world6Steps } from './World6';

export const routes: Record<MapWorld, WorldStep[]> = {
  1: coastSteps,
  2: world2Steps,
  3: world3Steps,
  4: world4Steps,
  6: world6Steps,
};
const games = { 2: World2, 3: World3, 4: World4, 6: World6 };
function tutorFor(world: ExtraWorld, item: WorldStep) {
  if (world === 2) return 'reading';
  if (world === 3)
    return /schulte|tabla|invers/i.test(item.title + ' ' + item.skill) ? 'schulte' : 'focus_circle';
  if (world === 4 && /memoria|asoci|parej|recuerdo/i.test(item.skill)) return 'wordspan';
  return 'comprehension';
}

export function WorldStage({
  world,
  step,
  onClose,
  onSuccess,
}: {
  world: ExtraWorld;
  step: number;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const Game = games[world];
  const item = routes[world][step - 1];
  const theme = worldThemes[world];
  const { paper, guest } = useAppearance();
  const { width, height } = useWindowDimensions();
  const desktop = width >= 980 && height > 540;
  const reduced = useReduced();
  const [tutor, show] = useState(false);
  const close = () => (tutor ? show(false) : onClose());
  const guide = <Coach name={item.guide} message={item.goal} mood="read" />;
  const heading = (
    <View style={{ gap: 4 }}>
      <Text style={[u.label, { color: theme.color }]}>
        {item.skill} · {item.minutes} min
      </Text>
      <Text
        accessibilityRole="header"
        style={[u.h1, { fontWeight: '700' }, !desktop && { fontSize: 29, lineHeight: 34 }]}
      >
        {item.title}
      </Text>
    </View>
  );
  return (
    <Modal visible animationType={reduced ? 'none' : 'fade'} onRequestClose={close}>
      <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
        <View
          style={[
            u.between,
            {
              paddingHorizontal: 12,
              minHeight: 56,
              width: '100%',
              maxWidth: 1140,
              alignSelf: 'center',
            },
          ]}
        >
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Salir del reto"
            style={s.control}
          >
            <Ionicons name="close" color={ink} size={26} />
          </Pressable>
          <View style={{ gap: 6, flex: 1, maxWidth: 390 }}>
            <Text style={[u.label, { textAlign: 'center', color: theme.color, letterSpacing: 1 }]}>
              Mundo 0{world} · {step} de 12
            </Text>
            <View style={{ height: 7, flexDirection: 'row' }}>
              <Meter value={step / 12} />
            </View>
          </View>
          <Pressable
            onPress={() => show(true)}
            accessibilityRole="button"
            accessibilityLabel="Abrir tutor"
            style={[u.row, s.control, { gap: 5 }]}
          >
            <Ionicons name="chatbubbles-outline" size={20} color={ink} />
            <Text style={[u.body, { fontFamily: font.bodyBold, fontSize: 14 }]}>Tutor</Text>
          </Pressable>
        </View>
        <View
          style={{
            flex: 1,
            width: '100%',
            maxWidth: 1150,
            alignSelf: 'center',
            flexDirection: 'row',
          }}
        >
          {desktop && (
            <ScrollView
              style={{ width: '39%', flexGrow: 0 }}
              contentContainerStyle={{ paddingHorizontal: 28, paddingVertical: 20, gap: 16 }}
            >
              <Reveal reduced={reduced} style={{ gap: 16 }}>
                <Image
                  accessible={false}
                  source={theme.art}
                  style={{ width: '100%', height: Math.min(height * 0.32, 277), borderRadius: 22 }}
                />
                <Text style={[u.note, { color: theme.color, fontFamily: font.headingBold }]}>
                  {theme.story}
                </Text>
                {heading}
                {guide}
              </Reveal>
            </ScrollView>
          )}
          <ScrollView
            style={{ flex: 1 }}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ flexGrow: 1, paddingBottom: 32 }}
          >
            <Reveal
              reduced={reduced}
              style={{
                maxWidth: 660,
                width: '100%',
                alignSelf: 'center',
                gap: 15,
                paddingTop: desktop ? 22 : 0,
              }}
            >
              {!desktop && (
                <View style={{ gap: 10 }}>
                  <View
                    style={{
                      minHeight: height < 540 ? 65 : 98,
                      paddingVertical: 12,
                      justifyContent: 'center',
                      paddingHorizontal: 20,
                      overflow: 'hidden',
                    }}
                  >
                    <Image
                      source={theme.art}
                      accessible={false}
                      style={[StyleSheet.absoluteFill, { height: '100%', width: '100%' }]}
                    />
                    <LinearGradient
                      style={StyleSheet.absoluteFill}
                      colors={[paper, paper + 'F4', paper + '00']}
                      locations={[0, 0.65, 1]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                    />
                    <View style={{ width: '81%' }}>{heading}</View>
                  </View>
                  <View style={{ paddingHorizontal: 16 }}>{guide}</View>
                </View>
              )}
              <View style={{ paddingHorizontal: width < 360 ? 12 : 20 }}>
                <Game step={step} onSuccess={onSuccess} paused={tutor} />
              </View>
            </Reveal>
          </ScrollView>
        </View>
        {tutor && (
          <Modal visible animationType={reduced ? 'none' : 'slide'} onRequestClose={close}>
            <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
              <AIChatbot
                mode="modal"
                exerciseId={tutorFor(world, item)}
                guest={guest}
                onClose={close}
              />
            </SafeAreaView>
          </Modal>
        )}
      </SafeAreaView>
    </Modal>
  );
}
const s = StyleSheet.create({
  control: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 5,
  },
});
