import React, { useState, useEffect } from 'react';
import {
  View, Text, Pressable, StyleSheet, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Icon as Ionicons } from '../../components/ui/Icon';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withSpring, withRepeat, withSequence, runOnJS
} from 'react-native-reanimated';
import Svg, { Circle as SvgCircle } from 'react-native-svg';
import { SceneImage } from '../../components/loci/SceneImage';
import { Daylight } from '../../components/quests/Daylight';
import { Guide } from '../../components/quests/Guide';
import { Button, Link, Reveal, u, useReduced } from '../../components/quests/ui';
import { useAppearance } from '../../components/quests/useAppearance';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { COLORS, FONTS } from '../../components/exercises/look';
import { useProfileStore } from '../../store/useProfileStore';
import { useNodeStore } from '../../store/useNodeStore';
import { lociScene } from '../../constants/lociScenes';


type LessonPhase = 'intro' | 'playing' | 'success';

interface LessonData {
  title: string;
  subtitle: string;
  tone: 'estuary' | 'morning' | 'dusk' | 'bay';
  mascot: 'focus' | 'calm' | 'swift' | 'loci';
  introText: string;
  benefits: string[];
}

const LESSON_INFO: Record<string, LessonData> = {
  z1_lesson: {
    title: 'Ampliación Focal',
    subtitle: 'Zona 1: Enfoque',
    tone: 'estuary',
    mascot: 'focus',
    introText: 'Explora cómo localizas elementos alrededor de un punto central. Puedes mover los ojos y detenerte cuando lo necesites.',
    benefits: [
      'Practica con objetivos en distintas posiciones.',
      'Compara tus resultados en el mismo juego.',
      'Respeta un ritmo cómodo.',
    ],
  },
  z2_lesson: {
    title: 'Palacio de la memoria',
    subtitle: 'Zona 2: Memoria',
    tone: 'dusk',
    mascot: 'loci',
    introText: 'Imagina un lugar y asocia una idea con cada parada. Recorre ese lugar de memoria para reconstruir la secuencia.',
    benefits: [
      'Practica con una lista breve.',
      'Asocia una regla de lectura con cada sala.',
      'Comprueba el orden tras una pausa.',
    ],
  },
  z3_lesson: {
    title: 'Ritmo Semántico',
    subtitle: 'Zona 3: Velocidad',
    tone: 'morning',
    mascot: 'swift',
    introText: 'Prueba a agrupar palabras que forman una idea. Cambia el ritmo si pierdes el hilo y relee las partes difíciles.',
    benefits: [
      'Entrena el salto rítmico ocular (sacadas).',
      'Prueba con grupos de palabras cortos.',
      'Te ayuda a saltar directamente al sentido del texto.',
    ],
  },
};

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lessonId = id ?? 'z1_lesson';
  const lesson = LESSON_INFO[lessonId] ?? LESSON_INFO.z1_lesson;

  const [phase, setPhase] = useState<LessonPhase>('intro');

  const { addXP } = useProfileStore();
  const { completeNode } = useNodeStore();
  const { accent, paper } = useAppearance();

  const handleFinish = async () => {
    // Save completions and grant XP
    await addXP(20);
    await completeNode(lessonId);
    setPhase('success');
  };

  if (phase === 'intro') {
    return <LessonIntro lesson={lesson} lessonId={lessonId} onStart={() => setPhase('playing')} onBack={() => router.back()} />;
  }

  if (phase === 'success') {
    return <LessonSuccess lesson={lesson} onFinish={() => router.replace('/(tabs)/ruta')} />;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <View style={[u.between, { paddingHorizontal: 14, paddingVertical: 8 }]}>
        <Link label="Volver" icon="arrow-back" run={() => setPhase('intro')} />
        <Text style={[u.note, { flexShrink: 1, fontFamily: FONTS.bodyBold }]}>{lesson.title}</Text>
      </View>

      {lessonId === 'z1_lesson' && <PeripheralVisionGame onComplete={handleFinish} accent={accent} />}
      {lessonId === 'z2_lesson' && <LociMemoryPalace onComplete={handleFinish} />}
      {lessonId === 'z3_lesson' && <SpeedMetronomeGame onComplete={handleFinish} accent={accent} />}
    </SafeAreaView>
  );
}

