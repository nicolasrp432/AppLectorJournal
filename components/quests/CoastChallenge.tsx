import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  coastChapters,
  coastChoices,
  coastReview,
  type CoastChapter,
} from '../../lib/coastChallenges';
import { useReader } from '../../store/useReaderSettings';
import { routeTutor } from '../../lib/practiceTutor';
import { coastSteps } from './coastSteps';
import { AIChatbot } from '../ui/AIChatbot';
import { Coach } from './Coach';
import { Button, choiceProps, font, ink, Link, Meter, Reveal, serif, u, useReduced } from './ui';
import { useAppearance } from './useAppearance';

type Props = { step: number; onClose: () => void; onSuccess: () => void };

export function CoastChallenge(props: Props) {
  const chapter = coastChapters[props.step];
  if (!chapter) return <Link icon="arrow-back" label="Volver a la ruta" run={props.onClose} />;
  return <Chapter key={props.step} {...props} chapter={chapter} />;
}

function Chapter({ step, onClose, onSuccess, chapter }: Props & { chapter: CoastChapter }) {
  const { accent, tint, paper, guest } = useAppearance();
  const [tutor, show] = useState(false);
  const reduced = useReduced();
  const { size, spaced } = useReader();
  const [started, start] = useState(false);
  const [round, replay] = useState(0);
  const [order, shuffle] = useState(() => coastChoices(chapter));
  const [answers, record] = useState<number[][]>([]);
  const [selection, select] = useState<number[]>([]);
  const committed = useRef(false);
  const total = chapter.questions.length;
  const index = answers.length;
  const question = chapter.questions[index];
  const summary = coastReview(chapter, answers);
  const multi = question?.solution.length > 1;
  const last = index === total - 1;
  const stage = !started ? 'intro' : index === total ? 'summary' : 'question';
  const next = () => {
    if (!question || selection.length !== question.solution.length) return;
    record([...answers, selection]);
    select([]);
  };
  const exit = () => {
    if (!summary.passed || committed.current) return;
    committed.current = true;
    onSuccess();
  };
  const retry = () => {
    replay(round + 1);
    record([]);
    select([]);
    shuffle(coastChoices(chapter));
    start(false);
  };
  const toggle = (choice: number) => {
    if (!multi) {
      select([choice]);
      return;
    }
    select((prev) =>
      prev.includes(choice) ? prev.filter((n) => n !== choice) : [...prev, choice],
    );
  };
  if (tutor)
    return (
      <AIChatbot
        mode="modal"
        guest={guest}
        onClose={() => show(false)}
        mission={routeTutor(1, step, coastSteps[step - 1])}
      />
    );
  return (
    <View style={{ flex: 1, backgroundColor: paper }}>
      <View
        style={[
          u.between,
          {
            paddingHorizontal: 16,
            paddingVertical: 5,
            maxWidth: 704,
            alignSelf: 'center',
            width: '100%',
          },
        ]}
      >
        <Link label="Ruta" icon="arrow-back" run={onClose} />
        <Link label="Tutor" icon="chatbubble-ellipses-outline" run={() => show(true)} />
        <Text style={[u.label, { color: accent, flexShrink: 1, textAlign: 'right' }]}>
          Paso {step.toString().padStart(2, '0')} · {chapter.skill}
        </Text>
      </View>
      <ScrollView
        key={stage + '-' + index}
        contentContainerStyle={{
          width: '100%',
          maxWidth: 672,
          alignSelf: 'center',
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 36,
        }}
      >
        <Reveal reduced={reduced} style={{ gap: 19 }}>
          {stage === 'intro' ? (
            <>
              <Text accessibilityRole="header" style={u.h1}>
                {chapter.title}
              </Text>
              <Coach
                name={chapter.guide}
                mood="read"
                message={
                  !chapter.passage && round > 0
                    ? 'Este intento te sirve para practicar las respuestas que acabas de revisar.'
                    : chapter.instruction
                }
              />
              {chapter.passage?.split('\n\n').map((paragraph, i) => (
                <Text
                  key={i}
                  style={[
                    u.body,
                    {
                      fontFamily: serif,
                      fontSize: size,
                      lineHeight: Math.round(size * (spaced ? 1.86 : 1.55)),
                      letterSpacing: spaced ? 1.2 : 0,
                    },
                  ]}
                >
                  {paragraph}
                </Text>
              ))}
              <View style={u.row}>
                <Ionicons name="flag-outline" color={accent} size={19} />
                <Text style={[u.note, { flex: 1 }]}>
                  Objetivo · {chapter.minimum} de {total} aciertos sin mirar el texto.
                </Text>
              </View>
              <Button
                label={chapter.passage ? 'Ya lo leí' : 'Responder de memoria'}
                run={() => start(true)}
              />
            </>
          ) : stage === 'question' ? (
            <>
              <View style={u.row}>
                <Meter value={index / total} />
                <Text style={u.note}>
                  Pregunta {index + 1} de {total}
                </Text>
              </View>
              <Text
                accessibilityLiveRegion="polite"
                accessibilityRole="header"
                style={[u.h1, { fontSize: 29, lineHeight: 35 }]}
              >
                {question.prompt}
              </Text>
              <Text style={u.note}>
                {multi
                  ? 'Toca las acciones en orden. Vuelve a tocar una acción para quitarla.'
                  : 'Elige una respuesta. Al final revisaremos las tres.'}
              </Text>
              <View style={{ gap: 10 }}>
                {order[index].map((choice, i) => {
                  const rank = selection.indexOf(choice);
                  const chosen = rank >= 0;
                  const label = question.choices[choice];
                  return (
                    <Pressable
                      key={choice}
                      {...choiceProps(chosen, multi)}
                      accessibilityLabel={
                        multi && chosen ? 'Posición ' + (rank + 1) + '. ' + label : label
                      }
                      onPress={() => toggle(choice)}
                      style={({ pressed }) => [
                        u.row,
                        {
                          gap: 13,
                          minHeight: 65,
                          borderWidth: 1.5,
                          borderColor: chosen ? accent : u.card.borderColor,
                          borderRadius: 18,
                          backgroundColor: pressed || chosen ? tint : u.card.backgroundColor,
                          padding: 13,
                        },
                      ]}
                    >
                      <View
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                          backgroundColor: chosen ? accent : tint,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: font.bodyBold,
                            color: chosen ? 'white' : ink,
                            fontSize: 15,
                          }}
                        >
                          {multi ? (chosen ? rank + 1 : '·') : String.fromCharCode(65 + i)}
                        </Text>
                      </View>
                      <Text
                        style={[
                          u.body,
                          { flex: 1, fontFamily: chosen ? font.body : font.bodyLight },
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Button
                label={last ? 'Ver resultado' : 'Continuar'}
                disabled={selection.length !== question.solution.length}
                run={next}
              />
            </>
          ) : (
            <>
              <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={u.h1}>
                {summary.passed && step === 12
                  ? 'Misterio resuelto'
                  : summary.passed
                    ? 'Paso superado'
                    : 'Otra oportunidad'}
              </Text>
              <View style={u.row}>
                <Meter value={summary.hits / total} />
                <Text style={u.body}>
                  {summary.hits} de {total} aciertos
                </Text>
              </View>
              <Coach
                name={chapter.guide}
                mood={summary.passed ? 'success' : 'retry'}
                message={summary.passed ? chapter.success : chapter.retry}
              />
              {chapter.questions.map((q, i) => {
                const correct = summary.correct[i];
                const format = (answer: number[]) => answer.map((n) => q.choices[n]).join(' → ');
                return (
                  <View key={q.prompt} style={{ gap: 6 }}>
                    <View style={[u.row, { alignItems: 'flex-start' }]}>
                      <Ionicons
                        name={correct ? 'checkmark-circle' : 'refresh-circle'}
                        size={22}
                        color={correct ? accent : u.label.color}
                      />
                      <Text style={[u.body, { flex: 1, fontFamily: font.body }]}>
                        {correct ? 'Acierto' : 'Para revisar'} · {q.prompt}
                      </Text>
                    </View>
                    {!correct && <Text style={u.note}>Elegiste «{format(answers[i])}».</Text>}
                    <Text style={[u.body, { fontFamily: font.bodyBold }]}>
                      {format(q.solution)}
                    </Text>
                    <Text style={u.note}>{q.explanation}</Text>
                  </View>
                );
              })}
              {summary.passed ? (
                <Button
                  label={step === 12 ? 'Completar el mundo' : 'Volver a la ruta'}
                  run={exit}
                />
              ) : (
                <Button
                  label={chapter.passage ? 'Volver a leer' : 'Practicar otra vez'}
                  icon="refresh"
                  run={retry}
                />
              )}
            </>
          )}
        </Reveal>
      </ScrollView>
    </View>
  );
}
