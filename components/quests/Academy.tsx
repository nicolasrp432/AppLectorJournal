import { CoachLink } from './CoachLink';
import React, { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Icon } from '../ui/Icon';
import type { MascotKey } from '../ui/MascotChar';
import { academyLessons, lessonTime } from '../../constants/lessons';
import { moduleTones, type ModuleId } from '../../constants/course';
import { useAcademyStorage } from '../../store/useAcademy';
import { Guide } from './Guide';
import { LessonThumb, plate } from './LessonThumb';
import { Link, Meter, Reveal, font, ink, sub, u, useReduced } from './ui';
import { useAppearance } from './useAppearance';
import { useCourse } from './useCourse';

type Item = (typeof academyLessons)[number];
type Course = ReturnType<typeof useCourse>;
export const openLesson = (slug: string) =>
  router.push({ pathname: '/clase/[id]', params: { id: slug } });

function NextLesson({ course, wide }: { course: Course; wide: boolean }) {
  const { width } = useWindowDimensions();
  const item = course.next ?? academyLessons[0];
  const { lesson, module, slug } = item;
  const tone = moduleTones[module];
  const second = course.next ? course.second(lesson.src) : 0;
  const action = !course.next
    ? 'Repasar el curso'
    : second
      ? 'Seguir desde ' + lessonTime(second)
      : 'Ver clase';
  const art = plate(lesson, true);
  const size = wide ? (art ? 150 : 270) : Math.min(158, width < 360 ? 92 : width * 0.38);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${action} · ${lesson.title} · ${lessonTime(lesson.seconds)}`}
      onPress={() => openLesson(slug)}
      style={({ pressed }) => ({
        borderRadius: 32,
        overflow: 'hidden',
        backgroundColor: tone.deep,
        minHeight: wide ? 380 : art ? 350 : 306,
        justifyContent: 'flex-end',
        padding: wide ? 44 : 22,
        opacity: pressed ? 0.93 : 1,
      })}
    >
      <LinearGradient
        colors={[tone.deep, tone.glow]}
        start={{ x: 0.1, y: 0.7 }}
        end={{ x: 1, y: 0 }}
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
      />
      {art && (
        <>
          <Image
            source={art}
            accessible={false}
            resizeMode="cover"
            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
          />
          <LinearGradient
            colors={[tone.deep + 'F5', tone.deep + (wide ? 'B8' : 'D1'), tone.deep + '00']}
            locations={wide ? [0, 0.45, 0.85] : [0, 0.52, 0.94]}
            start={wide ? { x: 0, y: 0.6 } : { x: 0, y: 1 }}
            end={wide ? { x: 0.95, y: 0.4 } : { x: 0, y: 0 }}
            style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
          />
        </>
      )}
      {(wide || !art) && (
        <View
          style={{
            position: 'absolute',
            right: wide ? (art ? 44 : 90) : -4,
            ...(art ? { bottom: 26 } : { top: wide ? 42 : 14 }),
          }}
        >
          <Guide name={lesson.guide.toLowerCase() as MascotKey} size={size} />
        </View>
      )}
      <View style={{ gap: wide ? 10 : 7, maxWidth: wide ? 540 : undefined }}>
        <Text style={{ color: tone.accent, fontFamily: font.bodyBold, fontSize: 14 }}>
          {!course.next
            ? 'Curso completado'
            : second
              ? 'Sigue donde lo dejaste'
              : course.seen
                ? 'Tu siguiente clase'
                : 'Empieza por el principio'}
        </Text>
        <Text
          style={{
            color: 'white',
            fontFamily: font.bodyBold,
            fontSize: wide ? 52 : 32,
            lineHeight: wide ? 56 : 36,
            letterSpacing: wide ? -2 : -1.1,
            maxWidth: wide || art ? undefined : '78%',
          }}
        >
          {lesson.title}
        </Text>
        <Text
          style={{
            color: '#FFFFFFC9',
            fontFamily: font.bodyLight,
            fontSize: wide ? 18 : 15,
            lineHeight: wide ? 27 : 22,
          }}
        >
          {lesson.hook}
        </Text>
        <View style={[u.row, { marginTop: 8, gap: 14 }]}>
          <View
            style={[
              u.row,
              {
                backgroundColor: tone.accent,
                borderRadius: 28,
                minHeight: 50,
                paddingLeft: 16,
                paddingRight: 22,
                gap: 8,
              },
            ]}
          >
            <Icon name={course.next ? 'play' : 'refresh'} size={20} color="#10241E" />
            <Text style={{ color: '#10241E', fontFamily: font.bodyBold, fontSize: 16 }}>
              {action}
            </Text>
          </View>
          <Text style={{ color: '#FFFFFFC9', fontFamily: font.body, fontSize: 14 }}>
            {lessonTime(lesson.seconds)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

function LessonItem({ item, course, card }: { item: Item; course: Course; card: boolean }) {
  const { lesson, slug, skill } = item;
  const { tint } = useAppearance();
  const done = course.done(slug);
  const second = course.second(lesson.src);
  const partial = !done && second > 0;
  const meta = done
    ? 'Vista'
    : partial
      ? 'Seguir desde ' + lessonTime(second)
      : lessonTime(lesson.seconds);
  const thumb = (
    <LessonThumb
      lesson={lesson}
      size={card ? 142 : 70}
      radius={card ? 24 : 18}
      done={done}
      progress={second / lesson.seconds}
    />
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${lesson.title} · ${meta} · ${skill}`}
      onPress={() => openLesson(slug)}
      style={({ pressed }) => [
        card
          ? { width: '31.5%', gap: 12, borderRadius: 26, opacity: pressed ? 0.8 : 1 }
          : {
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              padding: 7,
              marginHorizontal: -7,
              borderRadius: 24,
              backgroundColor: pressed ? tint : 'transparent',
            },
      ]}
    >
      {card ? thumb : <View style={{ width: 98 }}>{thumb}</View>}
      <View style={{ flex: card ? undefined : 1, gap: 3 }}>
        <Text
          style={{
            fontFamily: font.bodyBold,
            fontSize: 17,
            lineHeight: 22,
            letterSpacing: -0.4,
            color: ink,
          }}
        >
          {lesson.title}
        </Text>
        <Text style={[u.note, { color: sub }]}>
          {meta} · {skill}
        </Text>
      </View>
      {!card && (
        <Icon
          name={course.favorite(lesson.src) ? 'bookmark' : 'chevron-forward'}
          size={18}
          color={ink}
        />
      )}
    </Pressable>
  );
}

