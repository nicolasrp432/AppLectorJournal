import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { CheckResult } from '../../lib/cardHistory';
import type { DelayedCheck } from '../../lib/memoLearning';
import { Button, Link, Reveal, font, ink, sub, u, useReduced } from '../quests/ui';
import { useAppearance } from '../quests/useAppearance';
import { Dictation } from '../ui/Dictation';

export function MemoCheck({
  check,
  draftField,
  compare,
  skip,
}: {
  check: DelayedCheck;
  draftField: string;
  compare: (answer: number | string) => void;
  skip: () => void;
}) {
  const { tint, accent } = useAppearance();
  const reduced = useReduced();
  const [draft, write] = useState('');
  const { exercise } = check;
  return (
    <Reveal reduced={reduced} style={{ ...u.card, backgroundColor: tint }}>
      <Text style={u.label}>Memo · {check.days} días después</Text>
      {exercise ? (
        <>
          <Text style={u.note}>Antes de mirar la respuesta, aplica la misma idea a otro caso.</Text>
          <Text accessibilityRole="header" style={[u.body, { fontFamily: font.bodyBold }]}>
            {exercise.prompt}
          </Text>
          {exercise.choices.map((option, i) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityLabel={option}
              onPress={() => compare(i)}
              style={({ pressed }) => [
                u.row,
                {
                  padding: 12,
                  borderRadius: 14,
                  minHeight: 52,
                  backgroundColor: '#FFFEFA',
                  opacity: pressed ? 0.65 : 1,
                },
              ]}
            >
              <Text style={{ fontFamily: font.bodyBold, color: accent }}>{'ABC'[i]}</Text>
              <Text style={[u.body, { flex: 1, color: ink }]}>{option}</Text>
            </Pressable>
          ))}
        </>
      ) : (
        <>
          <Text style={[u.body, { fontFamily: font.bodyBold }]}>
            Explícaselo a alguien que no ha leído el texto. ¿Qué ejemplo o detalle usarías?
          </Text>
          <Dictation draftField={draftField} value={draft} onChangeText={write} maxLength={700} />
          <TextInput
            accessibilityLabel="Mi explicación"
            multiline
            maxLength={700}
            placeholder="Lo explicaría así…"
            placeholderTextColor={sub}
            value={draft}
            onChangeText={write}
            style={[
              u.body,
              {
                backgroundColor: '#FFFEFA',
                borderRadius: 12,
                padding: 12,
                minHeight: 90,
                textAlignVertical: 'top',
              },
            ]}
          />
          <Text style={u.note}>
            Puedes responder mentalmente. La explicación se borra al cambiar de tarjeta.
          </Text>
          <Button label="Comparar mi explicación" run={() => compare(draft.trim())} />
        </>
      )}
      <Link label="Omitir reto y ver respuesta" run={skip} />
    </Reveal>
  );
}

export function Comparison({
  check,
  answer,
  result,
  select,
}: {
  check: DelayedCheck;
  answer: number | string;
  result?: CheckResult;
  select: (v: CheckResult) => void;
}) {
  const { tint, accent } = useAppearance();
  const { exercise } = check;
  return (
    <View style={{ gap: 9, backgroundColor: tint, padding: 15, borderRadius: 16 }}>
      {exercise && typeof answer === 'number' ? (
        <>
          <Text accessibilityLiveRegion="polite" style={[u.body, { fontFamily: font.bodyBold }]}>
            {answer === exercise.correct
              ? 'Aplicaste la idea al caso nuevo.'
              : 'La mejor opción era «' +
                exercise.choices[exercise.correct].replace(/\.$/, '') +
                '». '}
          </Text>
          <Text style={u.body}>{exercise.why}</Text>
        </>
      ) : (
        <>
          {!!answer && (
            <>
              <Text style={u.label}>Tu explicación</Text>
              <Text style={u.body}>{answer}</Text>
            </>
          )}
          <Text style={[u.body, { fontFamily: font.bodyBold }]}>
            ¿Tu ejemplo explica la idea sin cambiar su sentido?
          </Text>
          <Text style={u.note}>Autoevaluación opcional</Text>
          {(['explained', 'uncertain'] as const).map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityLabel={
                value === 'explained' ? 'Sí, lo pude explicar' : 'Me faltó justificarlo'
              }
              accessibilityState={{ selected: result === value }}
              onPress={() => select(value)}
              style={{
                borderRadius: 12,
                padding: 12,
                minHeight: 46,
                backgroundColor: result === value ? accent : '#FFFEFA',
              }}
            >
              <Text style={[u.body, { color: result === value ? 'white' : ink }]}>
                {value === 'explained' ? 'Sí, lo pude explicar' : 'Me faltó justificarlo'}
              </Text>
            </Pressable>
          ))}
        </>
      )}
      <Text style={u.note}>
        Valora abajo cómo recordaste la tarjeta. El reto se registra por separado.
      </Text>
    </View>
  );
}
