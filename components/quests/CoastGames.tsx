import React, { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon as Ionicons } from '../ui/Icon';
import Svg, { Circle, Path } from 'react-native-svg';
import {
  cargo,
  coastRound,
  describeSignal,
  isCorrect,
  levels,
  series,
  toggleChoice,
  type CoastGame,
  type Round,
} from '../../lib/coastGames';
import { Coach } from './Coach';
import { Countdown } from './Countdown';
import { LevelPicker } from './LevelPicker';
import { isLevel, maxLevel } from '../../lib/levels';
import { VideoLesson } from './VideoLesson';
import { exerciseFilms } from '../../constants/lessons';
import { Button, Link, Reveal, choiceProps, font, ink, u, useReduced } from './ui';
import { useAppearance } from './useAppearance';

type Props = {
  initialLevel?: number;
  best?: number;
  game: CoastGame;
  onWin: (level: number) => void;
  onExit: () => void;
  onTutor?: () => void;
};
const steps: Record<CoastGame, string[]> = {
  tray: [
    'Tres objetos. Falta uno.',
    'Cinco objetos y más alternativas.',
    'Seis objetos y cinco alternativas.',
    'Ocho objetos a la vez.',
    'Nueve segundos para mirar. Al volver, los objetos cambian de sitio.',
    'Faltan dos objetos de nueve, con reloj y cambio de sitio.',
  ],
  radar: [
    'Forma y símbolo.',
    'Se añade un código.',
    'Códigos de cuatro caracteres y tres señales.',
    'La franja también cuenta. Quince banderas muy parecidas.',
    'El modelo se oculta a los cinco segundos.',
    'Dos modelos que recordar y veinte banderas.',
  ],
};
type Stage = 'intro' | 'observe' | 'choose' | 'review' | 'finish';

function Signal({ value, level }: { value: number; level: number }) {
  const { code, band } = describeSignal(value, level);
  return (
    <View style={s.symbol}>
      <Svg width={46} height={35} viewBox="0 0 46 35">
        <Path d="M5 33V2" stroke="#674E34" strokeWidth={3} strokeLinecap="round" />
        <Path d={value & 1 ? 'M7 3H44L34 15L44 27H7Z' : 'M7 3H44V27H7Z'} fill="#0C5E59" />
        {band === 'con franja' && <Path d="M7 22H40.500V25.500H7Z" fill="#F0A07A" />}
        {value & 2 ? (
          <Path d="M21 6L30 15L21 24L12 15Z" fill="#FFE3A0" />
        ) : (
          <Circle cx={21} cy={15} r={7} fill="#FFE3A0" />
        )}
      </Svg>
      {!!code && <Text style={s.code}>{code}</Text>}
    </View>
  );
}

function Item({ value }: { value: number }) {
  const [name, icon, color] = cargo[value];
  return (
    <View style={s.symbol}>
      <Ionicons name={icon} color={color} size={32} />
      <Text style={s.caption}>{name}</Text>
    </View>
  );
}

function Tray({ items, missing = [] }: { items: number[]; missing?: number[] }) {
  const small = items.length > 6;
  return (
    <View style={s.tray}>
      {items.map((value) => (
        <View key={value} style={[s.slot, small && { width: '25%' }]}>
          {missing.includes(value) ? (
            <View accessibilityLabel="Hueco" accessible style={s.empty}>
              <Text style={u.h2}>?</Text>
            </View>
          ) : (
            <Item value={value} />
          )}
        </View>
      ))}
    </View>
  );
}

