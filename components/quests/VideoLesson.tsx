import React, { useState } from 'react';
import {
  Linking,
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
import { Icon as Ionicons } from '../ui/Icon';
import { type Lesson, lessonTime } from '../../constants/lessons';
import { useAcademy, useAcademyStorage } from '../../store/useAcademy';
import { useTrail } from '../../store/useTrail';
import { FilmCard } from './FilmCard';
import { LessonFilm } from './LessonFilm';
import { Button, Link, ink, u, useReduced } from './ui';

type Props = {
  lesson: Lesson;
  // Without it, closing the film leaves the reader where they were.
  run?: () => void;
  // Replaces the title where the screen already says what it is about.
  label?: string;
  // The player takes one line. It does so by itself once the film has been started.
  small?: boolean;
  onVisibilityChange?: (visible: boolean) => void;
};

export function SaveLesson({ lesson, light = false }: { lesson: Lesson; light?: boolean }) {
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
        backgroundColor: light
          ? pressed
            ? '#FFFFFF2E'
            : '#FFFFFF14'
          : pressed
            ? '#E4EADB'
            : 'transparent',
      })}
    >
      <Ionicons
        name={favorite ? 'bookmark' : 'bookmark-outline'}
        size={21}
        color={light ? 'white' : ink}
      />
    </Pressable>
  );
}

export function VideoLesson({ lesson, run, label, small, onVisibilityChange }: Props) {
  const owner = useTrail((s) => s.owner);
  const second = useAcademy((s) => (owner ? (s.readers[owner]?.[lesson.src]?.second ?? 0) : 0));
  const [open, setOpen] = useState(false);
  const show = (visible: boolean) => {
    setOpen(visible);
    onVisibilityChange?.(visible);
  };
  const { width, height } = useWindowDimensions();
  const compact = width >= 600 && height < 815;
  const reduced = useReduced();
  const playable = Platform.OS === 'web' || lesson.src.startsWith('https://');
  const duration = lessonTime(lesson.seconds);
  const close = () => show(false);
  return (
    <>
      {playable ? (
        <FilmCard
          lesson={lesson}
          label={label ?? lesson.title}
          second={second}
          small={small ?? second > 0}
          run={() => show(true)}
        />
      ) : (
        <Link
          run={() => show(true)}
          icon="book-outline"
          label={label ?? 'Leer clase · ' + lesson.title}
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
                </Text>
                {/* Only the Academy has a shelf to keep it on. */}
                {lesson.slug && <SaveLesson lesson={lesson} />}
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
                  label={run ? 'Pruébalo ahora' : 'Volver al ejercicio'}
                  run={() => {
                    close();
                    run?.();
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
        <LessonFilm lesson={lesson} onFail={() => fail(true)} auto />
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
      {/* Academy lessons list theirs in the lesson room. */}
      {!lesson.slug &&
        lesson.sources?.map(({ label, url }) => (
          <Link
            key={url}
            icon="link-outline"
            label={'Fuente · ' + label}
            run={() => void Linking.openURL(url).catch(() => {})}
          />
        ))}
    </>
  );
}
