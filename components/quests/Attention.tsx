import React, { useEffect, useState, useRef } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path } from 'react-native-svg';
import { attentionRound, ringParts } from '../../lib/training';
import { focusLevel } from '../../lib/adaptive';
import { compareVisual } from '../../lib/guidance';
import { useReader, usePracticeLog } from '../../store/useReaderSettings';
import { Coach, Segment, useLevel } from './Coach';
import { Button, Link, u, ink } from './ui';
import { useAppearance } from './useAppearance';

const icons = ['ellipse', 'triangle', 'diamond'] as const;
const names = ['círculo', 'triángulo', 'rombo'];
const directions = [
  'arriba',
  'arriba a la derecha',
  'a la derecha',
  'abajo a la derecha',
  'abajo',
  'abajo a la izquierda',
  'a la izquierda',
  'arriba a la izquierda',
];
function describe(code: number, withDot: boolean) {
  if (code < 3) return names[code];
  const { gap, dot } = ringParts(code);
  return 'aro abierto ' + directions[gap] + (withDot ? ', punto ' + directions[dot] : '');
}
function SymbolView({
  code,
  withDot,
  color,
  size = 34,
}: {
  code: number;
  withDot: boolean;
  color: string;
  size?: number;
}) {
  if (code < 3) return <Ionicons name={icons[code]} size={size} color={color} />;
  const { gap, dot } = ringParts(code);
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path
        d="M 26 6.25 A 15 15 0 1 1 14 6.25"
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
        transform={'rotate(' + gap * 45 + ' 20 20)'}
      />
      {withDot && (
        <Circle cx={20} cy={13} r={3.1} fill={color} transform={'rotate(' + dot * 45 + ' 20 20)'} />
      )}
    </Svg>
  );
}
const places = [
  'arriba a la izquierda',
  'arriba',
  'arriba a la derecha',
  'izquierda',
  'derecha',
  'abajo a la izquierda',
  'abajo',
  'abajo a la derecha',
];
type Step = 'intro' | 'fix' | 'show' | 'middle' | 'locate' | 'answer' | 'retry' | 'finish';

