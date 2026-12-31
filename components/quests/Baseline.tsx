import { ExerciseDemo } from './ExerciseDemo';
import React, { useEffect, useState } from 'react';
import { AppState, Text, Pressable, View } from 'react-native';
import {
  baseline,
  validTiming,
  diagnostics,
  diagnosticCycle,
  todayPlan,
  type BaselineResult,
} from '../../lib/training';
import { useReader, usePracticeLog } from '../../store/useReaderSettings';
import { Coach } from './Coach';
import { Button, serif, u } from './ui';
import { useAppearance } from './useAppearance';
type Props = { paused: boolean; onTop: () => void; close: () => void; returnToMap?: () => void };
export function Baseline({ paused, onTop, close, returnToMap }: Props) {
  const reader = useReader();
  const log = usePracticeLog();
  const { tint } = useAppearance();
  const [cycle] = useState(() => diagnosticCycle(reader.attempts ?? [], Date.now()));
  const index = cycle.nextIndex;
  const passage = diagnostics[index];
  const repeat = reader.attempts?.some((r) => r.kind === 'baseline' && r.index === index);

  const [start, time] = useState(0);
  const [seconds, stop] = useState(0);
  const [answers, answer] = useState<number[]>([]);
  const [notice, warn] = useState('');
  const [score, report] = useState<BaselineResult>();
  const active = start > 0 && !seconds;
  useEffect(() => {
    if (!active) return;
    const cancel = () => {
      time(0);
      warn('La lectura se interrumpió. Vuelve a empezar para medir el tiempo completo.');
    };
    if (paused) {
      cancel();
      return;
    }
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') cancel();
    });
    return () => sub.remove();
  }, [active, paused]);
  if (score)
    return (
      <>
        <Text style={u.h1}>Tu lectura de hoy</Text>
        <Coach
          result={{
            label: 'Comprensión',
            value: score.hits + ' de 3',
            detail: score.ppm + ' palabras/min',
          }}
          name={score.hits < 2 ? 'joy' : 'swift'}
          mood={score.hits < 2 ? 'think' : 'success'}
          message={todayPlan([{ ...score, at: Date.now() }], Date.now()).message}
        />
        <Text style={u.note}>
          {passage.title} · {seconds.toFixed(1)} s. Esta medida solo describe este intento.
        </Text>
        <Text style={u.note}>
          {cycle.ready
            ? 'En siete días, Memo te hará dos preguntas nuevas sobre este texto. Entra en Ejercicios → Mi aprendizaje.'
            : 'Lectura de práctica. Tu medición semanal se conserva.'}
        </Text>
        {passage.questions.map(([prompt, a, b, c, correct], i) => (
          <View key={prompt} style={{ gap: 4 }}>
            <Text style={u.note}>
              {answers[i] === correct ? 'Acierto' : 'Para revisar'} · {prompt}
            </Text>
            <Text style={u.body}>{[a, b, c][correct]}</Text>
          </View>
        ))}
        <Button label={returnToMap ? 'Volver a la ruta' : 'Volver'} run={returnToMap ?? close} />
      </>
    );
  if (seconds) {
    const [question, a, b, c] = passage.questions[answers.length];
    return (
      <>
        <Text style={u.label}>Comprensión · {answers.length + 1} de 3</Text>
        <Text style={u.h2}>{question}</Text>
        {[a, b, c].map((choice, i) => (
          <Pressable
            key={choice}
            accessibilityRole="button"
            style={({ pressed }) => [u.card, pressed && { backgroundColor: tint }]}
            onPress={() => {
              const next = [...answers, i];
              answer(next);
              if (next.length === 3) {
                const result = baseline(
                  index,
                  seconds,
                  next.filter((v, j) => v === passage.questions[j][4]).length,
                );
                log(result);
                report(result);
              }
              onTop();
            }}
          >
            <Text style={u.body}>{choice}</Text>
          </Pressable>
        ))}
      </>
    );
  }
  return (
    <>
      <Text style={u.h1}>
        {active
          ? passage.title
          : !cycle.latest
            ? 'Punto de partida'
            : cycle.ready
              ? 'Diagnóstico semanal'
              : 'Lectura de práctica'}
      </Text>
      {active ? (
        <>
          {passage.text.split('\n\n').map((p) => (
            <Text
              key={p}
              selectable
              style={[
                u.body,
                {
                  fontFamily: serif,
                  fontSize: reader.size,
                  lineHeight: reader.size * (reader.spaced ? 1.86 : 1.55),
                },
              ]}
            >
              {p}
            </Text>
          ))}
          <Button
            label="Terminé de leer"
            run={() => {
              const elapsed = Math.round((Date.now() - start) / 100) / 10;
              if (!validTiming(index, elapsed)) {
                time(0);
                warn(
                  elapsed > 1800
                    ? 'Se superaron los 30 minutos. Inténtalo en un momento sin interrupciones.'
                    : 'La lectura fue demasiado breve para estimar el ritmo. Lee hasta el final y vuelve a intentarlo.',
                );
              } else stop(elapsed);
              onTop();
            }}
          />
        </>
      ) : (
        <>
          <Coach
            name="swift"
            message="Lee como lo harías normalmente. Cuando termines ocultaré el texto y te haré tres preguntas."
          />
          <ExerciseDemo id="baseline" />
          <Text style={u.body}>
            El reloj empieza al pulsar el botón. Mediremos tu ritmo y tu comprensión por separado.
          </Text>
          <Text style={u.note}>
            {repeat
              ? 'Ya has leído este texto. Repetirlo puede facilitar las respuestas. '
              : 'Lectura nueva · 3 preguntas. '}
            {cycle.ready
              ? 'Esta lectura será tu referencia semanal.'
              : 'Practicar ahora no modifica tu próxima fecha.'}
          </Text>
          {!!notice && (
            <Text accessibilityRole="alert" style={u.body}>
              {notice}
            </Text>
          )}
          <Button
            label="Empezar a leer"
            run={() => {
              time(Date.now());
              onTop();
            }}
          />
        </>
      )}
    </>
  );
}