// ─── INTRO SCREEN ────────────────────────────────────────────────────────────
function LessonIntro({ lesson, lessonId, onStart, onBack }: { lesson: LessonData; lessonId: string; onStart: () => void; onBack: () => void }) {
  const { paper, accent } = useAppearance();
  const reduced = useReduced();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <ScrollView contentContainerStyle={frame}>
        <View style={u.between}>
          <Link label="Volver" icon="arrow-back" run={onBack} />
          <Text style={u.label}>{lesson.subtitle}</Text>
        </View>
        <Reveal reduced={reduced} style={{ gap: 18 }}>
          <View style={[u.between, { paddingHorizontal: 18, minHeight: 132, overflow: 'hidden', borderRadius: 26 }]}>
            <Daylight tone={lesson.tone} />
            <Text accessibilityRole="header" style={[u.h1, { flex: 1, fontSize: 28, lineHeight: 34 }]}>{lesson.title}</Text>
            <Guide name={lesson.mascot} size={92} interactive />
          </View>
          <Text style={u.body}>{lesson.introText}</Text>
          <LessonVisualExplanation lessonId={lessonId} />
          <View style={u.card}>
            {lesson.benefits.map((b) => (
              <View key={b} style={[u.row, { alignItems: 'flex-start' }]}>
                <Ionicons name="checkmark" size={20} color={accent} style={{ marginTop: 3 }} />
                <Text style={[u.body, { flex: 1 }]}>{b}</Text>
              </View>
            ))}
          </View>
          <Button label="Empezar" run={onStart} />
        </Reveal>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── GAME 1: PERIPHERAL VISION (AMPLIACIÓN FOCAL) ─────────────────────────────
const PERIPHERAL_WORDS = [
  'FOCO', 'LENTE', 'Luz', 'HABITO', 'CAMPO',
  'PENSAR', 'MENTE', 'RITMO', 'CAPTURAR', 'BLOQUE',
  'AGIL', 'LECTOR', 'NEURONA', 'VELOZ', 'VISUAL'
];
function PeripheralVisionGame({ onComplete, accent }: { onComplete: () => void; accent: string }) {
  const [isConfiguring, setIsConfiguring] = useState(true);
  const [focusMode, setFocusMode] = useState<'free' | '30s' | '60s' | '120s'>('free');
  const [playing, setPlaying] = useState(false);
  const [count, setCount] = useState(0);
  const [flashWord, setFlashWord] = useState('');
  const [flashPos, setFlashPos] = useState<'left' | 'right' | 'top' | 'bottom'>('left');
  
  // Timer states
  const [timeLeft, setTimeLeft] = useState(30);
  const [duration, setDuration] = useState(30);

  const flashOpacity = useSharedValue(0);
  const flashScale = useSharedValue(0.8);
  const pulseScale = useSharedValue(1);

  // Initialize timer limit based on mode
  useEffect(() => {
    if (focusMode === '30s') {
      setTimeLeft(30);
      setDuration(30);
    } else if (focusMode === '60s') {
      setTimeLeft(60);
      setDuration(60);
    } else if (focusMode === '120s') {
      setTimeLeft(120);
      setDuration(120);
    }
  }, [focusMode]);

  // Handle countdown timer when pressed
  useEffect(() => {
    if (isConfiguring || focusMode === 'free' || !playing) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isConfiguring, focusMode, playing]);

  // Center button pulse when active
  useEffect(() => {
    if (playing) {
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.2, { duration: 600 }),
          withTiming(1, { duration: 600 })
        ),
        -1,
        false
      );
    } else {
      pulseScale.value = withTiming(1, { duration: 200 });
      flashOpacity.value = withTiming(0, { duration: 150 });
      setFlashWord('');
    }
  }, [playing]);

  // Flash peripheral words periodically when pressed
  useEffect(() => {
    if (isConfiguring || !playing) return;

    let timer: any;
    const flash = () => {
      // For free mode, check total count of 15
      if (focusMode === 'free' && count >= 15) {
        onComplete();
        return;
      }

      // Choose random position and word
      const positions: ('left' | 'right' | 'top' | 'bottom')[] = ['left', 'right', 'top', 'bottom'];
      const nextPos = positions[Math.floor(Math.random() * positions.length)];
      const nextWord = PERIPHERAL_WORDS[Math.floor(Math.random() * PERIPHERAL_WORDS.length)];

      setFlashPos(nextPos);
      setFlashWord(nextWord);

      // Trigger reanimated flash entrance
      flashScale.value = 0.8;
      flashOpacity.value = 0;
      flashScale.value = withSpring(1.05, { damping: 12 });
      flashOpacity.value = withSequence(
        withTiming(1, { duration: 200 }),
        withTiming(1, { duration: 600 }), // Hold visible
        withTiming(0, { duration: 150 }, (finished) => {
          if (finished) {
            runOnJS(setCount)(count + 1);
          }
        })
      );

      timer = setTimeout(flash, 1400);
    };

    // First delay before flash
    timer = setTimeout(flash, 600);

    return () => clearTimeout(timer);
  }, [isConfiguring, playing, count, focusMode]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    shadowOpacity: playing ? 0.35 : 0.1,
  }));

  const flashStyle = useAnimatedStyle(() => ({
    opacity: flashOpacity.value,
    transform: [{ scale: flashScale.value }],
  }));

  const getPositionCoords = (): any => {
    switch (flashPos) {
      case 'left':   return { left: 10, top: '48%', transform: [{ translateY: -12 }] };
      case 'right':  return { right: 10, top: '48%', transform: [{ translateY: -12 }] };
      case 'top':    return { top: 10, left: '50%', transform: [{ translateX: -40 }] };
      case 'bottom': return { bottom: 10, left: '50%', transform: [{ translateX: -40 }] };
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  if (isConfiguring) {
    return (
      <ScrollView contentContainerStyle={styles.configContainer}>
        <Ionicons name="eye-outline" size={54} color={accent} style={{ marginBottom: 12, marginTop: 24 }} />
        <Text style={styles.configTitle}>Entrenamiento Periférico</Text>
        <Text style={styles.configSubtitle}>
          Entrena tu visión de reojo enfocándote en el centro mientras capturas palabras periféricas.
        </Text>

        <Text style={styles.sectionLabel}>Tiempo de Enfoque</Text>
        <View style={styles.optionsRow}>
          <Pressable
            style={[styles.optionBtn, focusMode === 'free' && { borderColor: accent, backgroundColor: `${accent}15` }]}
            onPress={() => setFocusMode('free')}
          >
            <Text style={[styles.optionText, focusMode === 'free' && { color: accent }]}>Libre</Text>
            <Text style={styles.optionSubText}>15 palabras</Text>
          </Pressable>

          <Pressable
            style={[styles.optionBtn, focusMode === '30s' && { borderColor: accent, backgroundColor: `${accent}15` }]}
            onPress={() => setFocusMode('30s')}
          >
            <Text style={[styles.optionText, focusMode === '30s' && { color: accent }]}>30s</Text>
            <Text style={styles.optionSubText}>Rápido</Text>
          </Pressable>

          <Pressable
            style={[styles.optionBtn, focusMode === '60s' && { borderColor: accent, backgroundColor: `${accent}15` }]}
            onPress={() => setFocusMode('60s')}
          >
            <Text style={[styles.optionText, focusMode === '60s' && { color: accent }]}>1 min</Text>
            <Text style={styles.optionSubText}>Estándar</Text>
          </Pressable>

          <Pressable
            style={[styles.optionBtn, focusMode === '120s' && { borderColor: accent, backgroundColor: `${accent}15` }]}
            onPress={() => setFocusMode('120s')}
          >
            <Text style={[styles.optionText, focusMode === '120s' && { color: accent }]}>2 min</Text>
            <Text style={styles.optionSubText}>Intenso</Text>
          </Pressable>
        </View>

        <Pressable
          style={({ pressed: btnAct }) => [
            styles.startBtn,
            { backgroundColor: accent, opacity: btnAct ? 0.8 : 1 }
          ]}
          onPress={() => setIsConfiguring(false)}
        >
          <Text style={styles.startBtnText}>Iniciar práctica</Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" style={{ marginLeft: 6 }} />
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <View style={styles.gameContainer}>
      {/* Sleek top status panel */}
      <View style={styles.sleekStatusPanel}>
        {focusMode === 'free' ? (
          <View style={{ width: '100%' }}>
            <ProgressBar value={count / 15} color={accent} height={6} />
            <Text style={styles.sleekStatusText}>{count} / 15 palabras completadas</Text>
          </View>
        ) : (
          <View style={{ width: '100%' }}>
            <ProgressBar value={(duration - timeLeft) / duration} color={accent} height={6} />
            <Text style={styles.sleekStatusText}>Tiempo restante: {formatTime(timeLeft)}</Text>
          </View>
        )}
      </View>

      {/* Visual ring area */}
      <View style={styles.playboard}>
        {/* Ring guides */}
        <View style={[styles.ring, { width: 130, height: 130 }]} />
        <View style={[styles.ring, { width: 230, height: 230 }]} />

        {/* Flashing Peripheral Word */}
        {flashWord !== '' && (
          <Animated.View style={[styles.peripheralWordContainer, getPositionCoords(), flashStyle]}>
            <Text style={[styles.peripheralWordText, { color: accent }]}>{flashWord}</Text>
          </Animated.View>
        )}

        {/* Circular timer ring around the eye */}
        {(() => {
          const RING_SIZE = 100;
          const RING_R = 44;
          const circumference = 2 * Math.PI * RING_R;
          const timerProgress = focusMode === 'free'
            ? count / 15
            : (duration - timeLeft) / duration;
          return (
            <View style={styles.timerRingSvg} pointerEvents="none">
              <Svg width={RING_SIZE} height={RING_SIZE}>
                <SvgCircle
                  cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_R}
                  stroke="rgba(255,255,255,0.12)" strokeWidth={4} fill="none"
                />
                <SvgCircle
                  cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_R}
                  stroke={accent} strokeWidth={4} fill="none"
                  strokeDasharray={`${circumference}`}
                  strokeDashoffset={`${circumference * (1 - timerProgress)}`}
                  strokeLinecap="round"
                  rotation={-90} origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
                />
              </Svg>
            </View>
          );
        })()}

        {/* Central target of focus — tap to toggle */}
        <Pressable
          onPress={() => setPlaying(prev => !prev)}
          style={({ pressed: active }) => [
            styles.focalCenterWrapper,
            { transform: [{ scale: active ? 0.95 : 1 }] }
          ]}
        >
          <Animated.View style={[styles.focalCenter, { backgroundColor: accent, shadowColor: accent }, pulseStyle]}>
            <Ionicons name={playing ? 'eye' : 'eye-outline'} size={32} color="#fff" />
          </Animated.View>
        </Pressable>
      </View>

      <View style={styles.tipsSection}>
        <Ionicons name={playing ? 'happy-outline' : 'hand-left-outline'} size={20} color={accent} />
        <Text style={[styles.tipsText, { color: accent }]}>
          {playing 
            ? 'Mira fijamente al ojo central y lee de reojo.' 
            : 'Toca el ojo central para iniciar / pausar el ejercicio.'}
        </Text>
      </View>
    </View>
  );
}

