import { RecallQuestion } from '../ui/RecallQuestion';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import { Icon as Ionicons } from '../ui/Icon';
import { ExerciseTopBar } from './ExerciseTopBar';
import { pickPassage, type Passage } from '../../constants/passages';
import { measuredWpm, wordCount, shuffleQuestions, summarizeAnswers, validQuestions } from '../../lib/assessment';
import { COLORS, FONTS } from './look';
import { invokeEdgeFunction } from '../../lib/supabase';
import { simpleHash } from '../../lib/text';
import { dedupe } from '../../lib/taskQueue';

type Phase = 'read' | 'quiz';

interface Props {
  accent?: string;
  length?: Passage['length'];
  practiceOnly?: boolean;
  onFinish: (result: ReturnType<typeof summarizeAnswers> & { wpm?: number; time: number }) => void;
  onQuit: () => void;
}

export function ComprehensionExercise({ accent = '#EAB308', length = 'medium', practiceOnly = false, onFinish, onQuit }: Props) {
  const [basePassage] = useState(() => {
    const source = pickPassage(length);
    return { ...source, questions: shuffleQuestions(source.questions) };
  });
  const quizStarted = useRef(false);
  const [passage, setPassage] = useState(basePassage);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [phase, setPhase] = useState<Phase>('read');
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<(boolean | null)[]>([]);

  // Divide text into individual sentences safely for sentence-by-sentence pacing
  const sentences = React.useMemo(() => {
    return passage.text.split(/([.!?]\s+)/).reduce<string[]>((acc, current, index) => {
      if (index % 2 === 0) {
        if (current) acc.push(current);
      } else {
        if (acc.length > 0) {
          acc[acc.length - 1] += current;
        }
      }
      return acc;
    }, []);
  }, [passage.text]);

  const [activeSentence, setActiveSentence] = useState(0);
  const [aiTried, setAiTried] = useState(false);

  // Las preguntas vienen PRECARGADAS con el pasaje (constants/passages). La IA es
  // OPCIONAL: solo se generan preguntas nuevas si el usuario lo pide con el botón.
  const regenerateWithAI = async () => {
    if (practiceOnly || isLoadingAI || quizStarted.current) return;
    setIsLoadingAI(true);
    setAiTried(true);
    try {
      const { data, error } = await dedupe(
        `ai-questions:${simpleHash(basePassage.text)}:${basePassage.questions.length}`,
        () => invokeEdgeFunction<{ questions: unknown }>('ai-questions', { text: basePassage.text, count: basePassage.questions.length }),
      );
      if (error || !data) throw error || new Error('Respuesta de Edge Function vacía');
      if (!quizStarted.current && validQuestions(data.questions, basePassage.questions.length)) {
        setPassage({ ...basePassage, questions: shuffleQuestions(data.questions) });
      }
    } catch (err) {
      console.warn('No se pudieron generar preguntas con IA; se mantienen las precargadas:', err);
    } finally {
      setIsLoadingAI(false);
    }
  };
  
  const startTime = useRef(Date.now());
  const readStart = useRef(Date.now());
  const readTimeRef = useRef(0);

  // ─── 3D Page Flip and Reading Ruler Reanimated State ──────────────────────
  const pageRotation = useSharedValue(0);
  const rulerY = useSharedValue(16);
  const rulerOpacity = useSharedValue(1);

  // Animate the reading ruler smoothly to the active sentence card
  useEffect(() => {
    if (phase === 'read' && sentences.length > 0) {
      // 12px padding top + estimated Y index offset per card
      const targetY = activeSentence * 74 + 18;
      rulerY.value = withSpring(targetY, { damping: 15, stiffness: 90 });
    }
  }, [activeSentence, phase, sentences.length]);

  const startQuizPhase = () => {
    setPhase('quiz');
  };

  const handleNextPhase = () => {
    quizStarted.current = true;
    readTimeRef.current = (Date.now() - readStart.current) / 1000;
    // Transición directa al quiz. (Antes había un volteo 3D con rotateY +
    // backfaceVisibility:'hidden' que en web dejaba la tarjeta "de canto" =
    // invisible → pantalla en blanco al pasar al quiz.)
    startQuizPhase();
  };

  const record = (answer: boolean | null) => {
    const next = [...answers, answer];
    setAnswers(next);
    if (next.length === passage.questions.length) {
      onFinish({
        ...summarizeAnswers(next),
        wpm: measuredWpm(wordCount(passage.text), readTimeRef.current),
        time: (Date.now() - startTime.current) / 1000,
      });
    } else {
      setQIdx(next.length);
    }
  };

  const handlePressSentence = (idx: number) => {
    setActiveSentence(idx);
  };

  // Reanimated Styles
  // (Se eliminó el volteo 3D: causaba pantalla en blanco en web.)
  const flipCardStyle = { flex: 1 } as const;

  const rulerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: rulerY.value }],
    opacity: rulerOpacity.value,
  }));

  return (
    <View style={styles.container}>
      <ExerciseTopBar
        progress={phase === 'read' ? 0.3 : (qIdx + 1) / passage.questions.length}
        accent={accent}
        onQuit={onQuit}
        title={phase === 'read' ? 'Lee a Conciencia' : `Pregunta ${qIdx + 1}/${passage.questions.length}`}
      />

      <Animated.View style={flipCardStyle}>
        {phase === 'read' ? (
          <View style={styles.contentWrap}>
            <ScrollView contentContainerStyle={styles.scroll}>
              <View style={styles.header}>
                <Text style={styles.eyebrow}>Lectura con comprensión</Text>
                <Text style={styles.passageTitle}>{passage.title}</Text>
                {practiceOnly ? null : isLoadingAI ? (
                  <View style={styles.aiBadgeLoading}>
                    <ActivityIndicator size="small" color={accent} style={{ marginRight: 6 }} />
                    <Text style={styles.aiBadgeText}>Generando preguntas con IA…</Text>
                  </View>
                ) : (
                  <Pressable onPress={regenerateWithAI} style={styles.aiBadge}>
                    <Ionicons name="sparkles" size={10} color="#8B5CF6" style={{ marginRight: 4 }} />
                    <Text style={[styles.aiBadgeText, { color: '#8B5CF6' }]}>
                      {aiTried ? 'Regenerar preguntas con IA' : 'Preguntas listas · Generar con IA (opcional)'}
                    </Text>
                  </Pressable>
                )}
              </View>

              {/* Informative tips helper */}
              <View style={[styles.tipBanner, { backgroundColor: `${accent}12`, borderColor: `${accent}25` }]}>
                <Ionicons name="bulb" size={16} color={accent} style={{ marginRight: 6 }} />
                <Text style={[styles.tipBannerText, { color: '#374151' }]}>
                  Toca una oración para resaltarla. Puedes volver a leer cualquier parte.
                </Text>
              </View>

              {/* Passage Card Container with Interactive Sentence-by-Sentence pacing */}
              <View style={styles.passageCardWrap}>
                <ScrollView scrollEnabled={false} style={styles.passageCard}>
                  <View style={styles.sentencesContainer}>
                    {sentences.map((sentence, idx) => {
                      const isActive = idx === activeSentence;
                      const isPast = idx < activeSentence;
                      return (
                        <Pressable
                          key={idx}
                          onPress={() => handlePressSentence(idx)}
                          style={[
                            styles.sentenceBlock,
                            isActive && { backgroundColor: accent + '0C', borderColor: accent }
                          ]}
                        >
                          <Text
                            style={[
                              styles.sentenceText,
                              isActive && { color: COLORS.ink, fontFamily: FONTS.headingSemi },
                              isPast && { color: COLORS.muted, opacity: 0.45 },
                              !isActive && !isPast && { color: COLORS.ink }
                            ]}
                          >
                            {sentence}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </ScrollView>


              </View>

              <Text style={styles.hint}>Tómate tu tiempo. Después responderás {passage.questions.length} preguntas.</Text>
              <View style={{ height: 16 }} />
            </ScrollView>

            <View style={styles.footer}>
              <Pressable
                onPress={() => {
                  if (activeSentence < sentences.length - 1) {
                    setActiveSentence(s => s + 1);
                  } else {
                    handleNextPhase();
                  }
                }}
                style={[styles.ctaBtn, { backgroundColor: accent }]}
              >
                <Text style={styles.ctaBtnText}>
                  {activeSentence < sentences.length - 1 ? 'Siguiente oración' : 'Ya leí, responder'}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          // Recall before recognition
          <View style={styles.contentWrap}>
            <ScrollView key={qIdx} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
              contentContainerStyle={styles.scroll}>
              <RecallQuestion question={passage.questions[qIdx].q} options={passage.questions[qIdx].opts} correct={passage.questions[qIdx].correct}
                last={qIdx + 1 === passage.questions.length} onDone={i => record(i === null && practiceOnly ? null : i === passage.questions[qIdx].correct)} />
            </ScrollView>
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  contentWrap: {
    flex: 1,
  },
  scroll: {
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 14,
  },
  eyebrow: {
    fontFamily: FONTS.headingSemi,
    fontSize: 10,
    color: COLORS.muted,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  passageTitle: {
    fontFamily: FONTS.heading,
    fontSize: 22,
    color: COLORS.ink,
    marginTop: 4,
  },
  tipBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  tipBannerText: {
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 16,
    flex: 1,
  },
  passageCardWrap: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    ...Platform.select({
      web: { boxShadow: '0 8px 30px rgba(0,0,0,0.03)' } as any,
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.03,
        shadowRadius: 20,
        elevation: 2,
      },
    }),
  },
  passageCard: {
    padding: 22,
  },
  passageText: {
    fontFamily: FONTS.body,
    fontSize: 15,
    lineHeight: 28,
    color: '#334155',
  },
  readingRuler: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 28,
    borderTopWidth: 1.5,
    borderBottomWidth: 1.5,
    justifyContent: 'center',
  },
  rulerHandleLeft: {
    position: 'absolute',
    left: 2,
    width: 4,
    height: 14,
    borderRadius: 2,
  },
  rulerHandleRight: {
    position: 'absolute',
    right: 2,
    width: 4,
    height: 14,
    borderRadius: 2,
  },
  hint: {
    fontFamily: FONTS.body,
    fontSize: 11,
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 14,
  },
  footer: {
    padding: 16,
    paddingBottom: 24,
    backgroundColor: COLORS.canvas,
  },
  ctaBtn: {
    borderRadius: 26,
    paddingVertical: 14,
    alignItems: 'center',
  },
  ctaBtnText: {
    fontFamily: FONTS.heading,
    fontSize: 16,
    color: '#fff',
  },
  aiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F3FF',
    borderColor: '#E9E3FF',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginTop: 6,
  },
  aiBadgeLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginTop: 6,
  },
  aiBadgeText: {
    fontFamily: FONTS.headingSemi,
    fontSize: 10,
    color: '#6B7280',
  },
  sentencesContainer: {
    gap: 4,
  },
  sentenceBlock: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: 'transparent',
    minHeight: 66,
    justifyContent: 'center',
  },
  sentenceText: {
    fontFamily: FONTS.body,
    fontSize: 14.5,
    lineHeight: 22,
    color: '#334155',
  },
});
