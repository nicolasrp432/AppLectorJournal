import React, { useState, useRef } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Icon as Ionicons } from '../ui/Icon';
import { usePracticeLog, useReader, useReaderSettings } from '../../store/useReaderSettings';
import { useTrail } from '../../store/useTrail';
import { compareVisual } from '../../lib/guidance';
import { initialSchulte } from '../../lib/practice';
import {
  directions,
  directionComparison,
  ladder,
  keyFor,
  sequence,
  sizesFor,
  stageAt,
  type Direction,
} from '../../lib/training';
import { shuffled } from '../../lib/warmups';
import { Coach, Segment } from './Coach';
import { ExerciseDemo } from './ExerciseDemo';
import { exerciseFilms } from '../../constants/lessons';
import { VideoLesson } from './VideoLesson';
import { Button, Link, font, ink, Reveal, u, useReduced } from './ui';
import { useAppearance } from './useAppearance';

type Run = {
  cells: number[];
  start: number;
  count: number;
  errors: number;
  miss?: number;
  size: number;
  direction: Direction;
  guided: boolean;
};
const seconds = (s: number) => s.toFixed(2).replace('.', ',') + ' s';
export function Schulte({
  onTop,
  coastStep,
  returnToMap,
}: {
  onTop: () => void;
  coastStep?: number;
  returnToMap?: () => void;
}) {
  const { accent, tint } = useAppearance();
  const { height, width } = useWindowDimensions();
  const reduced = useReduced();
  const log = usePracticeLog();
  const reader = useReader();
  const history = reader.schulte ?? initialSchulte;
  const path = ladder(reader.attempts ?? []);
  const sizes = sizesFor(width);
  const available = sizes.length * 3;
  const [guided, guide] = useState(!returnToMap);
  const [run, set] = useState<Run>();
  const latest = useRef<Run | undefined>(undefined);
  const [score, report] = useState<{
    time: number;
    errors: number;
    record: boolean;
    comparison?: string;
    advanced: boolean;
    stage: number;
  }>();
  const stage = score?.stage ?? Math.min(14, path.stage);
  const locked = guided && (stage >= available || path.stage === 15);
  const chosen = returnToMap
    ? stageAt(coastStep === 7 ? 1 : 0)
    : guided
      ? stageAt(stage)
      : {
          size: Math.min(sizes.length + 2, history.level + 2),
          direction: history.direction ?? (history.reverse ? 1 : 0),
        };
  const { size, direction } = run ?? chosen;
  const order = sequence(size, direction);
  const total = order.length;
  const key = keyFor(size, direction);
  const best = history.best[key];
  const comparison = directionComparison(reader.attempts ?? [], size);
  const owner = useTrail((s) => s.owner) ?? 'guest';
  const save = useReaderSettings((s) => s.save);
  const failed = useReaderSettings((s) => s.failed);
  function configure(n = size, d = direction) {
    latest.current = undefined;
    set(undefined);
    report(undefined);
    if (!guided && !returnToMap)
      save(owner, { schulte: { ...history, level: n - 2, direction: d, reverse: d === 1 } });
    onTop();
  }
  function start() {
    latest.current = {
      size,
      direction,
      guided,
      cells: shuffled(total).map((n) => n + 1),
      count: 0,
      errors: 0,
      start: Date.now(),
    };
    set(latest.current);
    report(undefined);
    onTop();
  }
  function touch(n: number) {
    const state = latest.current;
    if (!state || order.indexOf(n) < state.count) return;
    const right = n === order[state.count];
    const next = {
      ...state,
      count: state.count + Number(right),
      errors: state.errors + Number(!right),
      miss: right ? undefined : n,
    };
    if (next.count === total) {
      const time = Math.max(0.01, Math.round((Date.now() - state.start) / 10) / 100);
      const record = next.errors === 0 && (!best || time < best);
      const advanced = guided && next.errors === 0 && !!path.reference && time <= path.goal;
      latest.current = undefined;
      set(undefined);
      const attempt = {
        kind: 'schulte' as const,
        size,
        direction,
        seconds: time,
        errors: next.errors,
        guided,
      };
      const comparison =
        reader.coachHints === false
          ? undefined
          : compareVisual({ ...attempt, at: Date.now() }, reader.attempts ?? []);
      report({ time, errors: next.errors, record, advanced, stage, comparison });
      log(attempt);
      onTop();
    } else {
      latest.current = next;
      set(next);
    }
  }
  const hint =
    direction === 2
      ? 'Alterna los extremos. Empieza por ' +
        order.slice(0, 4).join(', ') +
        ' y sigue hacia el centro.'
      : 'Toca del ' + order[0] + ' al ' + order[total - 1] + ' en orden.';
  return (
    <>
      <View style={u.between}>
        <Text
          accessibilityRole="header"
          style={[u.h1, { flex: 1, fontSize: width < 360 ? 25 : 30 }]}
        >
          Tabla de Schulte
        </Text>
        <Text style={u.label}>
          {guided ? 'Reto ' + (stage + 1) + ' / 15' : size + ' × ' + size}
        </Text>
      </View>
      {run ? (
        <View style={{ gap: 12 }}>
          <View style={u.between}>
            <Text
              accessibilityLiveRegion="polite"
              style={[u.h2, { color: run.miss ? '#A64622' : ink }]}
            >
              {run.miss ? 'Busca el ' : 'Toca el '}
              {order[run.count]}
            </Text>
            <Text style={u.note}>
              {run.count} de {total} · {run.errors} {run.errors === 1 ? 'fallo' : 'fallos'}
            </Text>
          </View>
          <View
            style={{
              gap: 4,
              width: '100%',
              maxWidth: Math.min(480, Math.max(size * 48, height - 296)),
              alignSelf: 'center',
            }}
          >
            {Array.from({ length: size }, (_, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 4 }}>
                {run.cells.slice(i * size, (i + 1) * size).map((n) => {
                  const done = order.indexOf(n) < run.count;
                  const wrong = n === run.miss;
                  return (
                    <Pressable
                      key={n}
                      accessibilityRole="button"
                      accessibilityLabel={String(n)}
                      disabled={done}
                      accessibilityState={{ disabled: done }}
                      onPress={() => touch(n)}
                      style={({ pressed }) => ({
                        flex: 1,
                        minHeight: 44,
                        aspectRatio: 1,
                        borderRadius: size >= 5 ? 11 : 17,
                        justifyContent: 'center',
                        alignItems: 'center',
                        backgroundColor: done
                          ? tint
                          : wrong
                            ? '#FCE6DB'
                            : pressed
                              ? accent
                              : '#FFFEFA',
                        borderWidth: 1,
                        borderColor: wrong ? '#A64622' : done ? 'transparent' : '#D4DBD1',
                      })}
                    >
                      {({ pressed }) =>
                        done ? (
                          <Ionicons name="checkmark" size={21} color={accent} />
                        ) : (
                          <Text
                            style={{
                              fontFamily: font.bodyBold,
                              color: pressed ? 'white' : wrong ? '#A64622' : ink,
                              fontSize: size >= 5 ? 20 : 26,
                            }}
                          >
                            {n}
                          </Text>
                        )
                      }
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
          <Link
            label={returnToMap ? 'Reiniciar' : 'Reiniciar o cambiar nivel'}
            icon="refresh-outline"
            run={() => configure()}
          />
        </View>
      ) : score ? (
        <Reveal reduced={reduced} style={{ gap: 14 }}>
          <Coach
            result={{
              label:
                (score.record ? 'Mejor marca sin fallos' : 'Ronda completa') +
                ' · ' +
                size +
                ' × ' +
                size,
              value: seconds(score.time),
              detail:
                (score.errors === 0
                  ? 'Sin fallos'
                  : score.errors === 1
                    ? 'Un fallo'
                    : score.errors + ' fallos') +
                ' · ' +
                directions[direction],
            }}
            name="focus"
            mood={score.errors ? 'retry' : 'success'}
            message={
              (score.comparison ? score.comparison + ' ' : '') +
              (returnToMap
                ? score.errors
                  ? 'Haz otra ronda sin fallos. Antes de tocar, comprueba el siguiente número.'
                  : direction === 1
                    ? 'Has seguido la cuenta atrás sin errores. Ya puedes volver al mapa.'
                    : 'Nueve números en orden y sin fallos. Ya puedes volver al mapa.'
                : score.advanced
                  ? stage === 14
                    ? 'Completaste los 15 retos. Tus marcas siguen disponibles en Libre.'
                    : 'Reto superado. Mantuviste la precisión dos veces seguidas.'
                  : score.errors
                    ? 'Vuelve a empezar sin prisa. Busca el siguiente número antes de tocarlo.'
                    : guided
                      ? 'Una ronda limpia. Para subir, repite sin fallos en ' +
                        seconds(path.goal) +
                        ' o menos.'
                      : 'Ronda limpia. Prueba un orden diferente o mejora tu marca.')
            }
          />
          {returnToMap && !score.errors ? (
            <Button label="Volver a la ruta" run={returnToMap} />
          ) : score.advanced ? (
            <Button
              label={stage === 14 ? 'Ir a práctica libre' : 'Ver siguiente reto'}
              run={() => {
                configure();
                if (stage === 14) guide(false);
              }}
            />
          ) : (
            <Button label="Repetir con otra tabla" icon="refresh" run={start} />
          )}
          {!returnToMap && (
            <Link
              label="Elegir nivel y orden"
              icon="options-outline"
              run={() => {
                configure();
                guide(false);
              }}
            />
          )}
        </Reveal>
      ) : (
        <>
          {!returnToMap && (
            <Segment
              values={['Ruta guiada', 'Libre']}
              selected={guided ? 0 : 1}
              onChange={(i) => guide(!i)}
            />
          )}
          {locked ? (
            <>
              <Coach
                name="focus"
                mood="success"
                message={
                  path.stage === 15
                    ? 'Has completado toda la ruta. Elige cualquier tablero para seguir practicando.'
                    : 'Para este tablero necesitas más espacio. Gira el móvil o usa una pantalla mayor.'
                }
              />
              <Button label="Practicar en libre" run={() => guide(false)} />
            </>
          ) : (
            <>
              {guided || returnToMap ? (
                <Text style={u.h2}>
                  {size} × {size} · {directions[direction]}
                </Text>
              ) : (
                <>
                  <Segment
                    values={sizes.map((n) => n + ' × ' + n)}
                    selected={size - 3}
                    onChange={(i) => configure(i + 3)}
                  />
                  <Segment
                    values={Array.from(directions)}
                    selected={direction}
                    onChange={(i) => configure(size, i as Direction)}
                  />
                </>
              )}
              <Coach
                name="focus"
                message={
                  hint +
                  (returnToMap
                    ? ' Para avanzar, completa la tabla sin fallos. El tiempo es solo una referencia.'
                    : ' El reloj empieza al pulsar Empezar.')
                }
                extra={
                  returnToMap
                    ? 'Aquí importa la precisión. Esta tabla se suma a tus marcas personales y conserva tu nivel de práctica guiada.'
                    : guided
                      ? 'Comparo solo tablas del mismo tamaño y orden. Tienes un margen del 10 % para repetir el tiempo sin fallos.'
                      : 'Elige un orden y un tamaño. En Libre puedes mejorar tu marca sin cambiar el reto de tu ruta.'
                }
              />
              {guided && (
                <Text style={u.body}>
                  {path.reference
                    ? '1 de 2 · Termina sin fallos en ' + seconds(path.goal) + ' o menos.'
                    : 'Completa dos rondas sin fallos. La primera fija tu tiempo de referencia.'}
                </Text>
              )}
              {best && <Text style={u.note}>Tu mejor tiempo sin fallos · {seconds(best)}</Text>}
              <Button label="Empezar" icon="play" run={start} />
              <VideoLesson lesson={exerciseFilms.schulte!} run={start} />
              <ExerciseDemo id="schulte" direction={direction} />
              {!returnToMap &&
                (comparison ? (
                  <View style={[u.card, { gap: 6 }]}>
                    <Text style={u.label}>
                      Tu comparación · {size} × {size}
                    </Text>
                    <Text style={u.body}>
                      Ascendente {seconds(comparison.ascending)} · Descendente{' '}
                      {seconds(comparison.descending)}
                    </Text>
                    <Text style={u.note}>
                      {comparison.delta === 0
                        ? 'Coinciden tus dos tiempos.'
                        : 'En descendente tardaste ' +
                          seconds(Math.abs(comparison.delta)) +
                          (comparison.delta > 0 ? ' más.' : ' menos.')}{' '}
                      Mediana de tus tres últimas rondas sin fallos en cada orden.
                    </Text>
                  </View>
                ) : (
                  <Text style={u.note}>
                    Completa tres tablas sin fallos en ascendente y tres en descendente de este
                    tamaño para comparar tus tiempos.
                  </Text>
                ))}
              <Text style={u.note}>
                Entrenas búsqueda visual. El tiempo de esta tabla se mide por separado del ritmo de
                lectura.
              </Text>
            </>
          )}
        </>
      )}
      {failed && (
        <Text accessibilityRole="alert" style={u.note}>
          No se pudo guardar tu marca en este dispositivo.
        </Text>
      )}
    </>
  );
}
