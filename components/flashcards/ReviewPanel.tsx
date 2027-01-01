import type { CheckResult } from '../../lib/cardHistory';
import type { DelayedCheck } from '../../lib/memoLearning';
import { MemoCheck, Comparison } from './MemoCheck';
import { COLORS } from '../../constants/colors';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Icon as Ionicons } from '../ui/Icon';
import type { Grade } from '../../lib/cardScheduler';
import { Button, Meter, Reveal, font, ink, teal, u, useReduced } from '../quests/ui';
import { useAppearance } from '../quests/useAppearance';

type Props = {
  front: string;
  back: string;
  hint?: string | null;
  intervals: Record<Grade, string>;
  free: boolean;
  busy: boolean;
  onRate: (grade: Grade, usedHint: boolean, check?: CheckResult) => void;
  challenge?: DelayedCheck;
  source?: React.ReactNode;
  index: number;
  total: number;
  title: string;
};

// Older generators used the hint field for credits. Showing a credit must
// never turn an unaided recall into a failed review.
const legacyCredits = new Set([
  'Pregunta de comprensión generada con IA',
  'Información del texto original',
]);

const labels: Record<Grade, string> = {
  1: 'Otra vez',
  2: 'Difícil',
  3: 'Bien',
  4: 'Fácil',
};

