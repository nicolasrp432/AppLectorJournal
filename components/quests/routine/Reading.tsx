import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, Text, View } from 'react-native';
import { guideSteps, stepDelay } from '../../../lib/guide';
import { paceStep } from '../../../lib/practice';
import { useReader } from '../../../store/useReaderSettings';
import { RoundControl } from '../StoryReader';
import { useAppearance } from '../useAppearance';
import { Button, font, ink, serif, u, useReduced } from '../ui';

// Counts only the time the text was on screen. A call or a locked phone pauses it.
function useReadingClock() {
  const clock = useRef({ since: Date.now(), spent: 0 });
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      const c = clock.current;
      if (state === 'active') c.since ||= Date.now();
      else if (c.since) {
        c.spent += Date.now() - c.since;
        c.since = 0;
      }
    });
    return () => sub.remove();
  }, []);
  return {
    restart: () => {
      clock.current = { since: Date.now(), spent: 0 };
    },
    elapsed: () => {
      const { since, spent } = clock.current;
      const total = spent + (since ? Date.now() - since : 0);
      return Math.min(86400, Math.max(0.1, Math.round(total / 100) / 10));
    },
  };
}

export function Reading({
  title,
  goal,
  text,
  guide,
  done,
}: {
  title: string;
  goal?: string;
  text: string;
  // Tests are always read freely, so they have no guide.
  guide?: { pace: number; on: boolean };
  done: (seconds: number, pace?: number) => void;
}) {
  const reader = useReader();
  const reduced = useReduced();
  const { accent, tint } = useAppearance();
  const { restart, elapsed } = useReadingClock();
  const paragraphs = useMemo(() => text.split('\n\n'), [text]);
  const steps = useMemo(() => guideSteps(text), [text]);
  const [guided, setGuided] = useState(!!guide?.on);
  const [pace, setPace] = useState(guide?.pace ?? 180);
  const [at, move] = useState(0);
  const [playing, play] = useState(false);
  const started = useRef(false);
  const scroller = useRef<ScrollView>(null);
  const tops = useRef<number[]>([]);
  const ended = at >= steps.length;
  const paragraph = steps[at]?.paragraph;

  useEffect(() => {
    if (!playing) return;
    if (ended) return play(false);
    const timer = setTimeout(() => move(at + 1), stepDelay(steps[at], pace));
    return () => clearTimeout(timer);
  }, [playing, ended, at, pace, steps]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s !== 'active' && play(false));
    return () => sub.remove();
  }, []);
  // Keep the paragraph being read near the top, with the previous one in sight.
  useEffect(() => {
    if (!guided || paragraph === undefined || !started.current) return;
    scroller.current?.scrollTo({
      y: Math.max(0, (tops.current[paragraph] ?? 0) - 90),
      animated: !reduced,
    });
  }, [guided, paragraph, reduced]);

  const toggle = () => {
    // Reading time starts with the guide, not while its controls are being set.
    if (!started.current) restart();
    started.current = true;
    play(!playing);
  };
  const back = () => {
    const here = steps[Math.min(at, steps.length - 1)].paragraph;
    const first = steps.findIndex((s) => s.paragraph === here);
    move(at > first ? first : steps.findIndex((s) => s.paragraph === Math.max(0, here - 1)));
  };
  const size = {
    fontFamily: serif,
    color: ink,
    fontSize: reader.size,
    lineHeight: reader.size * (reader.spaced ? 1.86 : 1.58),
  };
  return (
    <>
      <View style={{ backgroundColor: tint, borderRadius: 16, padding: 14 }}>
        <Text style={[u.body, { fontSize: 15, lineHeight: 22 }]}>
          {goal ? (
            <>
              <Text style={{ fontFamily: font.bodyBold }}>Mientras lees, busca: </Text>
              {goal}
            </>
          ) : (
            'Prueba de lectura. Lee a tu ritmo, como lees siempre. Después habrá cinco preguntas.'
          )}
        </Text>
      </View>
      {guide && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[false, true].map((on) => (
            <Pressable
              key={String(on)}
              accessibilityRole="button"
              accessibilityState={{ selected: guided === on }}
              onPress={() => {
                play(false);
                setGuided(on);
              }}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 44,
                borderRadius: 22,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: guided === on ? accent : pressed ? '#DCE1D5' : tint,
              })}
            >
              <Text
                style={{
                  fontFamily: font.bodyBold,
                  fontSize: 15,
                  color: guided === on ? 'white' : ink,
                }}
              >
                {on ? 'Con guía' : 'A mi ritmo'}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <ScrollView
        ref={scroller}
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 15, paddingBottom: guided ? 160 : 24 }}
      >
        <Text accessibilityRole="header" style={{ fontFamily: serif, fontSize: 27, color: ink }}>
          {title}
        </Text>
        {paragraphs.map((p, i) => (
          <Text
            key={i}
            style={size}
            onLayout={(e) => {
              tops.current[i] = e.nativeEvent.layout.y;
            }}
          >
            {guided && i === paragraph
              ? steps.map((s, n) =>
                  s.paragraph === i ? (
                    <React.Fragment key={n}>
                      {n === at ? (
                        <Text style={{ backgroundColor: '#FBE49B', color: '#17352B' }}>
                          {s.words}
                        </Text>
                      ) : (
                        s.words
                      )}
                      {steps[n + 1]?.paragraph === i ? ' ' : ''}
                    </React.Fragment>
                  ) : null,
                )
              : p}
          </Text>
        ))}
      </ScrollView>
      {guided && !ended ? (
        <View style={{ gap: 4 }}>
          <Text
            accessibilityLiveRegion="polite"
            style={[u.body, { fontFamily: font.bodyBold, textAlign: 'center' }]}
          >
            {pace} palabras por minuto
          </Text>
          <View
            style={[
              u.row,
              {
                justifyContent: 'space-between',
                alignSelf: 'center',
                width: '100%',
                maxWidth: 340,
              },
            ]}
          >
            <RoundControl
              label="Más lento"
              icon="remove"
              disabled={pace <= 80}
              run={() => setPace(paceStep(pace, -10))}
            />
            <RoundControl
              label="Repetir el párrafo"
              icon="play-skip-back"
              disabled={at === 0}
              run={back}
            />
            <RoundControl
              label={playing ? 'Pausa' : at ? 'Seguir' : 'Empezar a leer'}
              icon={playing ? 'pause' : 'play'}
              main
              run={toggle}
            />
            <RoundControl
              label="Más rápido"
              icon="add"
              disabled={pace >= 400}
              run={() => setPace(paceStep(pace, 10))}
            />
          </View>
        </View>
      ) : (
        <Button label="He terminado" run={() => done(elapsed(), guided ? pace : undefined)} />
      )}
    </>
  );
}
