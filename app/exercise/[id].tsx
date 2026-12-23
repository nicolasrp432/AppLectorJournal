import React, { useState, useRef } from 'react';
import {
  View, Text, ScrollView, Pressable, StyleSheet, Modal,
} from 'react-native';
import { XPBanner } from '../../components/ui/XPBanner';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Icon as Ionicons } from '../../components/ui/Icon';
import { Daylight } from '../../components/quests/Daylight';
import { Guide } from '../../components/quests/Guide';
import { Button, Link, choiceProps, font, ink, u, useReduced } from '../../components/quests/ui';
import { useAppearance } from '../../components/quests/useAppearance';
import { AIChatbot } from '../../components/ui/AIChatbot';

import { EXERCISES } from '../../constants/exercises';
import { getLevel } from '../../constants/difficulty';
import { isReadingExercise, MAX_READING_LIVES, PRACTICE_MODE_XP_FACTOR, REFUND_COMPREHENSION_THRESHOLD } from '../../constants/lives';
import { ReadingLives } from '../../components/ReadingLives';
import { adaptLevel } from '../../lib/adaptLevel';
import { assess, canPassQuiz, isFreePractice } from '../../lib/assessment';
import { useLeagueStore } from '../../store/useLeagueStore';
import { getGoal, type Calibration, type ReadingGoalId } from '../../lib/readingGoals';

import { useProfileStore } from '../../store/useProfileStore';
import { useProgressStore } from '../../store/useProgressStore';
import { useSessionStore } from '../../store/useSessionStore';
import { useNodeStore } from '../../store/useNodeStore';
import { useLibraryStore } from '../../store/useLibraryStore';
import { useAchievementsStore } from '../../store/useAchievementsStore';
import { useRewardsStore } from '../../store/useRewardsStore';
import { usePrefsStore } from '../../store/usePrefsStore';
import { supabase } from '../../lib/supabase';
import { AchievementToast } from '../../components/ui/AchievementToast';

import { SchulteGrid } from '../../components/exercises/SchulteGrid';
import { FocalReadingExercise } from '../../components/exercises/FocalReading';
import { WordSpanExercise } from '../../components/exercises/WordSpan';
import { LociExercise } from '../../components/exercises/LociExercise';
import { ComprehensionExercise } from '../../components/exercises/ComprehensionEx';
import { BossExercise } from '../../components/exercises/BossExercise';
import { FreeReadingExercise } from '../../components/exercises/FreeReading';
import { ClassicWarmup } from '../../components/quests/ClassicWarmup';
import { ExerciseDemo } from '../../components/quests/ExerciseDemo';
import { ReadingSpeedTest } from '../../components/exercises/ReadingSpeedTest';
import { FocusCircle } from '../../components/exercises/FocusCircle';

import type { ExerciseId } from '../../types/db';

type Phase = 'intro' | 'playing' | 'result';

interface RawResult {
  time?: number;
  errors?: number;
  size?: number;
  wpm?: number;
  configuredWpm?: number;
  omitted?: number;
  assisted?: boolean;
  mode?: string;
  comprehension?: number;
  correct?: number;
  total?: number;
  score?: number;
  defeated?: boolean;
  rounds?: number;
  /** Objetivo metacognitivo declarado antes de leer (solo lecturas). */
  goal?: ReadingGoalId;
  /** Ritmo que ese objetivo sugería, para el contraste de calibración. */
  targetWpm?: number;
}

interface BuiltResult {
  passed: boolean;
  headline: string | null;
  xpEarned: number;
  stats: { icon: string; value: string | number; unit: string; label: string; color: string }[];
  insight: string;
}