export function ReviewPanel({
  front,
  back,
  hint,
  intervals,
  free,
  busy,
  onRate,
  challenge,
  source,
  index,
  total,
  title,
}: Props) {
  const [response, compare] = useState<number | string>();
  const [result, record] = useState<CheckResult>();
  const [shown, reveal] = useState(false);
  const [usedHint, help] = useState(false);
  const reduced = useReduced();
  const { width, height } = useWindowDimensions();
  const wide = width >= 720;
  const compact = !wide && height <= 760;
  const { accent, tint } = useAppearance();
  const clue = hint?.trim();
  const hasHint = !!clue && !legacyCredits.has(clue);

  const rate = (grade: Grade) => (
    <Pressable
      key={grade}
      accessibilityRole="button"
      accessibilityLabel={labels[grade] + ' · ' + intervals[grade]}
      disabled={busy}
      accessibilityState={{ disabled: busy }}
      onPress={() => (result ? onRate(grade, usedHint, result) : onRate(grade, usedHint))}
      style={({ pressed }) => [
        styles.grade,
        compact && { minHeight: 62, paddingVertical: 7 },
        { borderColor: pressed ? accent : '#CFD6CB', backgroundColor: pressed ? tint : '#FFFEFA' },
        busy && { opacity: 0.5 },
      ]}
    >
      <Text style={styles.gradeName}>{labels[grade]}</Text>
      <Text style={[u.note, styles.interval, { color: accent }]}>{intervals[grade]}</Text>
    </Pressable>
  );

  return (
    <View style={[styles.panel, compact && { gap: 12 }]}>
      <View style={styles.progress}>
        <View style={u.row}>
          <View style={styles.mark}>
            <Ionicons name="bookmark" size={16} color={COLORS.readerLime} />
          </View>
          <Text style={styles.deck} numberOfLines={2}>
            {title}
          </Text>
          <Text style={[u.note, styles.count]}>
            {index + 1} de {total}
          </Text>
        </View>
        <View style={u.row}>
          <Meter value={total > 0 ? (index + 1) / total : 0} />
        </View>
      </View>

      <View style={[u.card, styles.sheet, wide && styles.wide, compact && { padding: 16, gap: 8 }]}>
        <Text style={u.label}>Pregunta</Text>
        <Text
          selectable
          accessibilityRole="header"
          style={[u.h2, styles.question, wide && styles.large]}
        >
          {front}
        </Text>
        {shown ? (
          <Reveal
            reduced={reduced}
            style={
              compact ? { ...styles.answer, paddingTop: 10, marginTop: 0, gap: 6 } : styles.answer
            }
          >
            <Text style={[u.label, { color: accent }]}>Respuesta</Text>
            <Text selectable accessibilityLiveRegion="polite" style={[u.body, styles.response]}>
              {back}
            </Text>
          </Reveal>
        ) : (
          <>
            <Text style={u.note}>
              {hasHint && !free && !usedHint
                ? 'Inténtalo sin ayuda. Si pides una pista, volverás a practicar esta idea.'
                : 'Intenta responder con tus palabras antes de mirar.'}
            </Text>
            {hasHint &&
              (usedHint ? (
                <Reveal reduced={reduced} style={{ ...styles.hint, backgroundColor: tint }}>
                  <Text accessibilityLiveRegion="polite" style={u.body}>
                    {clue}
                  </Text>
                </Reveal>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Ver pista"
                  accessibilityHint={
                    free ? undefined : 'Esta tarjeta volverá a aparecer para practicar sin ayuda.'
                  }
                  disabled={busy}
                  onPress={() => help(true)}
                  style={({ pressed }) => [u.row, styles.hintLink, pressed && { opacity: 0.65 }]}
                >
                  <Ionicons name="bulb-outline" size={18} color={accent} />
                  <Text style={[styles.hintText, { color: accent }]}>Ver pista</Text>
                </Pressable>
              ))}
          </>
        )}
      </View>

      {shown && challenge && response !== undefined && (
        <Comparison check={challenge} answer={response} result={result} select={record} />
      )}
      {shown && source}
      {!shown && challenge && !free && !usedHint ? (
        <MemoCheck
          draftField={JSON.stringify(["memo", title, front, back])}
          check={challenge}
          skip={() => reveal(true)}
          compare={(answer) => {
            if (typeof answer === 'number' && challenge.exercise)
              record(answer === challenge.exercise.correct ? 'applied' : 'missed');
            compare(answer);
            reveal(true);
          }}
        />
      ) : !shown ? (
        <Button
          label="Mostrar respuesta"
          icon="eye-outline"
          run={() => reveal(true)}
          disabled={busy}
        />
      ) : free ? (
        <Reveal reduced={reduced}>
          <Button label="Siguiente" run={() => onRate(3, usedHint)} disabled={busy} />
        </Reveal>
      ) : (
        <Reveal reduced={reduced} style={styles.ratings}>
          {usedHint ? (
            <>
              <Text style={u.body}>
                Usaste una pista. Volverás a practicar esta idea sin ayuda.
              </Text>
              <Button
                label={'Otra vez · ' + intervals[1]}
                icon="refresh-outline"
                disabled={busy}
                run={() => onRate(1, true)}
              />
            </>
          ) : (
            <>
              <Text style={styles.prompt}>
                {response !== undefined ? '¿Cómo recordaste la tarjeta?' : '¿Cómo te fue?'}
              </Text>
              <Text style={u.note}>
                «Otra vez» si lo olvidaste. «Difícil» si acertaste con esfuerzo.
              </Text>
              <View style={styles.choices}>
                <View style={styles.pair}>
                  {rate(1)}
                  {rate(2)}
                </View>
                <View style={styles.pair}>
                  {rate(3)}
                  {rate(4)}
                </View>
              </View>
            </>
          )}
        </Reveal>
      )}
      {free && (
        <Text style={[u.note, { textAlign: 'center' }]}>
          La práctica libre no cambia tus próximos repasos.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { width: '100%', maxWidth: 680, alignSelf: 'center', gap: 18 },
  progress: { gap: 12 },
  mark: {
    height: 30,
    width: 30,
    borderRadius: 10,
    backgroundColor: teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deck: { flex: 1, fontSize: 15, lineHeight: 21, fontFamily: font.body, color: ink },
  count: { fontVariant: ['tabular-nums'] },
  sheet: { paddingHorizontal: 21, paddingVertical: 24, gap: 12 },
  wide: { paddingVertical: 32, paddingHorizontal: 32, gap: 16 },
  question: { fontSize: 22, lineHeight: 30 },
  large: { fontSize: 27, lineHeight: 36 },
  answer: { borderTopColor: '#DEE2D9', borderTopWidth: 1, paddingTop: 17, marginTop: 4, gap: 10 },
  response: { fontSize: 17, lineHeight: 27 },
  hint: { borderRadius: 12, padding: 14 },
  hintLink: { minHeight: 44, alignSelf: 'flex-start', paddingRight: 12 },
  hintText: { fontFamily: font.bodyBold, fontSize: 15 },
  ratings: { gap: 8 },
  prompt: { fontSize: 18, lineHeight: 25, fontFamily: font.bodyBold, color: ink },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 5 },
  pair: { flexDirection: 'row', flexGrow: 1, flexBasis: 226, gap: 9 },
  grade: {
    flex: 1,
    gap: 3,
    minHeight: 72,
    paddingHorizontal: 6,
    paddingVertical: 11,
    borderWidth: 1,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradeName: {
    fontFamily: font.bodyBold,
    fontSize: 16,
    lineHeight: 22,
    color: ink,
    textAlign: 'center',
  },
  interval: { fontVariant: ['tabular-nums'], textAlign: 'center' },
});