export function Academy() {
  const course = useCourse();
  const unavailable = useAcademyStorage((s) => s.unavailable);
  const [onlySaved, filter] = useState(false);
  const { accent, paper, tint } = useAppearance();
  const reduced = useReduced();
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const card = width >= 760;
  const favorites = academyLessons.filter((l) => course.favorite(l.lesson.src));
  const list = (items: readonly Item[]) => (
    <View
      style={{
        flexDirection: card ? 'row' : 'column',
        flexWrap: 'wrap',
        gap: card ? 20 : 4,
        rowGap: card ? 30 : 4,
      }}
    >
      {items.map((item) => (
        <LessonItem key={item.slug} item={item} course={course} card={card} />
      ))}
    </View>
  );
  const Heading = ({
    id,
    title,
    note,
    seen,
    total,
  }: {
    id: ModuleId;
    title: string;
    note: string;
    seen: number;
    total: number;
  }) => (
    <View style={{ width: wide ? 250 : '100%', gap: wide ? 8 : 3 }}>
      <View style={[u.row, { gap: 10 }]}>
        <Text
          accessibilityRole="header"
          style={[u.h2, { flexShrink: 1, fontSize: wide ? 28 : 23, lineHeight: wide ? 33 : 28 }]}
        >
          {title}
        </Text>
        <View
          style={{
            borderRadius: 14,
            paddingHorizontal: 9,
            paddingVertical: 3,
            backgroundColor: moduleTones[id].soft,
          }}
        >
          <Text style={{ fontFamily: font.bodyBold, fontSize: 13, color: moduleTones[id].deep }}>
            {seen}/{total}
          </Text>
        </View>
      </View>
      <Text style={u.note}>{note}</Text>
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{
          width: '100%',
          maxWidth: 1170,
          alignSelf: 'center',
          paddingHorizontal: wide ? 24 : 18,
          paddingTop: wide ? 22 : 14,
          paddingBottom: 44,
          gap: wide ? 26 : 16,
        }}
      >
        <View style={u.between}>
          <Text accessibilityRole="header" style={[u.h1, wide && { fontSize: 43, lineHeight: 52 }]}>
            Academia
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: onlySaved }}
            aria-pressed={onlySaved}
            accessibilityLabel={'Favoritas · ' + favorites.length}
            onPress={() => filter(!onlySaved)}
            style={({ pressed }) => [
              u.row,
              {
                minHeight: 44,
                paddingHorizontal: 15,
                borderRadius: 22,
                gap: 7,
                backgroundColor: onlySaved ? accent : tint,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Icon
              name={onlySaved ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={onlySaved ? 'white' : ink}
            />
            {(width >= 360 || favorites.length > 0) && (
              <Text
                style={{
                  fontFamily: font.bodyBold,
                  fontSize: 14,
                  color: onlySaved ? 'white' : ink,
                }}
              >
                {favorites.length || 'Favoritas'}
              </Text>
            )}
          </Pressable>
        </View>
        {!onlySaved && <CoachLink />}
        <Reveal reduced={reduced} key={String(onlySaved)} style={{ gap: wide ? 58 : 34 }}>
          {onlySaved ? (
            favorites.length ? (
              list(favorites)
            ) : (
              <View style={{ gap: 8, alignItems: 'center', paddingVertical: 60 }}>
                <Icon name="bookmark-outline" size={36} color={accent} />
                <Text style={u.h2}>Aún no hay favoritas</Text>
                <Text style={[u.note, { textAlign: 'center' }]}>
                  Pulsa el marcador dentro de una clase para guardarla aquí.
                </Text>
                <Link label="Ver el curso" run={() => filter(false)} />
              </View>
            )
          ) : (
            <>
              <View style={{ gap: 18 }}>
                <NextLesson course={course} wide={wide} />
                <View style={{ gap: 9 }}>
                  <Text style={[u.note, { fontFamily: font.body, color: ink }]}>
                    {course.seen} de {course.total} clases vistas
                  </Text>
                  <View style={{ flexDirection: 'row' }}>
                    <Meter value={course.seen / course.total} />
                  </View>
                </View>
              </View>
              {course.modules.map(({ id, title, note, lessons, seen }) => (
                <View
                  key={id}
                  style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 40 : 12 }}
                >
                  <Heading id={id} title={title} note={note} seen={seen} total={lessons.length} />
                  <View style={wide ? { flex: 1 } : undefined}>{list(lessons)}</View>
                </View>
              ))}
            </>
          )}
          <Text accessibilityRole={unavailable ? 'alert' : undefined} style={u.note}>
            {unavailable
              ? 'No se pudieron guardar tus cambios en este dispositivo.'
              : 'Con tu cuenta se sincronizan las favoritas y el punto de reproducción. Puedes pausarlo en tu perfil.'}
          </Text>
        </Reveal>
      </ScrollView>
    </SafeAreaView>
  );
}