export default function ExerciseScreen() {
  const { id, nodeId, palaceId, level, mode } = useLocalSearchParams<{ id: string; nodeId?: string; palaceId?: string; level?: string; mode?: string }>();
  const practiceOnly = isFreePractice(mode);
  const finishing = useRef(false);
  const starting = useRef(false);
  const exerciseId = (id ?? 'schulte') as ExerciseId;
  // Nivel fijo pasado por el nodo de la ruta (dificultad creciente). Si no viene,
  // los ejercicios usan sus valores por defecto / el nivel adaptativo.
  const pinnedLevel = level != null && level !== ''
    ? Math.max(1, parseInt(String(level), 10) || 1)
    : undefined;
  const exercise = EXERCISES[exerciseId];
  const [showAIChat, setShowAIChat] = useState(false);
  const reduced = useReduced();
  const { accent, paper } = useAppearance();

  const {
    addXP,
    fetchDailySessionsCount,
    canStartSession,
    incrementSessionCountLocal,
    isPremium,
    fetchReadingLives,
    canStartReading,
    consumeReadingLife,
    refundReadingLifeIfQualified,
    readingLives,
    nextLifeAt,
  } = useProfileStore();

  const isReading = isReadingExercise(exerciseId);
  const showLives = !practiceOnly && isReading && !isPremium();

  const { get: getProgress, update: updateProgress } = useProgressStore();
  const { insert: insertSession }          = useSessionStore();
  const { completeNode }                   = useNodeStore();
  const { checkAll }                       = useAchievementsStore();

  const [phase, setPhase]                  = useState<Phase>('intro');
  const [result, setResult]                = useState<BuiltResult | null>(null);
  const [newAchievements, setNewAchievements] = useState<string[]>([]);
  const [showLimitModal, setShowLimitModal]   = useState(false);
  const [showLivesModal, setShowLivesModal]   = useState(false);
  const [practiceMode, setPracticeMode]       = useState(false);
  const [livesNote, setLivesNote]             = useState<string | null>(null);
  const [calibration, setCalibration]         = useState<Calibration | null>(null);

  React.useEffect(() => {
    if (practiceOnly) return;
    fetchDailySessionsCount();
    fetchReadingLives();
  }, [practiceOnly]);

  // Customizable parametric states for exercises. Cuando el nodo fija un nivel,
  // se inicializan desde la tabla de dificultad (constants/difficulty.ts).
  const [schulteSize, setSchulteSize] = useState<number>(
    pinnedLevel ? getLevel('schulte', pinnedLevel).size : 5);
  const [wordSpanCount, setWordSpanCount] = useState<number>(
    pinnedLevel ? getLevel('wordspan', pinnedLevel).count : 6);
  const [wordSpanInterval, setWordSpanInterval] = useState<number>(
    pinnedLevel ? getLevel('wordspan', pinnedLevel).show_ms : 1100);
  const [lociCount, setLociCount] = useState<number>(
    pinnedLevel ? getLevel('loci', pinnedLevel).count : 5);
  const [readingWpm, setReadingWpm] = useState<number>(
    pinnedLevel ? getLevel('reading', pinnedLevel).wpm : 280);
  const [readingMode, setReadingMode] = useState<'rsvp' | 'guide' | 'chunk'>('rsvp');

  if (!exercise) {
    router.back();
    return null;
  }

  // Default intensity config per exercise
  const defaultConfig: Record<string, any> = {
    schulte:      { size: 5 },
    reading:      { wpm: 280, mode: 'rsvp' },
    wordspan:     { level: 6, showMs: 1100, distractors: 4 },
    loci:         { count: 5 },
    comprehension:{},
    boss:         {},
    freereading:  {},
  };
  const config = defaultConfig[exerciseId] ?? {};

  const handleFinish = async (resultData: RawResult) => {
    if (finishing.current) return;
    finishing.current = true;
    const measured = assess(exerciseId, resultData);
    const raw = { ...resultData, comprehension: measured.comprehension ?? undefined, wpm: measured.wpm ?? undefined };
    const built = buildResult(exerciseId, exercise, raw);
    // Las prácticas explícitas nunca consumen vidas ni generan créditos, historial o desbloqueos.
    if (practiceOnly || raw.assisted || (measured.score === null && exerciseId !== 'focus_circle')) {
      setResult({ ...built, xpEarned: 0 });
      setLivesNote(practiceOnly ? 'Práctica libre · sin cambios en tu progreso'
        : raw.assisted ? 'Con pista · sin nota ni cambios en tu progreso' : 'Intento incompleto · no se ha puntuado');
      setCalibration(null);
      setPhase('result');
      return;
    }
    // El esquema inicial solo acepta "reading" para las modalidades de lectura.
    const dbExerciseId = exerciseId === 'reading_test' || exerciseId === 'freereading' ? 'reading' : exerciseId;
    const prog = getProgress(dbExerciseId);
    // Modo práctica (lectura sin vidas): XP reducido.
    if (isReading && practiceMode) {
      built.xpEarned = Math.floor(built.xpEarned * PRACTICE_MODE_XP_FACTOR);
    }
    setResult(built);
    // La lectura se rige por vidas, no por el cupo diario de 3 sesiones.
    if (!isReading) {
      incrementSessionCountLocal();
    }

    // Mensaje contextual de vidas para la pantalla de resultado.
    if (isReading && !isPremium()) {
      if (practiceMode) {
        setLivesNote('Modo práctica · XP reducido (no gastaste vidas)');
      } else if ((raw.comprehension ?? 0) >= REFUND_COMPREHENSION_THRESHOLD) {
        setLivesNote('💚 +1 vida por tu comprensión ≥80%');
      } else {
        setLivesNote('Has usado 1 vida de lectura');
      }
    } else {
      setLivesNote(null);
    }

    if (raw.goal && measured.comprehension !== null) {
      const goal = getGoal(raw.goal);
      const met = measured.comprehension >= goal.passThreshold;
      setCalibration({
        met, verdict: met ? 'on_target' : 'over_confident',
        message: met ? `Alcanzaste el objetivo «${goal.label}» en estas preguntas.`
                     : 'Repasa la idea central y vuelve a explicarla con tus palabras.',
      });
    } else {
      setCalibration(null);
    }

    // Completar un temporizador no mide atención, ni debe alterar Schulte.
    if (measured.score !== null && exerciseId !== 'focus_circle') {
      const clampedScore = measured.score;

      const adapt = adaptLevel(
        dbExerciseId as ExerciseId,
        clampedScore,
        prog.current_level,
        prog.mastery,
        prog.last_score,
      );
      // Si el nodo fijó un nivel y se superó, el progreso refleja ese logro
      // (nunca baja por debajo del nivel pinneado alcanzado).
      const effectiveLevel = built.passed && pinnedLevel
        ? Math.max(adapt.newLevel, pinnedLevel)
        : adapt.newLevel;

      await insertSession({
        exercise_id: dbExerciseId as ExerciseId,
        level: pinnedLevel ?? prog.current_level,
        started_at: null,
        finished_at: new Date().toISOString(),
        score: clampedScore,
        errors: raw.errors ?? ((raw.total ?? 0) - (raw.correct ?? 0)),
        time_seconds: raw.time ?? 0,
        wpm: measured.wpm,
        comprehension: measured.comprehension,
        xp_earned: built.xpEarned,
      });

      await updateProgress(dbExerciseId as ExerciseId, {
        current_level: effectiveLevel,
        best_score: Math.max(prog.best_score, clampedScore),
        last_score: clampedScore,
        total_sessions: prog.total_sessions + 1,
        mastery: adapt.newMastery,
      });
    }

    await addXP(built.xpEarned);

    // El mismo XP alimenta la liga semanal. Va por RPC (el cliente no puede
    // escribir `weekly_xp`) y sin await: la clasificación llegará por Realtime
    // y no debe retrasar la pantalla de resultado.
    void useLeagueStore.getState().addXp(built.xpEarned);

    // Mark node complete in the learning path
    if (nodeId && built.passed) {
      await completeNode(nodeId);
    }

    // Premio a la calidad: comprensión >= 80% devuelve 1 vida (no en práctica,
    // que no consumió ninguna). El umbral se valida dentro de la acción.
    if (isReading && !practiceMode) {
      await refundReadingLifeIfQualified(raw.comprehension ?? 0);
    }

    // Update streak server-side (no-op when offline / no session)
    const { data: authData } = await supabase.auth.getSession();
    if (authData.session) {
      await supabase.rpc('update_streak', { p_user_id: authData.session.user.id });
    }

    // Check for newly unlocked achievements
    const profile  = useProfileStore.getState().profile;
    const sessions = useSessionStore.getState().sessions;
    const progress = useProgressStore.getState().all;
    const library  = useLibraryStore.getState().items;
    if (profile) {
      const newly = await checkAll({ profile, sessions, progress, library });
      setNewAchievements(newly);
    }

    setPhase('result');
  };

  const quit = () => router.back();

  let content;
  if (phase === 'intro') {
    content = (
      <>
        <ExerciseIntro
          exercise={exercise}
          practiceOnly={practiceOnly}
          palaceId={palaceId}
          livesBanner={showLives ? <ReadingLives lives={readingLives} nextLifeAt={nextLifeAt} /> : null}
          onStart={async () => {
            if (practiceOnly) { setPhase('playing'); return; }
            if (starting.current) return;
            if (isReading) {
              // Lectura: regida por vidas (premium ignora el sistema).
              if (!canStartReading()) {
                setShowLivesModal(true);
                return;
              }
              starting.current = true;
              const accepted = await consumeReadingLife();
              starting.current = false;
              if (!accepted) { setShowLivesModal(true); return; }
              setPracticeMode(false);
              setPhase('playing');
            } else if (!canStartSession()) {
              setShowLimitModal(true);
            } else {
              setPhase('playing');
            }
          }}
          onBack={() => router.back()}
          schulteSize={schulteSize}
          setSchulteSize={setSchulteSize}
          wordSpanCount={wordSpanCount}
          setWordSpanCount={setWordSpanCount}
          wordSpanInterval={wordSpanInterval}
          setWordSpanInterval={setWordSpanInterval}
          lociCount={lociCount}
          setLociCount={setLociCount}
          readingWpm={readingWpm}
          setReadingWpm={setReadingWpm}
          readingMode={readingMode}
          setReadingMode={setReadingMode}
        />

        <Notice visible={showLimitModal} title="Sesiones de hoy" close={() => setShowLimitModal(false)}>
          <Text style={u.body}>
            Has completado las tres sesiones gratuitas de hoy. Mañana tendrás otras tres.
          </Text>
          <Button
            label="Entrenar sin límites (PRO)"
            run={() => { setShowLimitModal(false); router.push('/(tabs)/tienda'); }}
          />
          <Button secondary icon="arrow-back" label="Volver" run={() => setShowLimitModal(false)} />
        </Notice>

        {/* Vidas de lectura agotadas (regulador suave + modo práctica) */}
        <Notice visible={showLivesModal} title="Sin vidas de lectura" close={() => setShowLivesModal(false)}>
          <ReadingLives lives={readingLives} nextLifeAt={nextLifeAt} />
          <Text style={u.body}>
            Recuperas una vida cada 30 minutos, hasta {MAX_READING_LIVES}. También puedes practicar ahora con XP reducido.
          </Text>
          <Button
            icon="book-outline"
            label="Practicar con XP reducido"
            run={() => { setShowLivesModal(false); setPracticeMode(true); setPhase('playing'); }}
          />
          <Button
            secondary
            label="Entrenar sin límites (PRO)"
            run={() => { setShowLivesModal(false); router.push('/(tabs)/tienda'); }}
          />
          <Link label="Esperar" run={() => setShowLivesModal(false)} />
        </Notice>
      </>
    );
  } else if (phase === 'result' && result) {
    content = (
      <ExerciseResult
        exercise={exercise}
        result={result}
        newAchievements={newAchievements}
        livesNote={livesNote}
        calibration={calibration}
        onContinue={() => router.back()}
        onRetry={() => {
          finishing.current = false;
          setResult(null);
          setPhase(practiceOnly ? 'playing' : 'intro');
          setNewAchievements([]);
          setLivesNote(null);
        }}
      />
    );
  } else {
    // Playing
    switch (exerciseId) {
      case 'reading_test':
        content = <ReadingSpeedTest accent={accent} onFinish={handleFinish} onQuit={quit} />;
        break;
      case 'focus_circle':
        content = <FocusCircle accent={accent} onFinish={handleFinish} onQuit={quit} />;
        break;
      case 'schulte': {
        // Un nodo con nivel fijo manda; si no, usa el nivel adaptativo guardado.
        const currentLevel = pinnedLevel ?? getProgress('schulte').current_level;
        content = (
          <SchulteGrid
            size={schulteSize}
            accent={accent}
            inverse={currentLevel >= 5}
            showQuadrantHint={currentLevel >= 3}
            onFinish={handleFinish}
            onQuit={quit}
          />
        );
        break;
      }
      case 'reading':
        content = <FocalReadingExercise practiceOnly={practiceOnly} initialWpm={readingWpm} initialMode={readingMode} accent={accent} onFinish={handleFinish} onQuit={quit} />;
        break;
      case 'wordspan':
        content = <WordSpanExercise level={wordSpanCount} showMs={wordSpanInterval} distractorCount={config.distractors} accent={accent} onFinish={handleFinish} onQuit={quit} />;
        break;
      case 'loci': {
        // El modo de recuerdo y el recuerdo demorado se derivan del nivel
        // (constants/difficulty.ts): reconocimiento → libre → ordenado →
        // ordenado+demorado, que alimenta el repaso espaciado SM-2.
        const lociLevel = pinnedLevel ?? getProgress('loci').current_level;
        const lociCfg = getLevel('loci', lociLevel);
        content = (
          <LociExercise
            count={lociCount}
            palaceId={palaceId}
            practiceOnly={practiceOnly}
            recallMode={lociCfg.recall}
            delayed={lociCfg.delayed}
            onFinish={handleFinish}
            onQuit={quit}
          />
        );
        break;
      }
      case 'comprehension':
        content = <ComprehensionExercise practiceOnly={practiceOnly} length={getLevel('comprehension', pinnedLevel ?? getProgress('comprehension').current_level).length} accent={accent} onFinish={handleFinish} onQuit={quit} />;
        break;
      case 'boss':
        content = <BossExercise level={pinnedLevel ?? 1} onFinish={handleFinish} onQuit={quit} />;
        break;
      case 'freereading':
        content = <FreeReadingExercise accent={accent} onFinish={handleFinish} onQuit={quit} />;
        break;
      default:
        content = <FocalReadingExercise practiceOnly={practiceOnly} accent={accent} onFinish={handleFinish} onQuit={quit} />;
        break;
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: paper }}>
      <View style={{ flex: 1 }}>
        {content}
      </View>

      <SafeAreaView edges={['bottom']} style={aiStyles.helpBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={phase === 'playing' ? 'Abrir tutor. La actividad seguirá en curso.' : 'Abrir tutor'}
          onPress={() => setShowAIChat(true)}
          style={({ pressed }) => [aiStyles.open, pressed && { opacity: 0.65 }]}
        >
          <Ionicons name="chatbubbles-outline" size={20} color="#123e34" />
          <Text style={aiStyles.title}>Tutor de lectura</Text>
          {phase === 'playing' && <Text style={aiStyles.note}>La actividad sigue en curso</Text>}
        </Pressable>
      </SafeAreaView>

      {showAIChat && (
        <Modal visible animationType={reduced ? 'none' : 'fade'} onRequestClose={() => setShowAIChat(false)}>
          <SafeAreaView style={aiStyles.chat}>
            <AIChatbot mode="modal" exerciseId={exerciseId} onClose={() => setShowAIChat(false)} />
          </SafeAreaView>
        </Modal>
      )}
    </View>
  );
}