// ─── GAME 2: METHOD OF LOCI (PALACIO DE LA MEMORIA) ───────────────────────────
const LOCI_ROOMS = [
  { id: 'entrance', name: 'Recibidor', rule: 'Lee con una pregunta', hook: 'Una interrogación dorada y enorme espera junto a la puerta de entrada.' },
  { id: 'hall', name: 'Salón de espejos', rule: 'Agrupa las palabras por ideas', hook: 'Los candelabros iluminan racimos de tres palabras en lugar de letras sueltas.' },
  { id: 'library', name: 'Biblioteca', rule: 'Sigue el texto con una guía', hook: 'Las hojas vuelan a gran velocidad detrás de un rayo láser de color púrpura.' },
  { id: 'balcony', name: 'Balcón', rule: 'Amplía lo que ves de un vistazo', hook: 'Un gran telescopio enfoca galaxias de ideas en lugar de estrellas.' },
  { id: 'dome', name: 'Cúpula de cristal', rule: 'Comprueba lo que has entendido', hook: 'Un chorro de luz vierte sobre ti el sentido completo de un párrafo.' },
];

const LOCI_ANSWER = 'Un rayo láser de color púrpura';
const LOCI_OPTIONS = [
  'Un dragón plateado que silba palabras',
  LOCI_ANSWER,
  'Unos candelabros de cristal',
  'Un telescopio que apunta a las galaxias',
];