function Demo({ game, level }: { game: CoastGame; level: number }) {
  const tray = game === 'tray';
  const config = levels[level - 1];
  const [stage, advance] = useState(0);
  const uncovered = stage > 0;
  const reduced = useReduced();
  return (
    <>
      <View style={s.sample}>
        <Text style={u.label}>Ejemplo</Text>
        {tray ? (
          <>
            <Reveal key={Number(uncovered)} reduced={reduced} style={{ width: '100%' }}>
              <Tray items={[0, 1, 2]} missing={uncovered ? [1] : undefined} />
            </Reveal>
            <Text style={s.caption} accessibilityLiveRegion="polite">
              {stage === 1
                ? '¿Qué objeto falta?'
                : uncovered
                  ? 'Falta el barco. ¿Lo recordabas?'
                  : 'Recuerda los tres objetos en orden.'}
            </Text>
          </>
        ) : (
          <>
            <View
              accessible
              accessibilityLabel="Ejemplo de bandera rectangular con círculo"
              style={s.exampleRow}
            >
              <Signal value={0} level={level} />
              <Ionicons color={ink} size={22} name="arrow-forward" />
              <View style={[s.cell, uncovered && s.correct, { width: 64 }]}>
                <Signal value={0} level={level} />
              </View>
              <View style={[s.cell, { width: 64 }]}>
                <Signal value={level === 1 ? 1 : 4} level={level} />
              </View>
            </View>
            <Reveal key={Number(uncovered)} reduced={reduced}>
              <Text style={s.caption} accessibilityLiveRegion="polite">
                {!uncovered
                  ? '¿Qué bandera coincide con el modelo?'
                  : level === 1
                    ? 'Solo coincide la bandera sin muesca.'
                    : 'La segunda bandera tiene el código invertido.'}
              </Text>
            </Reveal>
          </>
        )}
        <Link
          label={
            tray && stage === 1
              ? 'Ver respuesta'
              : uncovered
                ? 'Repetir ejemplo'
                : tray
                  ? 'Ocultar un objeto'
                  : 'Ver coincidencia'
          }
          icon={stage === (tray ? 2 : 1) ? 'refresh' : 'eye-outline'}
          run={() => advance((stage + 1) % (tray ? 3 : 2))}
        />
      </View>
      <Coach
        name={tray ? 'memo' : 'focus'}
        message={
          tray
            ? 'Observa los ' +
              config.objects +
              (level === 6
                ? ' objetos. Después faltarán dos. Elige cuáles.'
                : ' objetos. Cuando estés listo, ocultaré uno. Elige cuál falta.')
            : 'Marca ' +
              (config.targets === 1
                ? 'la única señal idéntica'
                : 'las ' + config.targets + ' señales idénticas') +
              (level === 6 ? ' a uno de los dos modelos entre ' : ' al modelo entre ') +
              config.signals +
              '. Compara la forma y el símbolo' +
              (level > 1 ? ' y revisa el código.' : '.')
        }
        extra={
          tray
            ? 'Inventa una escena. La llave cae en el barco junto a la brújula.'
            : 'Recorre las filas de izquierda a derecha. Descarta primero las banderas con otro perfil.'
        }
      />
      <Text style={[u.note, s.center]}>
        Supera {series(level).required} de {series(level).rounds} rondas
        {config.watch ? '. Puedes pausar cuando quieras.' : ' a tu ritmo.'}
      </Text>
    </>
  );
}

