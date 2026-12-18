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
import { worldThemes } from './worldKit';
import { LessonFilm } from './LessonFilm';
import { Button, Link, ink, u, useReduced } from './ui';

type Props = { lesson: Lesson; featured?: boolean; run: () => void };
const cream = '#FBF5E8';

export function VideoLesson({ lesson, featured, run }: Props) {
  const [open, show] = useState(false);
  const { width, height } = useWindowDimensions();
  const compact = width >= 600 && height < 815;
  const wide = width >= 980;
  const reduced = useReduced();
  const playable = Platform.OS === 'web' || lesson.src.startsWith('https://');
  const duration = lessonTime(lesson.seconds);
  const label = playable ? 'Ver clase' : 'Leer clase';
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
              width: wide ? '49%' : '100%',
              borderRadius: 19,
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
              width: '35%',
              overflow: 'hidden',
              alignSelf: 'stretch',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Image
              source={worldThemes[2].art}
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
                width: wide ? 60 : 46,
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
              paddingVertical: 14,
              minHeight: wide ? 156 : 108,
              justifyContent: 'center',
              gap: wide ? 7 : 4,
            }}
          >
            <Text style={u.label}>{playable ? 'Clase · ' + duration : 'Clase breve'}</Text>
            <Text
              style={[
                u.h2,
                wide
                  ? { fontSize: 32, lineHeight: 37 }
                  : width < 400 && { fontSize: 21, lineHeight: 25 },
              ]}
            >
              {lesson.title}
            </Text>
            <Text style={u.note}>
              Con {lesson.guide}
              {lesson.demo && playable ? ' · Sin sonido' : ''}
            </Text>
          </View>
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
                <Text style={[u.label, { flexShrink: 1 }]}>
                  {lesson.guide} · {lesson.demo ? 'Clase de prueba' : 'Clase'}
                  {playable ? ' · ' + duration : ''}
                </Text>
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
                <LessonBody lesson={lesson} playable={playable} />
              </ScrollView>
              <View style={{ padding: 16, borderTopWidth: 1, borderColor: '#E8E3D8' }}>
                <Button
                  label={featured ? 'Practicar con dos palabras' : 'Empezar el reto'}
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