export function Attention({
  adaptive = false,
  mode,
  paused,
  onTop,
  returnToMap,
}: {
  adaptive?: boolean;
  mode: 'shapes' | 'center';
  paused: boolean;
  onTop: () => void;
  returnToMap?: () => void;
}) {
  const center = mode === 'center';
  const [savedLevel, saveLevel] = useLevel(mode);
  const reader = useReader();
  const personal = adaptive || !!returnToMap;
  const [initial] = useState(() => focusLevel(reader.attempts ?? [], mode, Date.now()));
  const [routeLevel, setRouteLevel] = useState(initial.level);
  const goal = center ? 3 : 4;
  const level = personal ? routeLevel : savedLevel;
  const setLevel = personal ? setRouteLevel : saveLevel;
  const { accent, tint } = useAppearance();
  const log = usePracticeLog();
  const [comparison, compare] = useState<string>();
  const [step, go] = useState<Step>('intro');
  const [round, draw] = useState(() => attentionRound(level, center));
  const [clock, setClock] = useState(0);
  const [left, time] = useState(0);
  const answered = useRef(false);
  const columns = center || level === 0 ? 3 : level + 3;
  const seconds = center ? 0 : [0, 10, 5][clock];
  const [results, set] = useState<{ position: boolean; middle: boolean }[]>([]);
  const [middle, pick] = useState(-1);
  const [chosen, mark] = useState(-1);
  const hits = results.filter((r) => r.position && r.middle).length;
  const centers = results.filter((r) => r.middle).length;
  const placed = results.filter((r) => r.position).length;
  const last = results[results.length - 1];
  const recommended =
    personal && results.length === 5
      ? focusLevel(reader.attempts ?? [], mode, Date.now()).level
      : hits >= 4
        ? Math.min(2, level + 1)
        : hits < 3
          ? Math.max(0, level - 1)
          : level;
  const nextRound = () => {
    answered.current = false;
    time(seconds);
    draw(attentionRound(level, center));
    pick(-1);
    mark(-1);
    go(center ? 'fix' : 'show');
    onTop();
  };
  useEffect(() => {
    if ((!center && !seconds) || !['fix', 'show', 'middle', 'locate'].includes(step)) return;
    if (paused) {
      go('retry');
      return;
    }
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') go('retry');
    });
    const timer =
      center && (step === 'fix' || step === 'show')
        ? setTimeout(
            () => go(step === 'fix' ? 'show' : 'middle'),
            step === 'fix' ? 1250 : round.duration,
          )
        : undefined;
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [center, paused, step, round, seconds]);
  const answer = (i: number) => {
    if (answered.current) return;
    answered.current = true;
    const result = { position: i === round.index, middle: !center || middle === round.middle };
    mark(i);
    set([...results, result]);
    go('answer');
    if (results.length === 4) {
      const attempt = {
        kind: 'attention' as const,
        mode,
        level,
        hits: hits + Number(result.position && result.middle),
        total: 5,
        centers: center ? centers + Number(result.middle) : 0,
      };
      compare(
        reader.coachHints === false
          ? undefined
          : compareVisual({ ...attempt, at: Date.now() }, reader.attempts ?? []),
      );
      log(attempt);
    }
  };
  const expire = useRef(answer);
  expire.current = answer;
  useEffect(() => {
    if (!seconds || step !== 'show' || paused) return;
    const deadline = Date.now() + seconds * 1000;
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      time(remaining);
      if (!remaining) {
        clearInterval(interval);
        expire.current(-2);
      }
    }, 100);
    return () => clearInterval(interval);
  }, [seconds, paused, step, round]);
  const reveal = step === 'answer';
  const shown = step === 'show' || reveal;
  const enabled = center ? step === 'locate' : step === 'show';
  const cells = center ? [0, 1, 2, 3, -1, 4, 5, 6, 7] : round.shapes.map((_, i) => i);
  const coach = center ? 'calm' : 'focus';
  return (
    <>
      <Text style={u.h1}>{center ? 'Punto central' : 'Buscar figuras'}</Text>
      {step === 'intro' ? (
        <>
          {personal &&
            level === initial.level &&
            !results.length &&
            reader.coachHints !== false && <Text style={u.note}>{initial.why}</Text>}
          <Segment
            values={['Nivel 1', 'Nivel 2', 'Nivel 3']}
            selected={level}
            onChange={setLevel}
          />
          <Coach
            name={coach}
            message={
              center
                ? 'Mira el punto. Cuando aparezcan las figuras, recuerda la del centro y dónde estaba la que te pido en el borde.'
                : [
                    'Encuentra la única figura idéntica al modelo.',
                    'Compara la abertura de cada aro. Solo uno apunta en la misma dirección que el modelo.',
                    'Busca el aro que coincida tanto en la abertura como en la posición del punto. Solo hay uno.',
                  ][level]
            }
            extra={
              center
                ? 'Te preguntaré primero por el centro y luego por la posición. Puedes acertar una parte sin acertar la otra.'
                : level
                  ? 'Imagina un reloj. ¿A qué hora apunta la abertura? Descarta el resto antes de comparar el punto.'
                  : 'Compara los bordes. Descarta las figuras con otro número de puntas.'
            }
          />
          <View style={[u.row, { justifyContent: 'center', gap: 22, paddingVertical: 14 }]}>
            {!center && level
              ? [3, 5, level === 2 ? 19 : 8].map((code, i) => (
                  <SymbolView
                    key={code}
                    code={code}
                    withDot={level === 2}
                    color={i === 1 ? accent : ink}
                  />
                ))
              : icons.map((icon, i) => (
                  <Ionicons key={icon} name={icon} size={36} color={i === 1 ? accent : ink} />
                ))}
          </View>
          <Text style={u.body}>
            {center
              ? '5 rondas · ' + ['1,9', '1,35', '0,95'][level] + ' s para observar cada tablero.'
              : '5 rondas · ' + [6, 16, 25][level] + ' figuras por tablero.'}
          </Text>
          {!center && (
            <>
              <Text style={u.label}>Tiempo por ronda</Text>
              <Segment
                values={['Sin límite', '10 s', '5 s']}
                selected={clock}
                onChange={setClock}
              />
            </>
          )}
          {returnToMap && (
            <Text style={u.note}>
              Para avanzar, acierta al menos {goal} de 5 rondas{center ? ' en las dos partes' : ''}.
            </Text>
          )}
          <Button label="Empezar" run={nextRound} />
        </>
      ) : step === 'retry' ? (
        <>
          <Text style={u.body}>Pausamos la ronda. Te mostraré otra sin contar esta.</Text>
          <Button label="Reanudar" run={nextRound} />
        </>
      ) : step === 'finish' ? (
        <>
          <Text style={u.h2}>
            {hits} de 5 rondas completas · Nivel {level + 1}
          </Text>
          {center && (
            <Text style={u.body}>
              Centro {centers}/5 · Posición {placed}/5
            </Text>
          )}
          <Coach
            name={coach}
            mood={hits >= (returnToMap ? goal : 4) ? 'success' : 'think'}
            message={
              (comparison ? comparison + ' ' : '') +
              (returnToMap && hits >= goal
                ? center
                  ? 'Has recordado el centro y la posición en ' + hits + ' rondas. Paso superado.'
                  : 'Has distinguido la figura correcta en ' + hits + ' rondas. Paso superado.'
                : center && centers < placed
                  ? 'Recuerdas mejor la posición. Fija primero la forma del centro.'
                  : center && placed < centers
                    ? 'Reconoces mejor el centro. Imagina la posición como una hora en un reloj.'
                    : hits >= 4
                      ? recommended > level
                        ? 'Acertaste al menos cuatro rondas. Prueba el siguiente nivel.'
                        : 'Repite con otra distribución para confirmar tu precisión.'
                      : level && !center
                        ? 'Prueba primero sin reloj. Fíjate en la abertura y después en el punto.'
                        : 'Busca un rasgo de la figura, como el número de puntas. Repite con calma.')
            }
          />
          {returnToMap && hits >= goal ? (
            <Button label="Volver a la ruta" run={returnToMap} />
          ) : (
            <>
              {returnToMap && (
                <Text style={u.note}>
                  Para avanzar necesitas {goal} aciertos. Vuelve a probar con cinco rondas nuevas.
                </Text>
              )}
              <Button
                label={
                  recommended === level ? 'Repetir nivel' : 'Probar nivel ' + (recommended + 1)
                }
                run={() => {
                  setLevel(recommended);
                  set([]);
                  go('intro');
                  onTop();
                }}
              />
              <Link
                label="Elegir nivel"
                run={() => {
                  set([]);
                  go('intro');
                  onTop();
                }}
              />
            </>
          )}
        </>
      ) : (
        <>
          <Text style={u.label}>
            Ronda {results.length + Number(!reveal)} de 5 · Nivel {level + 1}
            {seconds && !reveal ? ' · ' + left + ' s' : ''}
          </Text>
          <View style={[u.row, { minHeight: 50 }]}>
            <SymbolView
              code={round.symbol}
              withDot={!center && level === 2}
              color={accent}
              size={42}
            />
            <Text style={[u.h2, { flex: 1, fontSize: 21 }]}>
              {step === 'middle'
                ? '¿Qué viste en el centro?'
                : step === 'locate'
                  ? '¿Dónde estaba el ' + names[round.symbol] + '?'
                  : reveal
                    ? last.position && last.middle
                      ? '¡Correcto!'
                      : 'Observa la solución'
                    : !center && level
                      ? level === 2
                        ? 'Iguala abertura y punto'
                        : 'Iguala la abertura'
                      : (center ? 'En el borde, busca el ' : 'Busca el ') + names[round.symbol]}
            </Text>
          </View>
          <View
            style={{
              width: '100%',
              maxWidth: columns === 3 ? 324 : 380,
              alignSelf: 'center',
              gap: 6,
            }}
          >
            {Array.from({ length: cells.length / columns }, (_, row) => (
              <View key={row} style={{ flexDirection: 'row', gap: 6 }}>
                {cells.slice(row * columns, (row + 1) * columns).map((i) => {
                  const central = i === -1;
                  const correct = reveal && (i === round.index || central);
                  const error = reveal && chosen === i && !correct;
                  return (
                    <Pressable
                      key={i}
                      accessibilityRole="button"
                      disabled={central || !enabled}
                      accessibilityLabel={
                        central
                          ? 'Centro'
                          : center
                            ? places[i]
                            : describe(round.shapes[i], level === 2) + ', casilla ' + (i + 1)
                      }
                      onPress={() => answer(i)}
                      style={({ pressed }) => ({
                        flex: 1,
                        aspectRatio: 1.16,
                        minHeight: 48,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: 16,
                        backgroundColor: correct
                          ? accent
                          : error
                            ? '#FCE0D3'
                            : central || pressed
                              ? tint
                              : '#FFFEFA',
                        borderWidth: 1,
                        borderColor: error ? '#993D29' : '#D9DFD6',
                      })}
                    >
                      {shown ? (
                        <SymbolView
                          code={central ? round.middle : round.shapes[i]}
                          withDot={!center && level === 2}
                          size={32}
                          color={correct ? 'white' : ink}
                        />
                      ) : central ? (
                        <Ionicons name="ellipse" size={11} color={accent} />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
          {step === 'middle' && (
            <View style={u.row}>
              {[0, 1].map((n) => (
                <Pressable
                  key={n}
                  accessibilityRole="button"
                  onPress={() => {
                    pick(n);
                    go('locate');
                  }}
                  style={[u.card, u.row, { flex: 1, justifyContent: 'center', padding: 12 }]}
                >
                  <Ionicons name={icons[n]} size={20} color={ink} />
                  <Text style={u.body}>{names[n]}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {reveal && (
            <>
              <Text accessibilityLiveRegion="polite" style={u.body}>
                {center
                  ? (last.middle
                      ? 'Centro correcto. '
                      : 'En el centro había un ' + names[round.middle] + '. ') +
                    (last.position ? 'Posición correcta.' : 'Estaba ' + places[round.index] + '.')
                  : last.position
                    ? 'Identificaste el ' + describe(round.symbol, level === 2) + '.'
                    : (chosen === -2 ? 'Se acabó el tiempo. ' : '') +
                      'Solución en la casilla ' +
                      (round.index + 1) +
                      ': ' +
                      describe(round.symbol, level === 2) +
                      '.'}
              </Text>
              <Button
                label={results.length === 5 ? 'Ver resultado' : 'Siguiente ronda'}
                run={() => {
                  if (results.length === 5) {
                    go('finish');
                    onTop();
                  } else nextRound();
                }}
              />
            </>
          )}
        </>
      )}
    </>
  );
}