// ─── Intro screen ─────────────────────────────────────────────────────────────

function Notice({ visible, title, close, children }: {
  visible: boolean;
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const reduced = useReduced();
  return (
    <Modal visible={visible} transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: '#0B241EA6', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
        <View accessibilityViewIsModal style={[u.card, { width: '100%', maxWidth: 400, padding: 22 }]}>
          <View style={u.between}>
            <Text accessibilityRole="header" style={[u.h2, { flex: 1 }]}>{title}</Text>
            <Guide name="calm" size={64} />
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

/** Una pregunta de configuración con sus opciones a la vista. */
function Setting<T extends string | number>({ label, options, value, onChange, note }: {
  label: string;
  options: { val: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  note?: string;
}) {
  const { accent, tint } = useAppearance();
  return (
    <View style={{ gap: 9 }}>
      <Text style={[u.body, { fontFamily: font.bodyBold }]}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
        {options.map((o) => {
          const on = o.val === value;
          return (
            <Pressable
              key={o.val}
              {...choiceProps(on)}
              onPress={() => onChange(o.val)}
              style={({ pressed }) => ({
                minWidth: 48, minHeight: 46, paddingHorizontal: 14, borderRadius: 15,
                alignItems: 'center', justifyContent: 'center',
                backgroundColor: on ? accent : tint, opacity: pressed ? 0.7 : 1,
              })}
            >
              <Text style={{ fontFamily: font.bodyBold, fontSize: 14, color: on ? 'white' : ink }}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {!!note && <Text style={u.note}>{note}</Text>}
    </View>
  );
}

const plain = (values: number[], unit = '') => values.map((val) => ({ val, label: `${val}${unit}` }));

function ExerciseIntro({
  exercise, practiceOnly, palaceId,
  onStart,
  onBack,
  livesBanner,
  schulteSize,
  setSchulteSize,
  wordSpanCount,
  setWordSpanCount,
  wordSpanInterval,
  setWordSpanInterval,
  lociCount,
  setLociCount,
  readingWpm,
  setReadingWpm,
  readingMode,
  setReadingMode,
}: {
  exercise: typeof EXERCISES[string];
  practiceOnly: boolean;
  palaceId?: string;
  onStart: () => void;
  onBack: () => void;
  livesBanner?: React.ReactNode;
  schulteSize: number;
  setSchulteSize: (val: number) => void;
  wordSpanCount: number;
  setWordSpanCount: (val: number) => void;
  wordSpanInterval: number;
  setWordSpanInterval: (val: number) => void;
  lociCount: number;
  setLociCount: (val: number) => void;
  readingWpm: number;
  setReadingWpm: (val: number) => void;
  readingMode: 'rsvp' | 'guide' | 'chunk';
  setReadingMode: (val: 'rsvp' | 'guide' | 'chunk') => void;
}) {
  const { paper, tint } = useAppearance();
  const lociPalace = usePrefsStore(s => s.prefs.loci_palace) || 'casa';
  const { update: updatePrefs } = usePrefsStore();
  // Un palacio elegido ya trae su recorrido: no hay tema ni cantidad que ajustar.
  const showSettings = exercise.id === 'loci'
    ? !practiceOnly && !palaceId
    : ['schulte', 'wordspan', 'reading'].includes(exercise.id);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: paper }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={frame}>
        <View style={u.between}>
          <Link label="Volver" icon="arrow-back" run={onBack} />
          <Text style={u.label}>{practiceOnly ? 'Práctica libre' : `+${exercise.xp} XP`}</Text>
        </View>
        <View style={u.between}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text accessibilityRole="header" style={[u.h1, { fontSize: 32, lineHeight: 38 }]}>{exercise.title}</Text>
            <Text style={u.note}>{exercise.category} · {exercise.duration} · {exercise.difficulty}</Text>
          </View>
          <Guide name={exercise.mascot} size={84} interactive />
        </View>

        {livesBanner}

        <View style={{ gap: 6 }}>
          <ExerciseDemo id={exercise.id} />
          <ClassicWarmup id={exercise.id} />
        </View>

        <View style={u.card}>
          {exercise.steps.map((step, i) => (
            <View key={step} style={[u.row, { alignItems: 'flex-start', gap: 12 }]}>
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.bodyBold, fontSize: 14, color: ink }}>{i + 1}</Text>
              </View>
              <Text style={[u.body, { flex: 1 }]}>{step}</Text>
            </View>
          ))}
        </View>

        {showSettings && (
          <View style={[u.card, { gap: 20 }]}>
            {exercise.id === 'schulte' && (
              <Setting
                label="Tamaño de la cuadrícula"
                options={[3, 4, 5, 6].map((n) => ({ val: n, label: `${n} × ${n}` }))}
                value={schulteSize}
                onChange={setSchulteSize}
                note={`Encuentra los ${schulteSize * schulteSize} números en orden.`}
              />
            )}
            {exercise.id === 'wordspan' && (
              <>
                <Setting label="Palabras" options={plain([3, 4, 5, 6, 7, 8, 9, 10])} value={wordSpanCount} onChange={setWordSpanCount} />
                <Setting
                  label="Tiempo por palabra"
                  options={[500, 800, 1100, 1500, 2000].map((val) => ({ val, label: `${(val / 1000).toFixed(1).replace('.', ',')} s` }))}
                  value={wordSpanInterval}
                  onChange={setWordSpanInterval}
                />
              </>
            )}
            {exercise.id === 'loci' && (
              <>
                <Setting
                  label="Recorrido"
                  options={[
                    { val: 'casa', label: 'Casa' },
                    { val: 'oficina', label: 'Oficina' },
                    { val: 'naturaleza', label: 'Naturaleza' },
                    { val: 'cuerpo', label: 'Cuerpo' },
                    { val: 'mano', label: 'Mano' },
                  ]}
                  value={lociPalace as string}
                  onChange={(val) => updatePrefs({ loci_palace: val as any })}
                />
                <Setting label="Objetos" options={plain([3, 4, 5, 6, 7, 8])} value={lociCount} onChange={setLociCount} />
              </>
            )}
            {exercise.id === 'reading' && (
              <>
                <Setting
                  label="Cómo aparece el texto"
                  options={[
                    { val: 'rsvp' as const, label: 'Palabra a palabra' },
                    { val: 'guide' as const, label: 'Con guía' },
                    { val: 'chunk' as const, label: 'Por grupos' },
                  ]}
                  value={readingMode}
                  onChange={setReadingMode}
                />
                <Setting
                  label="Palabras por minuto"
                  options={plain([200, 300, 400, 500, 600, 700])}
                  value={readingWpm}
                  onChange={setReadingWpm}
                  note="Puedes cambiarlo mientras lees."
                />
              </>
            )}
          </View>
        )}

        {exercise.id === 'loci' && !palaceId && (
          <Link label="Usar un palacio propio" icon="business-outline" run={() => router.push('/loci/view' as any)} />
        )}

        <Text style={u.note}>{exercise.whyEffective ?? exercise.description}</Text>
      </ScrollView>

      <View style={footer}>
        <Button label="Empezar ejercicio" run={onStart} />
      </View>
    </SafeAreaView>
  );
}

// ─── Result screen ────────────────────────────────────────────────────────────

function ExerciseResult({ exercise, result, newAchievements, livesNote, calibration, onContinue, onRetry }: {
  exercise: typeof EXERCISES[string];
  result: BuiltResult;
  newAchievements: string[];
  livesNote?: string | null;
  /** Contraste entre el objetivo declarado antes de leer y lo logrado. */
  calibration?: Calibration | null;
  onContinue: () => void;
  onRetry: () => void;
}) {
  const { paper, tint } = useAppearance();
  const { owned, consume } = useRewardsStore();
  const { addXP } = useProfileStore();
  const hasDoubleXp = result.xpEarned > 0 && owned.includes('pw-xp2x') && result.passed;
  const [xp2xActivated, setXp2xActivated] = React.useState(false);
  const [showBanner, setShowBanner]           = React.useState(false);
  const [achievementIdx, setAchievementIdx]   = React.useState(0);
  const [showAchievement, setShowAchievement] = React.useState(newAchievements.length > 0);

  React.useEffect(() => {
    const b = setTimeout(() => { if (result.passed && result.xpEarned > 0) setShowBanner(true); }, 800);
    return () => clearTimeout(b);
  }, []);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: paper }}>
      <ScrollView contentContainerStyle={frame}>
        <View style={[u.between, { paddingHorizontal: 18, minHeight: 132, overflow: 'hidden', borderRadius: 26 }]}>
          <Daylight tone={result.passed ? 'estuary' : 'dusk'} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={u.label}>{exercise.title}</Text>
            <Text accessibilityRole="header" style={u.h2}>
              {result.headline ?? (result.passed ? 'Ejercicio completado' : 'Casi. Inténtalo otra vez')}
            </Text>
          </View>
          <Guide name={exercise.mascot} size={92} mood={result.passed ? 'success' : 'retry'} />
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {result.stats.map((s) => (
            <View key={s.label} style={[u.card, { flexGrow: 1, flexBasis: '45%', padding: 16, gap: 2 }]}>
              <Text style={u.h2}>
                {s.value}<Text style={u.note}> {s.unit}</Text>
              </Text>
              <Text style={u.note}>{s.label}</Text>
            </View>
          ))}
        </View>

        {!!livesNote && <Text style={u.body}>{livesNote}</Text>}
        {calibration && (
          <View style={[u.row, { alignItems: 'flex-start' }]}>
            <Ionicons name={calibration.met ? 'checkmark-circle' : 'compass-outline'} size={20} color={ink} />
            <Text style={[u.body, { flex: 1 }]}>{calibration.message}</Text>
          </View>
        )}

        {result.passed && result.xpEarned > 0 && (
          <View style={[u.card, { backgroundColor: tint, borderWidth: 0 }]}>
            <View style={u.row}>
              <Ionicons name="flash" size={24} color={ink} />
              <Text style={u.h2}>+{xp2xActivated ? result.xpEarned * 2 : result.xpEarned} XP</Text>
            </View>
            {hasDoubleXp && !xp2xActivated && (
              <Button
                secondary
                icon="sparkles-outline"
                label="Usar potenciador: XP × 2"
                run={async () => {
                  setXp2xActivated(true);
                  consume('pw-xp2x');
                  await addXP(result.xpEarned);
                  // El XP duplicado también cuenta para la liga; si no, el
                  // potenciador subiría el nivel pero no la clasificación.
                  void useLeagueStore.getState().addXp(result.xpEarned);
                }}
              />
            )}
          </View>
        )}

        {!!result.insight && (
          <View style={[u.row, { alignItems: 'flex-start' }]}>
            <Ionicons name="bulb-outline" size={20} color={ink} />
            <Text style={[u.body, { flex: 1 }]}>{result.insight}</Text>
          </View>
        )}
      </ScrollView>

      {showBanner && (
        <XPBanner amount={result.xpEarned} onDone={() => setShowBanner(false)} />
      )}
      {showAchievement && newAchievements[achievementIdx] && (
        <AchievementToast
          achievementId={newAchievements[achievementIdx]}
          onDone={() => {
            const next = achievementIdx + 1;
            if (next < newAchievements.length) {
              setAchievementIdx(next);
            } else {
              setShowAchievement(false);
            }
          }}
        />
      )}

      <View style={[footer, { gap: 8 }]}>
        <Button label="Continuar" run={onContinue} />
        <Button secondary icon="refresh-outline" label="Repetir" run={onRetry} />
      </View>
    </SafeAreaView>
  );
}

// ─── Result builder ───────────────────────────────────────────────────────────

function buildResult(exerciseId: ExerciseId, exercise: typeof EXERCISES[string], raw: RawResult): BuiltResult {
  switch (exerciseId) {
    case 'schulte': {
      const passed = (raw.errors ?? 99) < 3;
      return {
        passed,
        headline: passed ? `${raw.size}×${raw.size} dominado` : null,
        xpEarned: passed ? exercise.xp : Math.floor(exercise.xp / 3),
        stats: [
          { icon: 'clock', value: (raw.time ?? 0).toFixed(1), unit: 's', label: 'Tiempo', color: '#3B82F6' },
          { icon: 'grid', value: (raw.size ?? 5) * (raw.size ?? 5), unit: '', label: 'Celdas', color: exercise.color },
          { icon: 'x', value: raw.errors ?? 0, unit: '', label: 'Errores', color: '#EF4444' },
          { icon: 'gauge', value: (((raw.size ?? 5) ** 2) / (raw.time ?? 1)).toFixed(1), unit: '/s', label: 'Ritmo', color: '#F97316' },
        ],
        insight: 'Prueba a repetir esta cuadrícula con menos errores antes de aumentar su tamaño.',
      };
    }
    case 'wordspan': {
      const passed = canPassQuiz(raw);
      return {
        passed,
        headline: passed ? 'Memoria afilada' : null,
        xpEarned: Math.floor(exercise.xp * (assess(exerciseId, raw).score ?? 0)),
        stats: [
          { icon: 'check', value: raw.correct ?? 0, unit: `/${raw.total ?? 0}`, label: 'Correctas', color: '#22C55E' },
          { icon: 'clock', value: (raw.time ?? 0).toFixed(1), unit: 's', label: 'Tiempo', color: '#3B82F6' },
        ],
        insight: passed ? 'Crea una historia que conecte las palabras en orden.' : 'Agrupa las palabras en bloques de 3 — es más fácil retener.',
      };
    }
    case 'loci': {
      const passed = canPassQuiz(raw) && raw.correct === raw.total;
      return {
        passed,
        headline: raw.assisted ? 'Recorrido con ayuda' : passed ? 'Palacio mental activado' : null,
        xpEarned: Math.floor(exercise.xp * (assess(exerciseId, raw).score ?? 0)),
        stats: [
          { icon: 'check', value: raw.correct ?? 0, unit: `/${raw.total ?? 0}`, label: 'Aciertos', color: '#22C55E' },
          { icon: 'clock', value: (raw.time ?? 0).toFixed(1), unit: 's', label: 'Tiempo', color: '#3B82F6' },
        ],
        insight: passed ? 'Practica con tu propia casa — la familiaridad potencia el efecto.' : 'Visualiza con todos los sentidos: forma, color, sonido. Más vívido = más memorable.',
      };
    }
    case 'comprehension': {
      const passed = canPassQuiz(raw);
      return {
        passed,
        headline: raw.omitted ? `Preguntas omitidas: ${raw.omitted}` : passed ? 'Lectura completada' : null,
        xpEarned: Math.floor(exercise.xp * (raw.comprehension ?? 0)),
        stats: [
          { icon: 'check', value: raw.correct ?? 0, unit: `/${raw.total ?? 0}`, label: 'Correctas', color: '#22C55E' },
          { icon: 'gauge', value: raw.wpm ?? '—', unit: 'WPM', label: 'Lectura', color: '#F97316' },
          { icon: 'clock', value: (raw.time ?? 0).toFixed(0), unit: 's', label: 'Tiempo', color: '#3B82F6' },
          { icon: 'brain', value: raw.comprehension == null ? '—' : Math.round(raw.comprehension * 100), unit: raw.comprehension == null ? '' : '%', label: 'Comprensión', color: '#8B5CF6' },
        ],
        insight: 'Busca en el texto la frase que justifica cada respuesta.',
      };
    }
    case 'reading': {
      const comp = raw.comprehension ?? 0;
      const passed = comp >= (raw.goal ? getGoal(raw.goal).passThreshold : 0.7);
      return {
        passed,
        headline: passed ? 'Lectura guiada completada' : null,
        xpEarned: Math.floor(exercise.xp * comp),
        stats: [
          { icon: 'gauge', value: raw.configuredWpm ?? '—', unit: 'WPM', label: 'Ritmo elegido', color: '#F97316' },
          { icon: 'brain', value: Math.round(comp * 100), unit: '%', label: 'Comprensión', color: '#8B5CF6' },
          { icon: 'check', value: raw.correct ?? 0, unit: `/${raw.total ?? 0}`, label: 'Aciertos', color: '#22C55E' },
          { icon: 'clock', value: (raw.time ?? 0).toFixed(0), unit: 's', label: 'Tiempo', color: '#3B82F6' },
        ],
        insight: 'El ritmo de presentación indica cómo se mostró el texto. No mide tu velocidad de lectura libre.',
      };
    }
    case 'boss': {
      const passed = raw.defeated === true;
      return {
        passed,
        headline: passed ? '¡Jefe derrotado!' : null,
        xpEarned: passed ? exercise.xp : Math.floor(exercise.xp / 3),
        stats: [
          { icon: 'trophy', value: Math.round((raw.score ?? 0) * 100), unit: '%', label: 'Puntaje', color: '#EAB308' },
          { icon: 'clock', value: (raw.time ?? 0).toFixed(0), unit: 's', label: 'Tiempo', color: '#3B82F6' },
        ],
        insight: passed ? 'Has superado el reto de esta zona.' : 'Entrena más en esta zona antes de volver a enfrentarlo.',
      };
    }
    case 'freereading': {
      const comp = raw.comprehension ?? 0;
      const passed = comp >= 0.6;
      return {
        passed,
        headline: passed ? 'Lectura libre completada' : null,
        xpEarned: Math.floor(exercise.xp * comp),
        stats: [
          { icon: 'gauge', value: raw.wpm ?? '—', unit: 'WPM', label: 'Ritmo observado', color: '#22C55E' },
          { icon: 'brain', value: Math.round(comp * 100), unit: '%', label: 'Comprensión', color: '#8B5CF6' },
          { icon: 'check', value: raw.correct ?? 0, unit: `/${raw.total ?? 0}`, label: 'Aciertos', color: '#22C55E' },
          { icon: 'clock', value: (raw.time ?? 0).toFixed(0), unit: 's', label: 'Tiempo', color: '#3B82F6' },
        ],
        insight: passed
          ? 'Prueba a explicar la idea principal sin volver al texto.'
          : 'Intenta leer activamente buscando ideas clave antes de responder.',
      };
    }
    case 'reading_test': {
      const comp = raw.comprehension ?? 0;
      const passed = comp >= 0.6;
      return {
        passed,
        headline: passed ? 'Primera referencia' : 'Revisa la lectura',
        xpEarned: passed ? exercise.xp : Math.floor(exercise.xp / 3),
        stats: [
          { icon: 'gauge', value: raw.wpm ?? '—', unit: 'WPM', label: 'Ritmo observado', color: '#F97316' },
          { icon: 'brain', value: Math.round(comp * 100), unit: '%', label: 'Comprensión', color: '#8B5CF6' },
          { icon: 'clock', value: (raw.time ?? 0).toFixed(0), unit: 's', label: 'Tiempo', color: '#3B82F6' },
        ],
        insight: passed
          ? 'Compara tu resultado con otro pasaje de dificultad similar.'
          : 'Intenta leer con mayor atención la próxima vez para validar tu test.',
      };
    }
    case 'focus_circle': {
      return {
        passed: true,
        headline: 'Enfoque Sostenido',
        xpEarned: exercise.xp,
        stats: [
          { icon: 'clock', value: (raw.time ?? 60).toFixed(0), unit: 's', label: 'Tiempo', color: '#22C55E' },
        ],
        insight: 'Has terminado la pausa de enfoque. Cuando quieras, vuelve al texto.',
      };
    }
    default:
      return { passed: true, headline: 'Sesión completa', xpEarned: exercise.xp, stats: [], insight: '' };
  }
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const frame = {
  width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 32, gap: 18,
} as const;
const footer = { width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 12 } as const;

const aiStyles = StyleSheet.create({
  helpBar: { backgroundColor: '#f9f8f2', borderTopColor: '#dedfd5', borderTopWidth: 1 },
  open: { minHeight: 46, flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 10, paddingVertical: 6,
    justifyContent: 'center', alignItems: 'center', gap: 7 },
  title: { color: '#123e34', fontSize: 15, fontFamily: font.bodyBold },
  note: { color: '#586962', fontSize: 12, fontFamily: font.bodyLight },
  chat: { flex: 1, backgroundColor: '#f9f8f2' },
});
