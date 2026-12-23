import React, { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon as Ionicons } from '../ui/Icon';
import {
  type Signal,
  type Trial,
  type TextGame,
  rules,
  weather,
  goal,
  limit,
  textSet,
  explain,
} from '../../lib/textGames';
import { Coach } from './Coach';
import { Countdown } from './Countdown';
import { LevelPicker } from './LevelPicker';
import { VideoLesson } from './VideoLesson';
import { exerciseFilms } from '../../constants/lessons';
import { isLevel, maxLevel } from '../../lib/levels';
import { Button, Link, Reveal, font, ink, serif, u, useReduced } from './ui';
import { useAppearance } from './useAppearance';

type Props = {
  game: TextGame;
  onWin: (level: number) => void;
  onExit: () => void;
  onTutor?: () => void;
  initialLevel?: number;
  best?: number;
};
const steps: Record<TextGame, string[]> = {
  intruder: [
    'Historias de tres frases.',
    'Historias de cuatro frases.',
    'Historias de cinco frases.',
    'Seis frases y un solo cambio.',
    'Siete frases, con tiempo para una lectura.',
    'Con reloj, y puede que nada haya cambiado.',
  ],
  switch: [
    'Dos reglas y dos respuestas.',
    'Tres respuestas y más señales.',
    'Llega la tercera regla, la inicial.',
    'Tres reglas y cinco respuestas.',
    'Seis respuestas y siete segundos por señal.',
    'Una cuarta regla, busca la pista que se repite. Seis segundos.',
  ],
};
function Forecast({ signal }: { signal: Signal }) {
  const [symbol, word, letter] = signal.values;
  const initial = letter === undefined ? '' : weather[letter][0][0];
  return (
    <View style={[u.card, s.forecast]}>
      <Text style={s.rule} accessibilityLiveRegion="polite">
        Sigue la regla · {rules[signal.rule]}
      </Text>
      <View
        accessible
        accessibilityLabel={
          'Símbolo de ' +
          weather[symbol][0] +
          ', palabra ' +
          weather[word][0] +
          (initial ? ', inicial ' + initial : '')
        }
        style={[u.row, { justifyContent: 'center', gap: 15, flexWrap: 'wrap' }]}
      >
        <Ionicons name={weather[symbol][1]} size={42} color={ink} />
        <Text style={u.h2}>{weather[word][0]}</Text>
        {!!initial && <Text style={s.initial}>{initial}</Text>}
      </View>
    </View>
  );
}
function Intro({ memory, level }: { memory: boolean; level: number }) {
  const [rule, setRule] = useState(0);
  const [changed, compare] = useState(false);
  const reduced = useReduced();
  return (
    <>
      <Coach
        name={memory ? 'memo' : 'focus'}
        message={
          memory
            ? 'Lee una vez. Al ocultar el texto, toca la única frase que ha cambiado.'
            : 'La regla cambia entre señales. Toca lo que indica la regla activa.'
        }
      />
      <Text style={u.label}>Ejemplo</Text>
      {memory ? (
        <View style={[u.card, s.forecast]}>
          <Reveal key={Number(changed)} reduced={reduced}>
            <Text style={s.read} accessibilityLiveRegion="polite">
              El barco volvió{' '}
              {changed ? <Text style={s.emphasis}>al atardecer</Text> : 'al amanecer'}.
            </Text>
          </Reveal>
          <Text style={u.note}>
            {changed ? 'Cambió la hora. Antes era al amanecer.' : 'Imagina el regreso del barco.'}
          </Text>
          <Link
            label={changed ? 'Ver original' : 'Cambiar un detalle'}
            icon="swap-horizontal-outline"
            run={() => compare(!changed)}
          />
        </View>
      ) : (
        <>
          <Reveal reduced={reduced} key={rule}>
            <Forecast
              signal={{ rule, values: rule === 3 ? [2, 1, 2] : level >= 3 ? [0, 1, 2] : [0, 1] }}
            />
          </Reveal>
          <View style={[u.between, { flexWrap: 'wrap' }]}>
            <Text style={s.caption} accessibilityLiveRegion="polite">
              Toca «{weather[rule === 3 ? 2 : rule][0]}»
            </Text>
            <Link
              label="Cambiar regla"
              icon="swap-horizontal-outline"
              run={() => setRule((rule + 1) % (level === 6 ? 4 : level >= 3 ? 3 : 2))}
            />
          </View>
          {level >= 3 && (
            <Text style={u.note}>
              {rule === 3
                ? 'La nube y la inicial N dicen lo mismo. La palabra intenta distraerte.'
                : 'La inicial N indica «Nube». Elige la palabra que empieza por esa letra.'}
            </Text>
          )}
        </>
      )}
    </>
  );
}
export function TextGames(props: Props) {
  return <Session key={props.game} {...props} />;
}
function Session({ game, initialLevel = 1, best = 0, onWin, onExit, onTutor }: Props) {
  const [level, setLevel] = useState(isLevel(initialLevel) ? initialLevel : 1);
  const left = useRef<number>(undefined);
  const [trials, deal] = useState<Trial[]>([]);
  const [index, move] = useState(0);
  const [hits, score] = useState(0);
  // -1 records a signal that ran out of time.
  const [chosen, pick] = useState<number>();
  const [stage, show] = useState<'intro' | 'read' | 'answer' | 'feedback' | 'finish'>('intro');
  const [paused, pause] = useState(false);
  const locked = useRef(false);
  const scroll = useRef<ScrollView>(null);
  const { paper, accent } = useAppearance();
  const reduced = useReduced();
  const memory = game === 'intruder';
  const film = exerciseFilms[game];
  const playing = stage !== 'intro' && stage !== 'finish';
  const { total, required } = goal(game, level);
  const trial = trials[index];
  const seconds = trial ? limit(trial, level) : 0;
  const won = hits >= required;
  const last = index === total - 1;
  const review = stage === 'feedback';
  useEffect(() => {
    if (!playing) return;
    const listener = AppState.addEventListener('change', (state) => {
      if (state !== 'active') pause(true);
    });
    return () => listener.remove();
  }, [playing]);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [stage, paused, index]);
  function open(n: number) {
    locked.current = false;
    left.current = undefined;
    move(n);
    pick(undefined);
    show(memory ? 'read' : 'answer');
  }
  function start(n: number) {
    deal(textSet(game, n, Math.random, trials));
    setLevel(n);
    score(0);
    open(0);
  }
  function answer(i: number) {
    if (locked.current || stage !== 'answer') return;
    locked.current = true;
    const next = hits + Number(i === trial.key);
    score(next);
    pick(i);
    show('feedback');
    if (last && next >= required) onWin(level);
  }
  return (
    <View style={{ flex: 1, backgroundColor: paper }}>
      <View style={[u.between, s.wrap]}>
        <Link icon="close" label="Salir" run={onExit} />
        {onTutor && <Link label="Tutor" icon="chatbubble-ellipses-outline" run={onTutor} />}
        {playing && !paused && <Link icon="pause" label="Pausar" run={() => pause(true)} />}
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: 30 }}>
        <View style={s.wrap}>
          <Text style={u.label}>
            {memory ? 'Memoria de lectura' : 'Atención selectiva'}
            {stage === 'intro' ? '' : ' · Nivel ' + level}
          </Text>
          <Text style={playing ? u.h2 : u.h1} accessibilityRole="header">
            {memory ? 'El intruso' : 'Cambio de regla'}
          </Text>
          <Reveal key={paused ? 'pause' : stage + index} reduced={reduced} style={{ gap: 14 }}>
            {paused ? (
              <View style={u.card}>
                <Text style={u.h2}>En pausa</Text>
                <Text style={u.note}>Tu ronda te espera.</Text>
                <Button label="Reanudar" icon="play" run={() => pause(false)} />
              </View>
            ) : stage === 'intro' ? (
              <>
                <LevelPicker
                  level={level}
                  best={best}
                  note={steps[game][level - 1]}
                  onChange={setLevel}
                />
                {film && <VideoLesson label="Cómo funciona y para qué sirve" lesson={film} />}
                <Intro key={level} memory={memory} level={level} />
                <Text style={u.note}>
                  Acierta {required} de {total} {memory ? 'historias' : 'señales'}
                  {level < 5 ? ' a tu ritmo.' : '. Puedes pausar cuando quieras.'}
                </Text>
                <Button
                  label={memory ? 'Leer la primera historia' : 'Empezar'}
                  run={() => start(level)}
                />
              </>
            ) : stage === 'finish' ? (
              <>
                <Coach
                  result={{
                    label: won ? 'Nivel superado' : 'Otra oportunidad',
                    value: hits + ' de ' + total,
                  }}
                  name={memory ? 'memo' : 'focus'}
                  mood={won ? 'success' : 'retry'}
                  message={
                    memory
                      ? won
                        ? 'Ahora prueba con un libro. Cierra la página y recuerda tres detalles antes de volver a mirarla.'
                        : 'Al leer, imagina quién hizo qué, dónde y cuándo. Busca el detalle que no encaja en esa escena.'
                      : won
                        ? 'Cuando consultes un horario, elige primero el dato que buscas. Después, recorre solo esa columna.'
                        : 'Antes de responder, dime en voz baja qué regla toca. Vuelve a leerla en cada señal.'
                  }
                />
                {won && level < maxLevel && (
                  <Button label={'Jugar nivel ' + (level + 1)} run={() => start(level + 1)} />
                )}
                <Button
                  secondary={won && level < maxLevel}
                  icon="refresh"
                  label="Repetir nivel"
                  run={() => start(level)}
                />
                <View style={[u.between, { flexWrap: 'wrap' }]}>
                  <Link icon="options-outline" label="Elegir nivel" run={() => show('intro')} />
                  <Link icon="checkmark" label="Terminar" run={onExit} />
                </View>
              </>
            ) : (
              <>
                <View style={u.between}>
                  <Text style={u.note}>
                    Ronda {index + 1} de {total}
                  </Text>
                  <Text style={[s.caption, { color: accent }]}>
                    {hits} {hits === 1 ? 'acierto' : 'aciertos'}
                  </Text>
                </View>
                {stage === 'read' && trial.game === 'intruder' ? (
                  <>
                    {!!seconds && (
                      <Countdown seconds={seconds} left={left} onEnd={() => show('answer')} />
                    )}
                    <View style={[u.card, s.forecast]}>
                      <Text style={s.caption}>{trial.passage.title}</Text>
                      <Text style={s.read}>{trial.passage.text}</Text>
                    </View>
                    <Button
                      label="Ocultar el texto"
                      icon="eye-off-outline"
                      run={() => show('answer')}
                    />
                  </>
                ) : (
                  <>
                    {trial.game === 'switch' && !!seconds && !review && (
                      <Countdown seconds={seconds} left={left} onEnd={() => answer(-1)} />
                    )}
                    {trial.game === 'switch' ? (
                      <Forecast signal={trial.signal} />
                    ) : (
                      <Text style={s.caption}>
                        {review
                          ? trial.passage.original
                            ? 'La frase inventada'
                            : 'Nada había cambiado'
                          : '¿Qué frase ha cambiado?'}
                      </Text>
                    )}
                    <View style={memory ? { gap: 8 } : s.grid}>
                      {trial.choices.map((choice, i) => {
                        const correct = review && i === trial.key;
                        const wrong = review && i === chosen && !correct;
                        if (memory && review && !correct && !wrong) return null;
                        return (
                          <Pressable
                            key={choice}
                            disabled={review}
                            accessibilityRole="button"
                            accessibilityLabel={
                              choice +
                              (correct
                                ? ', respuesta correcta'
                                : wrong
                                  ? ', tu respuesta incorrecta'
                                  : '')
                            }
                            accessibilityState={{ disabled: review }}
                            onPress={() => answer(i)}
                            style={({ pressed }) => [
                              s.option,
                              !memory && s.forecastOption,
                              correct && s.correct,
                              wrong && s.wrong,
                              pressed && { opacity: 0.68 },
                            ]}
                          >
                            <Text
                              style={[
                                u.body,
                                { flexShrink: 1, fontFamily: memory ? font.body : font.bodyBold },
                              ]}
                            >
                              {choice}
                            </Text>
                            {(correct || wrong) && (
                              <Ionicons
                                name={correct ? 'checkmark-circle' : 'close-circle'}
                                color={correct ? '#176047' : '#A04222'}
                                size={21}
                              />
                            )}
                          </Pressable>
                        );
                      })}
                    </View>
                    {review && chosen !== undefined && (
                      <>
                        <Text accessibilityLiveRegion="polite" style={u.body}>
                          {chosen < 0 ? 'Se acabó el tiempo. ' : ''}
                          {explain(trial, chosen)}
                        </Text>
                        <Button
                          label={last ? 'Ver resultado' : 'Siguiente ronda'}
                          run={() => (last ? show('finish') : open(index + 1))}
                        />
                      </>
                    )}
                  </>
                )}
              </>
            )}
          </Reveal>
        </View>
      </ScrollView>
    </View>
  );
}
const s = StyleSheet.create({
  wrap: {
    width: '100%',
    maxWidth: 550,
    alignSelf: 'center',
    paddingHorizontal: 18,
    gap: 12,
    paddingTop: 6,
  },
  caption: { fontFamily: font.bodyBold, fontSize: 16, color: ink },
  forecast: { backgroundColor: '#F7EFDA', borderColor: '#E2D6BA' },
  read: { fontFamily: serif, fontSize: 21, lineHeight: 31, color: ink },
  emphasis: { fontWeight: '700', color: '#9F4018' },
  rule: {
    alignSelf: 'center',
    fontFamily: font.bodyBold,
    color: '#FFF9EC',
    backgroundColor: '#184C43',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 18,
    fontSize: 16,
    textAlign: 'center',
  },
  initial: {
    fontSize: 23,
    color: '#764817',
    fontFamily: font.bodyBold,
    borderColor: '#9F7240',
    borderWidth: 2,
    textAlign: 'center',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  option: {
    minHeight: 54,
    borderWidth: 1,
    borderRadius: 15,
    paddingVertical: 11,
    paddingHorizontal: 15,
    gap: 6,
    backgroundColor: '#FFFDF9',
    borderColor: '#C8CCC1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  forecastOption: { width: '47%', justifyContent: 'center', minHeight: 64 },
  correct: { backgroundColor: '#E1F0DE', borderColor: '#176047' },
  wrong: { backgroundColor: '#FBE2D7', borderColor: '#A04222' },
});