function Choices({
  round,
  level,
  selected,
  review,
  onSelect,
}: {
  round: Round;
  level: number;
  selected: number[];
  review: boolean;
  onSelect: (index: number) => void;
}) {
  const tray = round.game === 'tray';
  const { accent, tint } = useAppearance();
  const full = round.answers.length > 1 && selected.length === round.answers.length;
  return (
    <View style={s.grid}>
      {round.choices.map((value, i) => {
        const checked = selected.includes(i);
        const correct = review && round.answers.includes(i);
        const wrong = review && checked && !correct;
        const label = tray
          ? cargo[value][0]
          : 'Señal ' + (i + 1) + ', ' + describeSignal(value, level).name;
        return (
          <View
            key={i}
            style={[
              s.slot,
              tray && round.choices.length === 4 && { width: '50%' },
              !tray && level >= 3 && { width: '25%' },
            ]}
          >
            <Pressable
              {...choiceProps(checked, round.answers.length > 1)}
              disabled={review || (full && !checked)}
              accessibilityLabel={
                label + (correct ? ', respuesta correcta' : wrong ? ', incorrecta' : '')
              }
              onPress={() => onSelect(i)}
              style={({ pressed }) => [
                s.cell,
                checked && { borderColor: accent, backgroundColor: tint },
                correct && s.correct,
                wrong && s.wrong,
                pressed && { opacity: 0.74 },
              ]}
            >
              {tray ? <Item value={value} /> : <Signal value={value} level={level} />}
              {(checked || correct) && (
                <View style={s.badge}>
                  <Ionicons
                    size={17}
                    color={wrong ? '#9D3A20' : correct ? '#166443' : accent}
                    name={
                      wrong ? 'close-circle' : correct && !checked ? 'locate' : 'checkmark-circle'
                    }
                  />
                </View>
              )}
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

function feedback(round: Round, selected: number[], level: number) {
  const hit = isCorrect(round, selected);
  if (round.game === 'tray') {
    const names = round.answers.map((i) => '«' + cargo[round.choices[i]][0] + '»').join(' y ');
    return (
      (hit ? '¡Eso es! ' : '') +
      (round.answers.length > 1 ? 'Los objetos que faltan son ' : 'El objeto que falta es ') +
      names +
      '.'
    );
  }
  if (hit)
    return level === 1
      ? '¡Buena vista! Coinciden la forma y el símbolo.'
      : 'Coinciden las banderas y sus códigos. ¡Bien visto!';
  const mismatch = selected.find((i) => !round.answers.includes(i))!;
  const wrong = describeSignal(round.choices[mismatch], level);
  if (round.model.length > 1)
    return (
      'La señal ' + (mismatch + 1) + ' no coincide con ningún modelo. Las correctas están en verde.'
    );
  const target = describeSignal(round.model[0], level);
  const detail =
    wrong.shape !== target.shape
      ? 'la forma de la bandera'
      : wrong.mark !== target.mark
        ? 'el símbolo'
        : wrong.band !== target.band
          ? 'la franja'
          : 'el código';
  return (
    'Revisa ' +
    detail +
    ' en la señal ' +
    (mismatch + 1) +
    '. Las correctas son las marcadas en verde.'
  );
}

export function CoastGames(props: Props) {
  return <Game key={props.game} {...props} />;
}

function Game({ game, onWin, onExit, onTutor, initialLevel = 1, best = 0 }: Props) {
  const tray = game === 'tray';
  const [level, setLevel] = useState(isLevel(initialLevel) ? initialLevel : 1);
  const { rounds, required } = series(level);
  const watch = levels[level - 1].watch?.[game];
  const left = useRef<number>(undefined);
  // From level five the radar's model is shown for a moment and then hidden.
  const [hidden, hide] = useState(false);
  const film = exerciseFilms[game];
  const [stage, setStage] = useState<Stage>('intro');
  const [round, draw] = useState(() => coastRound(game, 1));
  const [selected, select] = useState<number[]>([]);
  const [results, record] = useState<boolean[]>([]);
  const [paused, pause] = useState(false);
  const checked = useRef(false);
  const scroll = useRef<ScrollView>(null);
  const { accent, paper } = useAppearance();
  const reduced = useReduced();
  const review = stage === 'review';
  const playing = stage !== 'intro' && stage !== 'finish';
  const hits = results.filter(Boolean).length;
  const won = hits >= required;
  const last = results.length === rounds;
  const missing = round.answers.map((i) => round.choices[i]);

  useEffect(() => {
    if (!playing) return;
    const sub = AppState.addEventListener('change', (status) => {
      if (status !== 'active') pause(true);
    });
    return () => sub.remove();
  }, [playing]);

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [stage, paused]);

  function start(nextLevel: number, reset: boolean) {
    if (reset) record([]);
    setLevel(nextLevel);
    select([]);
    draw(coastRound(game, nextLevel));
    checked.current = false;
    left.current = undefined;
    hide(false);
    setStage(tray ? 'observe' : 'choose');
  }
  function answer() {
    if (checked.current || selected.length !== round.answers.length) return;
    checked.current = true;
    const next = [...results, isCorrect(round, selected)];
    record(next);
    setStage('review');
    if (next.length === rounds && next.filter(Boolean).length >= required) onWin(level);
  }

  return (
    <View style={{ flex: 1, backgroundColor: paper }}>
      <View style={[s.wrap, u.between]}>
        <Link icon="close" label="Salir" run={onExit} />
        {onTutor && <Link label="Tutor" icon="chatbubble-ellipses-outline" run={onTutor} />}
        {playing && !paused && <Link label="Pausar" icon="pause" run={() => pause(true)} />}
      </View>
      <ScrollView ref={scroll} contentContainerStyle={s.container}>
        <View style={s.wrap}>
          <Text style={u.label}>
            {tray ? 'Memoria visual' : 'Atención selectiva'}
            {stage !== 'intro' ? '  ·  Nivel ' + level : ''}
          </Text>
          <Text
            accessibilityRole="header"
            style={[u.h1, playing && { fontSize: 24, lineHeight: 29 }]}
          >
            {tray ? 'La bandeja' : 'Radar del puerto'}
          </Text>
          <Reveal key={paused ? 'paused' : stage} reduced={reduced} style={{ gap: 14 }}>
            {paused ? (
              <View style={u.card}>
                <Text style={u.h2}>En pausa</Text>
                <Text style={u.body}>Conservas tus respuestas. Continúa cuando quieras.</Text>
                <Button icon="play" label="Reanudar" run={() => pause(false)} />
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
                <Demo key={level} game={game} level={level} />
                <Button label={tray ? 'Observar' : 'Empezar'} run={() => start(level, true)} />
              </>
            ) : stage === 'finish' ? (
              <>
                <Coach
                  result={{
                    label: won ? 'Nivel superado' : 'Otra oportunidad',
                    value: hits + ' de ' + rounds,
                  }}
                  name={tray ? 'memo' : 'focus'}
                  mood={won ? 'success' : 'retry'}
                  message={
                    won
                      ? tray
                        ? 'Prueba a recordar tres detalles al cerrar tu próxima lectura.'
                        : 'Cuando leas un horario, comprueba el destino y la hora antes de elegir.'
                      : tray
                        ? 'Agrupa los objetos de dos en dos y ponles nombre antes de ocultarlos.'
                        : 'Mira primero el borde, después el símbolo y por último el código, si aparece.'
                  }
                />
                {won && level < maxLevel && (
                  <Button label={'Jugar nivel ' + (level + 1)} run={() => start(level + 1, true)} />
                )}
                <Button
                  secondary={won && level < maxLevel}
                  label="Repetir nivel"
                  icon="refresh"
                  run={() => start(level, true)}
                />
                <View style={[u.between, { flexWrap: 'wrap' }]}>
                  <Link label="Elegir nivel" icon="options-outline" run={() => setStage('intro')} />
                  <Link label="Terminar" icon="checkmark" run={onExit} />
                </View>
              </>
            ) : (
              <>
                <View style={u.between}>
                  <Text style={u.note}>
                    Ronda {results.length + Number(!review)} de {rounds}
                  </Text>
                  <Text style={[s.caption, { color: accent }]}>
                    {hits} {hits === 1 ? 'acierto' : 'aciertos'}
                  </Text>
                </View>
                {tray ? (
                  <>
                    <Text style={u.h2}>
                      {stage === 'observe'
                        ? 'Recuerda los objetos'
                        : missing.length > 1
                          ? '¿Qué dos objetos faltan?'
                          : '¿Qué objeto falta?'}
                    </Text>
                    {stage === 'observe' && !!watch && (
                      <Countdown seconds={watch} left={left} onEnd={() => setStage('choose')} />
                    )}
                    <View style={s.sample}>
                      <Tray
                        items={stage === 'observe' ? round.model : round.rest}
                        missing={stage === 'observe' ? undefined : missing}
                      />
                    </View>
                  </>
                ) : (
                  <>
                    {!!watch && !hidden && !review && (
                      <Countdown seconds={watch} left={left} onEnd={() => hide(true)} />
                    )}
                    <View style={[s.sample, u.row]}>
                      {hidden && !review ? (
                        <View accessible accessibilityLabel="Modelo oculto" style={s.empty}>
                          <Ionicons name="eye-off-outline" size={24} color="#995307" />
                        </View>
                      ) : (
                        round.model.map((value) => (
                          <View
                            key={value}
                            accessible
                            accessibilityLabel={'Modelo, ' + describeSignal(value, level).name}
                          >
                            <Signal level={level} value={value} />
                          </View>
                        ))
                      )}
                      <View style={{ flex: 1, gap: 3 }}>
                        <Text style={s.caption}>
                          {level === 1
                            ? 'Marca la señal idéntica'
                            : 'Marca las ' + round.answers.length + ' señales idénticas'}
                        </Text>
                        <Text style={u.note}>
                          {review
                            ? isCorrect(round, selected)
                              ? '¡Correcto!'
                              : 'Revisa la selección.'
                            : selected.length === round.answers.length
                              ? 'Toca para desmarcar.'
                              : selected.length + ' de ' + round.answers.length + ' seleccionadas'}
                        </Text>
                      </View>
                    </View>
                  </>
                )}
                {stage === 'observe' ? (
                  <Button
                    label={level === 6 ? 'Ocultar dos objetos' : 'Ocultar un objeto'}
                    icon="eye-off-outline"
                    run={() => setStage('choose')}
                  />
                ) : (
                  <>
                    <Choices
                      round={round}
                      selected={selected}
                      review={review}
                      level={level}
                      onSelect={(index) => select((old) => toggleChoice(round, old, index))}
                    />
                    {review ? (
                      <>
                        <Text style={u.body} accessibilityLiveRegion="polite">
                          {feedback(round, selected, level)}
                        </Text>
                        <Button
                          label={last ? 'Ver resultado' : 'Siguiente ronda'}
                          run={() => (last ? setStage('finish') : start(level, false))}
                        />
                      </>
                    ) : (
                      <Button
                        disabled={selected.length !== round.answers.length}
                        label="Comprobar"
                        run={answer}
                      />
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
    alignSelf: 'center',
    width: '100%',
    maxWidth: 510,
    paddingHorizontal: 18,
    paddingTop: 6,
    gap: 12,
  },
  container: { paddingBottom: 30 },
  center: { textAlign: 'center' },
  sample: {
    backgroundColor: '#F7EACF',
    borderColor: '#DFC89F',
    borderWidth: 1,
    borderRadius: 22,
    padding: 12,
    alignItems: 'center',
    gap: 7,
  },
  tray: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    backgroundColor: '#FFFCF4',
    paddingVertical: 6,
    borderRadius: 14,
  },
  symbol: { alignItems: 'center', gap: 3 },
  caption: { fontFamily: font.bodyBold, color: ink, fontSize: 13, textAlign: 'center' },
  code: { fontFamily: font.bodyBold, color: ink, fontSize: 15, letterSpacing: 1 },
  empty: {
    width: 50,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#995307',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  slot: { width: '33.33%', padding: 3, alignItems: 'center', justifyContent: 'center' },
  cell: {
    width: '100%',
    minHeight: 70,
    paddingVertical: 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#DBDDD1',
    backgroundColor: '#FFFEFA',
  },
  correct: { borderColor: '#186740', backgroundColor: '#E2F2E6' },
  wrong: { borderColor: '#AD452B', backgroundColor: '#FFE9DE' },
  badge: { position: 'absolute', top: -5, right: -3, backgroundColor: '#FFF', borderRadius: 10 },
  exampleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