function LociMemoryPalace({ onComplete }: { onComplete: () => void }) {
  const { accent, tint } = useAppearance();
  const reduced = useReduced();
  const [at, setAt] = useState(0);
  const [picked, pick] = useState<string>();
  const [finishing, finish] = useState(false);
  const room = LOCI_ROOMS[at];

  if (!room) {
    const right = picked === LOCI_ANSWER;
    return (
      <ScrollView key="quiz" contentContainerStyle={frame}>
        <Reveal reduced={reduced} style={{ gap: 14 }}>
          <Text style={u.label}>Recuerda</Text>
          <Text accessibilityRole="header" style={u.h2}>En la biblioteca, ¿qué guiaba a las hojas voladoras?</Text>
          {LOCI_OPTIONS.map((text) => {
            const shown = picked === text;
            const good = shown && right;
            return (
              <Pressable
                key={text}
                accessibilityRole="button"
                disabled={right}
                onPress={() => pick(text)}
                style={({ pressed }) => [u.row, {
                  minHeight: 60, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 18, borderWidth: 1.5,
                  borderColor: good ? '#1F7A4D' : shown ? '#A6402F' : '#163C3020',
                  backgroundColor: good ? '#E2F2E3' : shown ? '#FBE7E1' : pressed ? tint : 'white',
                }]}
              >
                <Text style={[u.body, { flex: 1 }]}>{text}</Text>
                {shown && <Ionicons name={good ? 'checkmark-circle' : 'close-circle'} size={20} color={good ? '#1F7A4D' : '#A6402F'} />}
              </Pressable>
            );
          })}
          {right && (
            <>
              <Text style={u.body}>Has vuelto a esa sala con la mente y la imagen seguía allí. Así funciona un palacio.</Text>
              <Button label="Terminar" icon="checkmark" disabled={finishing} run={() => { finish(true); onComplete(); }} />
            </>
          )}
          {!!picked && !right && (
            <Text accessibilityLiveRegion="polite" style={u.body}>Esa imagen estaba en otra sala, o en ninguna. Prueba otra vez o vuelve a recorrerlas.</Text>
          )}
          {!right && <Link label="Recorrer las salas otra vez" icon="refresh-outline" run={() => { pick(undefined); setAt(0); }} />}
        </Reveal>
      </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView key={room.id} style={{ flex: 1 }} contentContainerStyle={frame}>
        <Reveal reduced={reduced} style={{ gap: 16 }}>
          <View style={[u.card, { padding: 0, gap: 0, overflow: 'hidden' }]}>
            <SceneImage source={lociScene(`leccion_${room.id}`)} label={room.hook} />
            <View style={{ padding: 18, gap: 6 }}>
              <Text style={u.label}>{at + 1} de {LOCI_ROOMS.length} · {room.name}</Text>
              <Text accessibilityRole="header" style={u.h2}>{room.rule}</Text>
              <Text style={u.body}>{room.hook}</Text>
            </View>
          </View>
          <View style={[u.row, { justifyContent: 'center', gap: 6 }]} aria-hidden>
            {LOCI_ROOMS.map((r, i) => (
              <View key={r.id} style={{ width: i === at ? 20 : 7, height: 7, borderRadius: 4, backgroundColor: i === at ? accent : '#CDD4C8' }} />
            ))}
          </View>
        </Reveal>
      </ScrollView>
      <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 12 }}>
        <Button label={at + 1 < LOCI_ROOMS.length ? 'Siguiente sala' : 'Comprobar qué recuerdo'} run={() => setAt(at + 1)} />
      </View>
    </View>
  );
}

