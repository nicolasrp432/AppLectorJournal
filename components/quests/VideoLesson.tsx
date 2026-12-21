import React, { useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { type Lesson, lessonTime } from '../../constants/lessons';
import { useAcademy, useAcademyStorage } from '../../store/useAcademy';
import { useTrail } from '../../store/useTrail';
import { worldThemes } from './worldKit';
import { LessonFilm } from './LessonFilm';
import { Button, Link, ink, u, useReduced } from './ui';

type Props = {
  lesson: Lesson;
  featured?: boolean;
  shelf?: boolean;
  run: () => void;
  onVisibilityChange?: (visible: boolean) => void;
};
const cream = '#FBF5E8';

export function SaveLesson({ lesson }: { lesson: Lesson }) {
  const owner = useTrail((s) => s.owner);
  const disabled = !useAcademyStorage((s) => s.ready) || !owner;
  const favorite = useAcademy((s) => (owner ? !!s.readers[owner]?.[lesson.src]?.favorite : false));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        (favorite ? 'Quitar de favoritas' : 'Añadir a favoritas') + ' · ' + lesson.title
      }
      accessibilityState={{ selected: favorite, disabled }}
      disabled={disabled}
      onPress={() => owner && useAcademy.getState().toggle(owner, lesson)}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? '#EADECA' : favorite ? '#FAE6BF' : 'transparent',
      })}
    >
      <Ionicons
        name={favorite ? 'bookmark' : 'bookmark-outline'}
        size={21}
        color={favorite ? '#884116' : ink}
      />
    </Pressable>
  );
}

