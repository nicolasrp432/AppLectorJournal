import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Icon, type IconName } from '../ui/Icon';
import { type Lesson, findLesson, lessonTime, nextLesson } from '../../constants/lessons';
import { modules, moduleTones } from '../../constants/course';
import { NOTE_LIMIT, useStudy } from '../../store/useStudy';
import { useTrail } from '../../store/useTrail';
import { LessonFilm } from './LessonFilm';
import type { FilmControl } from './filmProps';
import { Practice } from './Practice';
import { SaveLesson } from './VideoLesson';
import { Reveal, choiceProps, font, useReduced } from './ui';

const soft = '#FFFFFFB8',
  panel = '#FFFFFF0F',
  edge = '#FFFFFF1C';
const tabs = { guion: 'Guion', comprueba: 'Comprueba', apuntes: 'Apuntes' } as const;
type Tab = keyof typeof tabs;
type Tone = (typeof moduleTones)[keyof typeof moduleTones];

function Script({
  lesson,
  second,
  seek,
  tone,
  moved,
}: {
  lesson: Lesson;
  second: number;
  seek: (at: number) => void;
  tone: Tone;
  moved: (y: number) => void;
}) {
  const places = useRef<number[]>([]);
  const cues = lesson.cues ?? [];
  const active = cues.reduce((found, cue, i) => (cue.at <= second + 0.05 ? i : found), 0);
  useEffect(() => {
    if (second > 0) moved(places.current[active] ?? 0);
    // Follow the film line by line, not on every tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
  return (
    <View style={{ gap: 2 }}>
      {cues.map((cue, i) => {
        const chapter = lesson.chapters.find((c) => c.at === cue.at);
        const on = i === active;
        return (
          <View key={cue.at} onLayout={(e) => (places.current[i] = e.nativeEvent.layout.y)}>
            {chapter && (
              <Text
                style={{
                  fontFamily: font.bodyBold,
                  fontSize: 13,
                  color: tone.accent,
                  paddingHorizontal: 12,
                  paddingTop: i ? 18 : 4,
                  paddingBottom: 3,
                }}
              >
                {chapter.label}
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Ir a ${lessonTime(cue.at)}. ${cue.text}`}
              accessibilityState={{ selected: on }}
              onPress={() => seek(cue.at)}
              style={({ pressed }) => ({
                borderRadius: 14,
                paddingHorizontal: 12,
                paddingVertical: 8,
                backgroundColor: on ? '#FFFFFF17' : pressed ? '#FFFFFF0D' : 'transparent',
              })}
            >
              <Text
                style={{
                  fontFamily: on ? font.body : font.bodyLight,
                  fontSize: 16,
                  lineHeight: 25,
                  color: on ? 'white' : soft,
                }}
              >
                {cue.text}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

function Check({
  lesson,
  tone,
  passed,
  pass,
}: {
  lesson: Lesson;
  tone: Tone;
  passed?: boolean;
  pass: () => void;
}) {
  const [answer, choose] = useState<number>();
  const check = lesson.check;
  if (!check) return null;
  const right = answer === check.correct;
  return (
    <View style={{ gap: 12 }}>
      <Text
        style={{
          fontFamily: font.bodyBold,
          color: 'white',
          fontSize: 20,
          lineHeight: 27,
          letterSpacing: -0.4,
        }}
      >
        {check.question}
      </Text>
      {check.choices.map((choice, i) => {
        const picked = answer === i;
        const good = picked && right;
        return (
          <Pressable
            key={choice}
            {...choiceProps(picked)}
            accessibilityLabel={choice}
            disabled={right}
            onPress={() => {
              choose(i);
              if (i === check.correct) pass();
            }}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              minHeight: 56,
              borderRadius: 18,
              paddingHorizontal: 16,
              paddingVertical: 12,
              backgroundColor: good ? tone.accent : pressed ? '#FFFFFF24' : '#FFFFFF14',
              borderWidth: 1.5,
              borderColor: good ? tone.accent : picked ? '#FF9F86' : 'transparent',
            })}
          >
            <Text
              style={{
                flex: 1,
                fontFamily: font.body,
                fontSize: 16,
                lineHeight: 22,
                color: good ? '#10241E' : 'white',
              }}
            >
              {choice}
            </Text>
            {picked && (
              <Icon
                name={right ? 'checkmark' : 'close'}
                size={20}
                color={right ? '#10241E' : '#FF9F86'}
              />
            )}
          </Pressable>
        );
      })}
      <View accessibilityLiveRegion="polite">
        {answer !== undefined ? (
          <Text style={{ fontFamily: font.bodyLight, fontSize: 15, lineHeight: 23, color: soft }}>
            {right ? check.why : 'Todavía no. Vuelve al guion o prueba con otra respuesta.'}
          </Text>
        ) : passed ? (
          <Text style={{ fontFamily: font.bodyLight, fontSize: 15, lineHeight: 23, color: soft }}>
            Ya la resolviste. Puedes repetirla para refrescarla.
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function Notes({ slug, owner }: { slug: string; owner: string }) {
  const saved = useStudy((s) => s.readers[owner]?.[slug]?.note ?? '');
  const [draft, write] = useState(saved);
  const latest = useRef(draft);
  latest.current = draft;
  const keep = React.useCallback(() => {
    const { readers, mark } = useStudy.getState();
    if ((readers[owner]?.[slug]?.note ?? '') !== latest.current)
      mark(owner, slug, { note: latest.current });
  }, [owner, slug]);
  useEffect(() => {
    const timer = setTimeout(keep, 600);
    return () => clearTimeout(timer);
  }, [draft, keep]);
  useEffect(() => keep, [keep]);
  return (
    <View style={{ gap: 10 }}>
      <TextInput
        multiline
        value={draft}
        onChangeText={write}
        onBlur={keep}
        maxLength={NOTE_LIMIT}
        accessibilityLabel="Tus apuntes de la clase"
        placeholder="Escribe con tus palabras lo que quieras recordar"
        placeholderTextColor="#FFFFFF8A"
        style={{
          minHeight: 190,
          borderRadius: 18,
          padding: 16,
          backgroundColor: '#FFFFFF14',
          color: 'white',
          fontFamily: font.bodyLight,
          fontSize: 16,
          lineHeight: 25,
          textAlignVertical: 'top',
        }}
      />
      <Text style={{ fontFamily: font.bodyLight, fontSize: 14, color: soft }}>
        Se guardan solo en este dispositivo.
      </Text>
    </View>
  );
}

function Action({
  label,
  icon,
  run,
  color,
  plain,
}: {
  label: string;
  icon: IconName;
  run: () => void;
  color: string;
  plain?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={run}
      style={({ pressed }) => ({
        flexGrow: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 9,
        minHeight: 54,
        borderRadius: 27,
        paddingHorizontal: 20,
        backgroundColor: plain ? '#FFFFFF17' : color,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      <Text
        style={{
          fontFamily: font.bodyBold,
          fontSize: 16,
          color: plain ? 'white' : '#10241E',
          flexShrink: 1,
        }}
      >
        {label}
      </Text>
      <Icon name={icon} size={19} color={plain ? 'white' : '#10241E'} />
    </Pressable>
  );
}

export function LessonRoom({ slug }: { slug: string }) {
  const item = findLesson(slug);
  const owner = useTrail((s) => s.owner) ?? '';
  const study = useStudy((s) => s.readers[owner]?.[slug]);
  const control = useRef<FilmControl>(null);
  const side = useRef<ScrollView>(null);
  const [tab, show] = useState<Tab>('guion');
  const [second, follow] = useState(0);
  const [failed, fail] = useState(false);
  const [practising, practise] = useState(false);
  const { width, height } = useWindowDimensions();
  const reduced = useReduced();
  const wide = width >= 980;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/academia'));
  if (!item)
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: '#0D2B23',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          gap: 18,
        }}
      >
        <Text
          style={{ color: 'white', fontFamily: font.bodyBold, fontSize: 24, textAlign: 'center' }}
        >
          Esta clase no existe
        </Text>
        <View>
          <Action
            label="Ir a la Academia"
            icon="arrow-forward"
            color="#D7FF3F"
            run={() => router.replace('/(tabs)/academia')}
          />
        </View>
      </SafeAreaView>
    );
  const { lesson, exercise, module } = item;
  const tone = moduleTones[module];
  const next = nextLesson(slug);
  const film = failed ? (
    <View
      accessibilityRole="alert"
      style={{ padding: 20, borderRadius: 22, backgroundColor: panel }}
    >
      <Text style={{ color: 'white', fontFamily: font.body, fontSize: 16, lineHeight: 24 }}>
        El vídeo no se pudo cargar. La clase completa está en el guion.
      </Text>
    </View>
  ) : (
    <LessonFilm
      room
      lesson={lesson}
      control={control}
      onFail={() => fail(true)}
      onTime={follow}
      onEnd={() => {
        useStudy.getState().mark(owner, slug, { done: Date.now() });
        show('comprueba');
      }}
    />
  );
  const intro = (
    <View style={{ gap: 14 }}>
      <View style={{ gap: 6 }}>
        <Text
          accessibilityRole="header"
          style={{
            color: 'white',
            fontFamily: font.bodyBold,
            fontSize: wide ? 38 : 27,
            lineHeight: wide ? 43 : 32,
            letterSpacing: wide ? -1.3 : -0.8,
          }}
        >
          {lesson.title}
        </Text>
        <Text style={{ color: soft, fontFamily: font.bodyLight, fontSize: 16, lineHeight: 24 }}>
          {lesson.hook} Con {lesson.guide}.
        </Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, maxWidth: 620 }}>
        <Action
          label="Practicar"
          icon="flash"
          color={tone.accent}
          run={() => {
            control.current?.pause();
            practise(true);
          }}
        />
        {next && (
          <Action
            plain
            label="Siguiente clase"
            icon="arrow-forward"
            color={tone.accent}
            run={() => router.replace({ pathname: '/clase/[id]', params: { id: next.slug } })}
          />
        )}
      </View>
    </View>
  );
  const switcher = (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        gap: 4,
        padding: 4,
        borderRadius: 20,
        backgroundColor: '#FFFFFF12',
      }}
    >
      {(Object.keys(tabs) as Tab[]).map((key) => {
        const on = key === tab;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            aria-selected={on}
            accessibilityState={{ selected: on }}
            onPress={() => show(key)}
            style={{
              flex: 1,
              minHeight: 44,
              borderRadius: 16,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? '#FFFFFF' : 'transparent',
            }}
          >
            <Text
              style={{ fontFamily: font.bodyBold, fontSize: 14, color: on ? '#10241E' : 'white' }}
            >
              {tabs[key]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
  const content = (
    <Reveal key={tab} reduced={reduced}>
      {tab === 'guion' ? (
        <Script
          lesson={lesson}
          second={second}
          tone={tone}
          seek={(at) => control.current?.seek(at)}
          moved={(y) =>
            wide && side.current?.scrollTo({ y: Math.max(0, y - 90), animated: !reduced })
          }
        />
      ) : tab === 'comprueba' ? (
        <Check
          lesson={lesson}
          tone={tone}
          passed={study?.passed}
          pass={() => useStudy.getState().mark(owner, slug, { passed: true })}
        />
      ) : (
        <Notes key={owner} slug={slug} owner={owner} />
      )}
    </Reveal>
  );
  const sources = !!lesson.sources?.length && (
    <View style={{ gap: 2 }}>
      <Text style={{ color: soft, fontFamily: font.body, fontSize: 14 }}>De dónde sale esto</Text>
      {lesson.sources.map(({ label, url }) => (
        <Pressable
          key={url}
          accessibilityRole="link"
          onPress={() => void Linking.openURL(url)}
          style={{ minHeight: 40, justifyContent: 'center' }}
        >
          <Text
            style={{
              color: 'white',
              fontFamily: font.bodyLight,
              fontSize: 14,
              lineHeight: 20,
              textDecorationLine: 'underline',
            }}
          >
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
  const header = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: wide ? 0 : 8,
        minHeight: 56,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Volver a la Academia"
        onPress={back}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          minHeight: 44,
          paddingHorizontal: 10,
          borderRadius: 22,
          backgroundColor: pressed ? '#FFFFFF1F' : 'transparent',
        })}
      >
        <Icon name="arrow-back" size={21} color="white" />
        <Text style={{ color: 'white', fontFamily: font.body, fontSize: 15 }}>
          {modules[module].title}
        </Text>
      </Pressable>
      <SaveLesson light lesson={lesson} />
    </View>
  );
  // On a phone the film stays in view while the reader follows the script or takes notes.
  const pinned = !wide && height > 560;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: tone.deep }}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {wide ? (
          <View
            style={{
              flex: 1,
              width: '100%',
              maxWidth: 1360,
              alignSelf: 'center',
              paddingHorizontal: 32,
              paddingBottom: 26,
            }}
          >
            {header}
            <View style={{ flex: 1, flexDirection: 'row', gap: 32 }}>
              <ScrollView
                style={{ flex: 1.9 }}
                contentContainerStyle={{ gap: 24, paddingBottom: 10 }}
                showsVerticalScrollIndicator={false}
              >
                {film}
                {intro}
                {sources}
              </ScrollView>
              <View
                style={{
                  flex: 1,
                  minWidth: 340,
                  borderRadius: 30,
                  backgroundColor: panel,
                  borderWidth: 1,
                  borderColor: edge,
                  padding: 16,
                  gap: 14,
                }}
              >
                {switcher}
                <ScrollView
                  ref={side}
                  contentContainerStyle={{
                    paddingBottom: 18,
                    paddingHorizontal: tab === 'guion' ? 0 : 8,
                    paddingTop: tab === 'guion' ? 0 : 8,
                  }}
                >
                  {content}
                </ScrollView>
              </View>
            </View>
          </View>
        ) : (
          <>
            {header}
            {pinned && film}
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                padding: 18,
                paddingBottom: 48,
                gap: 22,
                width: '100%',
                maxWidth: 720,
                alignSelf: 'center',
              }}
            >
              {!pinned && (
                // Sideways, the picture and its controls have to fit in the height.
                <View
                  style={{
                    width: '100%',
                    maxWidth: Math.max(260, ((height - 165) * 16) / 9),
                    alignSelf: 'center',
                  }}
                >
                  {film}
                </View>
              )}
              {intro}
              {switcher}
              {content}
              {sources}
            </ScrollView>
          </>
        )}
      </KeyboardAvoidingView>
      {practising && (
        <Practice
          initial={exercise}
          origin="Volver a la clase"
          lessonSpan={lesson.slug === 'lee-por-bloques' ? 2 : undefined}
          onClose={() => practise(false)}
        />
      )}
    </SafeAreaView>
  );
}