// ─── GAME 3: SPEED METRONOME (RITMO SEMÁNTICO) ────────────────────────────────
const SEMANTIC_CHUNKS = [
  'Antes de leer,', 'piensa en una pregunta.', 'Mientras avanzas,',
  'busca la pista', 'que podría resolverla.', 'Si una frase',
  'te resulta confusa,', 'detente un momento', 'y vuelve atrás.',
  'Cuando acabes,', 'cierra el libro.', '¿Qué recuerdas?',
  'Explica la idea', 'con tus palabras', 'y comprueba después',
  'qué detalles faltaban.', 'Al día siguiente,', 'prueba de nuevo',
  'a responder', 'sin mirar.'
];
function SpeedMetronomeGame({ onComplete, accent }: { onComplete: () => void; accent: string }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [wpm, setWpm] = useState(300);
  const [chunkIndex, setChunkIndex] = useState(0);

  const cursorScale = useSharedValue(1);

  // Metronome interval effect
  useEffect(() => {
    if (!isPlaying) return;

    // Calculate delay per chunk: (60 / WPM) * 1000 * average words per chunk (e.g. 2.2 words)
    const delay = (60 / wpm) * 1000 * 2.2;

    const interval = setInterval(() => {
      setChunkIndex((prev) => {
        if (prev >= SEMANTIC_CHUNKS.length - 1) {
          setIsPlaying(false);
          runOnJS(onComplete)();
          return prev;
        }
        return prev + 1;
      });
    }, delay);

    return () => clearInterval(interval);
  }, [isPlaying, wpm]);

  return (
    <View style={styles.gameContainer}>
      <Text style={styles.gameInstructions}>
        Ajusta el metrónomo a tu velocidad deseada y presiona PLAY. Sigue con tus ojos el bloque resaltado de manera silenciosa (sin pronunciar).
      </Text>

      {/* Controls Container */}
      <View style={styles.metronomeControls}>
        <View style={styles.speedConfigRow}>
          <Text style={styles.speedConfigLabel}>Velocidad de Lectura:</Text>
          <View style={styles.wpmAdjuster}>
            <Pressable
              onPress={() => setWpm(prev => Math.max(200, prev - 50))}
              style={styles.adjusterBtn}
            >
              <Ionicons name="remove" size={16} color={COLORS.ink} />
            </Pressable>
            <Text style={[styles.speedConfigValue, { color: accent }]}>{wpm} WPM</Text>
            <Pressable
              onPress={() => setWpm(prev => Math.min(800, prev + 50))}
              style={styles.adjusterBtn}
            >
              <Ionicons name="add" size={16} color={COLORS.ink} />
            </Pressable>
          </View>
        </View>

        {/* Speed Presets Horizontal Row */}
        <View style={styles.presetsWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presetsScroll}>
            {[200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800].map((speed) => {
              const isSelected = speed === wpm;
              return (
                <Pressable
                  key={speed}
                  onPress={() => setWpm(speed)}
                  style={[
                    styles.presetCapsule,
                    isSelected && { backgroundColor: accent, borderColor: accent }
                  ]}
                >
                  <Text style={[styles.presetText, isSelected && { color: '#fff' }]}>
                    {speed}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Play/Pause control button */}
        <Pressable
          style={({ pressed }) => [
            styles.metronomePlayBtn,
            { backgroundColor: isPlaying ? COLORS.ink : accent, transform: [{ scale: pressed ? 0.95 : 1 }] }
          ]}
          onPress={() => setIsPlaying(!isPlaying)}
        >
          <Ionicons name={isPlaying ? 'pause' : 'play'} size={24} color="#fff" />
          <Text style={styles.metronomePlayBtnText}>
            {isPlaying ? 'Pausar Metrónomo' : 'Iniciar Metrónomo'}
          </Text>
        </Pressable>
      </View>

      {/* Text Passage Display Container */}
      <View style={styles.passageDisplay}>
        <ScrollView contentContainerStyle={styles.passageGrid} showsVerticalScrollIndicator={false}>
          {SEMANTIC_CHUNKS.map((chunk, idx) => {
            const isActive = idx === chunkIndex;
            return (
              <Pressable
                key={idx}
                style={[
                  styles.semanticChunkWrapper,
                  isActive && { backgroundColor: accent + '1E', borderColor: accent }
                ]}
                onPress={() => setChunkIndex(idx)}
              >
                <Text
                  style={[
                    styles.semanticChunkText,
                    {
                      color: isActive ? accent : COLORS.ink,
                      fontFamily: isActive ? FONTS.bodyBold : FONTS.body
                    }
                  ]}
                >
                  {chunk}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

// ─── LESSON SUCCESS ──────────────────────────────────────────────────────────
function LessonSuccess({ lesson, onFinish }: { lesson: LessonData; onFinish: () => void }) {
  const { paper, tint } = useAppearance();
  const reduced = useReduced();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <ScrollView contentContainerStyle={[frame, { flexGrow: 1, justifyContent: 'center' }]}>
        <Reveal reduced={reduced} style={{ gap: 18 }}>
          <View style={[u.between, { paddingHorizontal: 18, minHeight: 148, overflow: 'hidden', borderRadius: 26 }]}>
            <Daylight tone={lesson.tone} />
            <Text accessibilityRole="header" style={[u.h1, { flex: 1, fontSize: 28, lineHeight: 34 }]}>Lección completada</Text>
            <Guide name={lesson.mascot} size={100} mood="success" />
          </View>
          <View style={[u.card, u.row, { backgroundColor: tint, borderWidth: 0 }]}>
            <Ionicons name="flash" size={24} color={COLORS.ink} />
            <Text style={u.h2}>+20 XP</Text>
          </View>
          <Button label="Volver a la ruta" run={onFinish} />
        </Reveal>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── VISUAL ANIMATION EXPLANATIONS FOR LESSONS ───────────────────────────────
function LessonVisualExplanation({ lessonId }: { lessonId: string }) {
  if (lessonId === 'z1_lesson') return <FocalVisionIntroAnimation />;
  if (lessonId === 'z3_lesson') return <MetronomeIntroAnimation />;
  return null;
}

function FocalVisionIntroAnimation() {
  const pulse = useSharedValue(1);
  const wordsOpacity = useSharedValue(0.2);
  useEffect(() => {
    pulse.value = withRepeat(withSequence(withTiming(1.2, { duration: 1200 }), withTiming(1, { duration: 1200 })), -1, true);
    wordsOpacity.value = withRepeat(withSequence(withTiming(1, { duration: 1200 }), withTiming(0.2, { duration: 1200 })), -1, true);
  }, []);
  const outerFrameStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }], borderColor: COLORS.focus }));
  const textStyle = useAnimatedStyle(() => ({ opacity: wordsOpacity.value }));
  return (
    <View style={styles.expCard}>
      <Text style={styles.expLabel}>DEMOSTRACIÓN VISUAL: AMPLIACIÓN FOCAL</Text>
      <View style={styles.focalDemoContainer}>
        <Animated.View style={[styles.focalDemoFrame, outerFrameStyle]} />
        <Animated.Text style={[styles.focalDemoWord, { top: 12, left: 16 }, textStyle]}>RÁPIDO</Animated.Text>
        <Animated.Text style={[styles.focalDemoWord, { top: 12, right: 16 }, textStyle]}>AGIL</Animated.Text>
        <Animated.Text style={[styles.focalDemoWord, { bottom: 12, left: 16 }, textStyle]}>LECTOR</Animated.Text>
        <Animated.Text style={[styles.focalDemoWord, { bottom: 12, right: 16 }, textStyle]}>CEREBRO</Animated.Text>
        <View style={[styles.focalDemoCenter, { backgroundColor: COLORS.focus }]}>
          <Ionicons name="eye" size={24} color="#fff" />
          <Text style={styles.focalDemoCenterText}>Mira Fijo</Text>
        </View>
      </View>
      <Text style={styles.expCaption}>Tus ojos se quedan en el centro, mientras tu mente captura las palabras de las esquinas.</Text>
    </View>
  );
}

function MetronomeIntroAnimation() {
  const angle = useSharedValue(-25);
  const activeChunk = useSharedValue(0);
  useEffect(() => {
    angle.value = withRepeat(withSequence(withTiming(25, { duration: 900 }), withTiming(-25, { duration: 900 })), -1, true);
    activeChunk.value = withRepeat(withSequence(withTiming(1, { duration: 900 }), withTiming(2, { duration: 900 })), -1, true);
  }, []);
  const pendStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}deg` }] }));
  const chunk1Style = useAnimatedStyle(() => ({ backgroundColor: activeChunk.value < 1.5 ? COLORS.swift + '22' : 'transparent', borderColor: activeChunk.value < 1.5 ? COLORS.swift : 'transparent' }));
  const chunk2Style = useAnimatedStyle(() => ({ backgroundColor: activeChunk.value >= 1.5 ? COLORS.swift + '22' : 'transparent', borderColor: activeChunk.value >= 1.5 ? COLORS.swift : 'transparent' }));
  return (
    <View style={styles.expCard}>
      <Text style={styles.expLabel}>DEMOSTRACIÓN VISUAL: RITMO SEMÁNTICO</Text>
      <View style={styles.swiftDemoContainer}>
        <View style={styles.metronomeDemoBase}>
          <Animated.View style={[styles.metronomeDemoPendulum, pendStyle]}><View style={styles.metronomeDemoWeight} /></Animated.View>
          <View style={styles.metronomeDemoDot} />
        </View>
        <View style={styles.swiftDemoChunks}>
          <Animated.View style={[styles.swiftDemoChunk, chunk1Style]}><Text style={styles.swiftDemoText}>Tus ojos dan</Text></Animated.View>
          <Animated.View style={[styles.swiftDemoChunk, chunk2Style]}><Text style={styles.swiftDemoText}>saltos rítmicos</Text></Animated.View>
        </View>
      </View>
      <Text style={styles.expCaption}>El metrónomo guía tu mirada en saltos rítmicos uniformes saltando palabras inútiles.</Text>
    </View>
  );
}

const frame = {
  width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 32, gap: 18,
} as const;

const styles = StyleSheet.create({

  // PLAY GAME GENERAL
  gameContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    alignItems: 'center',
    maxWidth: 500,
    alignSelf: 'center',
    width: '100%',
  },
  configContainer: {
    width: '100%',
    maxWidth: 400,
    paddingHorizontal: 20,
    paddingVertical: 30,
    alignItems: 'center',
    alignSelf: 'center',
    flexGrow: 1,
  },
  configTitle: {
    fontFamily: FONTS.heading,
    fontSize: 22,
    color: COLORS.ink,
    textAlign: 'center',
    marginBottom: 8,
  },
  configSubtitle: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.inkLight,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 28,
  },
  sectionLabel: {
    fontFamily: FONTS.headingBold,
    fontSize: 12,
    color: COLORS.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    width: '100%',
    justifyContent: 'center',
    marginBottom: 32,
  },
  optionBtn: {
    width: '46%',
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  optionText: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.ink,
  },
  optionSubText: {
    fontFamily: FONTS.body,
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 2,
  },
  startBtn: {
    height: 52,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  startBtnText: {
    fontFamily: FONTS.headingBold,
    fontSize: 15,
    color: '#fff',
  },
  sleekStatusPanel: {
    width: '100%',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 1,
  },
  sleekStatusText: {
    fontFamily: FONTS.headingSemi,
    fontSize: 11,
    color: COLORS.inkLight,
    textAlign: 'center',
    marginTop: 8,
  },
  tipsSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 36,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    maxWidth: 320,
  },
  tipsText: {
    fontFamily: FONTS.headingSemi,
    fontSize: 11,
    flex: 1,
    textAlign: 'center',
  },
  gameInstructions: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.inkLight,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
  },

  // GAME 1: PERIPHERAL TARGET
  playboard: {
    width: '100%',
    maxWidth: 290,
    aspectRatio: 1,
    borderRadius: 999,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.04,
    shadowRadius: 16,
    elevation: 3,
  },
  ring: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
  },
  peripheralWordContainer: {
    position: 'absolute',
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#FAFAF9',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  peripheralWordText: {
    fontFamily: FONTS.headingBold,
    fontSize: 13,
    letterSpacing: 1.5,
  },
  timerRingSvg: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9,
  },
  focalCenterWrapper: {
    zIndex: 10,
  },
  focalCenter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 10,
    elevation: 5,
  },

  // GAME 2: METHOD OF LOCI

  // GAME 3: SPEED METRONOME
  metronomeControls: {
    width: '100%',
    backgroundColor: '#fff',
    borderWidth: 1.2,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  speedConfigRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  speedConfigLabel: {
    fontFamily: FONTS.headingSemi,
    fontSize: 13,
    color: COLORS.muted,
  },
  speedConfigValue: {
    fontFamily: FONTS.headingBold,
    fontSize: 16,
  },
  wpmAdjuster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  adjusterBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetsWrapper: {
    marginBottom: 16,
    width: '100%',
  },
  presetsScroll: {
    paddingVertical: 4,
    gap: 8,
  },
  presetCapsule: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: COLORS.border,
    backgroundColor: '#fff',
    minWidth: 54,
    alignItems: 'center',
  },
  presetText: {
    fontFamily: FONTS.headingSemi,
    fontSize: 12,
    color: COLORS.ink,
  },
  metronomePlayBtn: {
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  metronomePlayBtnText: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: '#fff',
  },
  passageDisplay: {
    flex: 1,
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 20,
  },
  passageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 20,
  },
  semanticChunkWrapper: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  semanticChunkText: {
    fontSize: 14,
    lineHeight: 20,
  },

  // SUCCESS STATE CELEBRATION
  expCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    marginVertical: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  expLabel: {
    fontFamily: FONTS.headingBold,
    fontSize: 11,
    color: COLORS.inkLight,
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  expCaption: {
    fontFamily: FONTS.body,
    fontSize: 11,
    color: COLORS.muted,
    lineHeight: 16,
    marginTop: 12,
  },
  focalDemoContainer: {
    height: 120,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  focalDemoFrame: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  focalDemoCenter: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  focalDemoCenterText: {
    fontFamily: FONTS.headingBold,
    fontSize: 9,
    color: '#fff',
    marginTop: 2,
  },
  focalDemoWord: {
    position: 'absolute',
    fontFamily: FONTS.headingBold,
    fontSize: 10,
    color: COLORS.inkLight,
  },
  swiftDemoContainer: {
    height: 120,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 16,
  },
  metronomeDemoBase: {
    width: 60,
    height: 80,
    backgroundColor: '#E2E8F0',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 6,
  },
  metronomeDemoPendulum: {
    width: 3,
    height: 50,
    backgroundColor: COLORS.ink,
    position: 'absolute',
    top: 10,
    alignItems: 'center',
  },
  metronomeDemoWeight: {
    width: 10,
    height: 10,
    backgroundColor: COLORS.swift,
    borderRadius: 5,
    position: 'absolute',
    top: 15,
  },
  metronomeDemoDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.ink,
  },
  swiftDemoChunks: {
    flex: 1,
    gap: 10,
  },
  swiftDemoChunk: {
    borderRadius: 8,
    borderWidth: 1.5,
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  swiftDemoText: {
    fontFamily: FONTS.headingSemi,
    fontSize: 11,
    color: COLORS.ink,
  },
});