export function VideoLesson({ lesson, featured, shelf, run, onVisibilityChange }: Props) {
  const owner = useTrail((s) => s.owner);
  const second = useAcademy((s) => (owner ? (s.readers[owner]?.[lesson.src]?.second ?? 0) : 0));
  const [open, setOpen] = useState(false);
  const show = (visible: boolean) => {
    setOpen(visible);
    onVisibilityChange?.(visible);
  };
  const { width, height } = useWindowDimensions();
  const compact = width >= 600 && height < 815;
  const wide = width >= 980 && !shelf;
  const reduced = useReduced();
  const playable = Platform.OS === 'web' || lesson.src.startsWith('https://');
  const duration = lessonTime(lesson.seconds);
  const label = !playable
    ? 'Leer clase'
    : second >= lesson.seconds
      ? 'Repetir clase'
      : second
        ? 'Reanudar desde ' + lessonTime(second)
        : 'Ver clase';
  const close = () => show(false);
  return (
    <>
      {featured ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label + ' · ' + lesson.title + ' · ' + duration}
          onPress={() => show(true)}
          style={({ pressed }) => [
            u.row,
            {
              gap: 0,
              width: '100%',
              borderRadius: 22,
              overflow: 'hidden',
              backgroundColor: cream,
              borderWidth: 1,
              borderColor: '#E8DCC8',
              opacity: pressed ? 0.83 : 1,
            },
          ]}
        >
          <View
            style={{
              width: wide ? '35%' : '26%',
              overflow: 'hidden',
              alignSelf: 'stretch',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Image
              source={worldThemes[lesson.artWorld].art}
              style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
              resizeMode="cover"
            />
            <LinearGradient
              colors={['#FBF5E800', cream]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ position: 'absolute', top: 0, bottom: 0, right: -1, width: '38%' }}
            />
            <View
              style={{
                backgroundColor: ink,
                borderWidth: 2,
                borderColor: cream,
                borderRadius: 34,
                width: wide ? 48 : 42,
                aspectRatio: 1,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: '12%',
              }}
            >
              <Ionicons
                name={playable ? 'play' : 'book-outline'}
                size={wide ? 26 : 20}
                color={cream}
              />
            </View>
          </View>
          <View
            style={{
              flex: 1,
              paddingHorizontal: 9,
              paddingVertical: wide ? 14 : 8,
              minHeight: wide ? 108 : 66,
              justifyContent: 'center',
              gap: 3,
            }}
          >
            <Text style={[u.label, !wide && { letterSpacing: 0.6, fontSize: 10 }]}>
              {!playable
                ? 'Clase breve'
                : second >= lesson.seconds
                  ? 'Vista · ' + duration
                  : second
                    ? 'Seguir · ' + lessonTime(second)
                    : 'Clase · ' + duration}
              {!wide && lesson.silent && playable ? ' · Sin sonido' : ''}
            </Text>
            <Text
              style={[
                u.h2,
                wide
                  ? { fontSize: 22, lineHeight: 26 }
                  : { fontSize: 17, lineHeight: 22, letterSpacing: -0.3 },
              ]}
            >
              {lesson.title}
            </Text>
            {wide && (
              <Text style={u.note}>
                Con {lesson.guide}
                {lesson.silent && playable ? ' · Sin sonido' : ''}
              </Text>
            )}
          </View>
          {playable && second > 0 && (
            <View
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: 4,
                backgroundColor: '#DFE4D9',
              }}
            >
              <View
                style={{
                  backgroundColor: ink,
                  width: (Math.min(1, second / lesson.seconds) * 100 + '%') as `${number}%`,
                  height: '100%',
                }}
              />
            </View>
          )}
        </Pressable>
      ) : (
        <Link
          run={() => show(true)}
          icon={playable ? 'play-circle-outline' : 'book-outline'}
          label={label + ' · ' + lesson.title + (playable ? ' · ' + duration : '')}
        />
      )}
      {open && (
        <Modal transparent visible animationType={reduced ? 'none' : 'fade'} onRequestClose={close}>
          <SafeAreaView
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#0D251F99',
            }}
          >
            <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} />
            <View
              style={{
                backgroundColor: '#FFFCF5',
                width: '100%',
                maxWidth: compact ? 612 : 730,
                maxHeight: '95%',
                borderRadius: 24,
                overflow: 'hidden',
              }}
            >
              <View
                style={[
                  u.between,
                  { paddingLeft: 20, paddingRight: 10, paddingTop: 8, paddingBottom: 6 },
                ]}
              >
                <Text style={[u.label, { flex: 1 }]}>
                  {lesson.guide} · {lesson.demo ? 'Clase de prueba' : 'Clase'}
                  {playable ? ' · ' + duration : ''}
                  {lesson.silent && playable ? ' · Sin sonido' : ''}
                </Text>
                <SaveLesson lesson={lesson} />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar clase"
                  onPress={close}
                  style={({ pressed }) => ({
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: pressed ? '#EADECA' : '#F3EEE3',
                  })}
                >
                  <Ionicons name="close" size={23} color={ink} />
                </Pressable>
              </View>
              <ScrollView
                contentContainerStyle={{
                  paddingHorizontal: width < 600 ? 16 : 22,
                  paddingBottom: 12,
                  gap: 12,
                }}
              >
                <Text
                  accessibilityRole="header"
                  style={[u.h1, width < 600 && { fontSize: 31, lineHeight: 36 }]}
                >
                  {lesson.title}
                </Text>
                {!compact && lesson.goal && <Text style={u.body}>{lesson.goal}</Text>}
                <LessonBody key={owner + '|' + lesson.src} lesson={lesson} playable={playable} />
              </ScrollView>
              <View style={{ padding: 16, borderTopWidth: 1, borderColor: '#E8E3D8' }}>
                <Button
                  label="Pruébalo ahora"
                  run={() => {
                    close();
                    run();
                  }}
                />
              </View>
            </View>
          </SafeAreaView>
        </Modal>
      )}
    </>
  );
}

function LessonBody({ lesson, playable }: { lesson: Lesson; playable: boolean }) {
  const [failed, fail] = useState(false);
  const [reading, read] = useState(false);
  return (
    <>
      {failed ? (
        <Text accessibilityRole="alert" style={u.note}>
          El vídeo no se pudo cargar. Puedes leer la clase aquí.
        </Text>
      ) : (
        <LessonFilm lesson={lesson} onFail={() => fail(true)} />
      )}
      {playable && !failed && (
        <Link
          label={reading ? 'Ocultar transcripción' : 'Leer transcripción'}
          run={() => read(!reading)}
          icon={reading ? 'chevron-up' : 'document-text-outline'}
        />
      )}
      {(failed || reading) && (
        <Text selectable style={u.body}>
          {lesson.transcript}
        </Text>
      )}
    </>
  );
}
