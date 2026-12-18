import { usePracticeLog } from '../../store/useReaderSettings';
import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { QUESTS } from '../../constants/quests';
import { labs, capacities, checkLab } from '../../lib/labs';
import { ExerciseDemo } from './ExerciseDemo';
import { Coach, Segment, useLevel } from './Coach';
import { useAppearance } from './useAppearance';
import { choiceProps, Button, Link, Meter, Reveal, font, ink, u, useReduced } from './ui';

const cast = {
  panaderia: 'focus',
  audio: 'swift',
  butacas: 'memo',
  tazas: 'joy',
  terraza: 'calm',
  zumbido: 'loci',
  maleta: 'boss',
} as const;

export function Lab({ id, done, doneLabel }: { id: string; done: () => void; doneLabel: string }) {
  const data = labs[id];
  const [level, setLevel] = useLevel(id);
  const [values, set] = useState(data.initial);
  const [attempts, change] = useState(0);
  const [checked, show] = useState(false);
  const [tip, hint] = useState(0);
  const [solution, reveal] = useState(false);
  const { accent, tint } = useAppearance();
  const wide = useWindowDimensions().width >= 980;
  const reduced = useReduced();
  const scroll = useRef<ScrollView>(null);
  const { correct, matches, ready } = checkLab(id, values);
  const finished = (checked && correct) || solution;
  const select = (index: number, v: number) => {
    if (finished) return;
    set(values.map((old, i) => (i === index ? v : old)));
    show(false);
  };
  const log = usePracticeLog();
  const submit = () => {
    if (correct) log({kind:'practice',exercise:id,level});
    show(true);
    change(attempts + 1);
    requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: !reduced }));
  };
  const checklist = id === 'maleta' || id === 'butacas';
  const mascot = cast[id as keyof typeof cast];
  const caps = capacities(values);
  const diff = values.filter((v, i) => v !== data.initial[i]).length;
  return (
    <ScrollView
      ref={scroll}
      contentContainerStyle={{
        width: '100%',
        alignSelf: 'center',
        maxWidth: wide ? 1140 : 660,
        paddingHorizontal: wide ? 36 : 18,
        paddingTop: wide ? 36 : 10,
        paddingBottom: 48,
      }}
    >
      <Reveal
        reduced={reduced}
        style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 44 : 16 }}
      >
        <View style={[wide && { flex: 1 }, { gap: 14 }]}>
          <View style={u.between}>
            <View style={{ flex: 1, gap: 5 }}>
              <Text style={u.label}>{QUESTS.find((q) => q.id === id)?.skill}</Text>
              <Text style={u.h1} accessibilityRole="header">
                {data.title}
              </Text>
            </View>
          </View>
          {!finished && (
            <Segment
              values={['Con ayuda', 'Normal', 'Desafío']}
              selected={level}
              onChange={(n) => {
                setLevel(n);
                hint(0);
                show(false);
              }}
            />
          )}
          <Coach
            name={mascot}
            mood={finished && !solution ? 'success' : checked ? 'retry' : diff ? 'think' : 'idle'}
            message={
              finished
                ? data.explanation
                : level === 0
                  ? data.hints[0]
                  : level === 1
                    ? 'Inténtalo. Si te atascas, pídeme una pista.'
                    : 'Comprueba el conjunto sin pistas. Puedes volver a Normal en cualquier momento.'
            }
            extra={
              level === 2
                ? 'En este modo te diré si el conjunto es correcto, sin señalar cada error.'
                : data.hints[1]
            }
          />
          <Text style={u.body}>{data.context}</Text>
          <ExerciseDemo id={id} />
          <View style={[u.card, { backgroundColor: tint, borderWidth: 0, gap: 10 }]}>
            <Text style={[u.body, { fontFamily: font.bodyBold }]}>{data.task}</Text>
            {id === 'panaderia' && (
              <>
                {caps.map((n, i) => (
                  <View key={i} style={u.row}>
                    <Text style={[u.note, { width: 74 }]}>{data.choices[0][i]}</Text>
                    <Meter value={n / 21} />
                    <Text style={u.note}>{n}/min</Text>
                  </View>
                ))}
                <Text style={u.body} accessibilityLiveRegion="polite">
                  La cola crece en {Math.max(0, 12 - Math.min(...caps))} personas por minuto.
                </Text>
              </>
            )}
            {id === 'zumbido' && (
              <Text style={u.note} accessibilityLiveRegion="polite">
                {diff === 1
                  ? 'Una diferencia entre las macetas'
                  : diff + ' diferencias entre las macetas'}
              </Text>
            )}
            {checklist && (
              <Text style={u.note} accessibilityLiveRegion="polite">
                {values.filter(Boolean).length} de {values.length} en tu selección
              </Text>
            )}
            {tip > 0 && (
              <Text style={u.body} accessibilityLiveRegion="polite">
                {data.hints[tip - 1 + Number(level === 0)]}
              </Text>
            )}
            {!finished && level !== 2 && tip + Number(level === 0) < data.hints.length && (
              <Link
                label={tip ? 'Otra pista' : 'Dame una pista'}
                icon="bulb-outline"
                run={() => hint(tip + 1)}
              />
            )}
          </View>
        </View>
        <View style={[wide && { flex: 1.26 }, { gap: 12 }]}>
          {data.rows.map((row, i) => {
            const current = values[i];
            const options = data.choices[i];
            const selected = current === 1;
            const note = solution
              ? 'Solución · ' + options[data.solution[i]]
              : !checked || (level === 2 && !finished)
                ? ''
                : matches[i]
                  ? 'Correcto'
                  : 'Revisa esta pista';
            return (
              <View
                style={[
                  u.card,
                  { padding: checklist ? 0 : 14, gap: 8 },
                  checked &&
                    (finished || level !== 2) && {
                      borderColor: matches[i] ? '#478861' : '#C25C29',
                    },
                ]}
                key={row}
              >
                {checklist ? (
                  <Pressable
                    accessibilityLabel={row}
                    {...choiceProps(selected, true)}
                    disabled={finished}
                    onPress={() => select(i, selected ? 0 : 1)}
                    style={[
                      u.row,
                      { padding: 15, minHeight: 54, borderRadius: 18 },
                      selected && { backgroundColor: tint },
                    ]}
                  >
                    <Ionicons
                      name={selected ? 'checkbox' : 'square-outline'}
                      size={23}
                      color={accent}
                    />
                    <Text style={[u.body, { flex: 1 }]}>{row}</Text>
                  </Pressable>
                ) : (
                  <>
                    <Text style={[u.body, { fontFamily: font.bodyBold }]}>{row}</Text>
                    {id === 'tazas' && (
                      <View style={[u.row, { gap: 5 }]}>
                        {Array.from({ length: 6 }, (_, n) => (
                          <View
                            key={n}
                            style={{
                              height: 10,
                              borderRadius: 5,
                              flex: 1,
                              backgroundColor: n < Number(options[current]) ? accent : '#E6EAE2',
                            }}
                          />
                        ))}
                      </View>
                    )}
                    <View style={[u.row, { flexWrap: 'wrap', gap: 6 }]}>
                      {options.map((label, j) => (
                        <Pressable
                          key={j}
                          disabled={finished}
                          accessibilityLabel={row + ', ' + label}
                          {...choiceProps(current === j)}
                          onPress={() => select(i, j)}
                          style={({ pressed }) => ({
                            flex: 1,
                            minWidth: options.length > 3 ? 38 : 75,
                            minHeight: 46,
                            justifyContent: 'center',
                            alignItems: 'center',
                            paddingHorizontal: 5,
                            paddingVertical: 6,
                            borderRadius: 12,
                            backgroundColor: current === j ? accent : pressed ? tint : '#EFF0E8',
                          })}
                        >
                          <Text
                            style={{
                              textAlign: 'center',
                              fontFamily: font.bodyBold,
                              fontSize: 15,
                              color: current === j ? 'white' : ink,
                            }}
                          >
                            {label}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </>
                )}
                {!!note && (
                  <Text
                    style={[
                      u.note,
                      {
                        paddingHorizontal: checklist ? 14 : 0,
                        paddingBottom: checklist ? 10 : 0,
                        color: matches[i] ? '#20533A' : '#913D19',
                      },
                    ]}
                  >
                    {note}
                  </Text>
                )}
              </View>
            );
          })}
          {checked && (
            <Reveal key={attempts} reduced={reduced}>
              <View
                style={[u.card, { backgroundColor: finished ? '#E7F1DE' : '#FBEDD9' }]}
                accessibilityLiveRegion="polite"
              >
                <Text style={u.h2}>
                  {solution
                    ? 'Así se resuelve'
                    : correct
                      ? '¡Lo tienes!'
                      : 'Casi. Revisa las pistas.'}
                </Text>
                <Text style={u.body}>
                  {finished
                    ? data.explanation
                    : level === 2
                      ? 'Revisa el conjunto o cambia a Normal para ver las pistas.'
                      : data.hints[Math.min(attempts - 1, 1)]}
                </Text>
              </View>
            </Reveal>
          )}
          {finished && level < 2 && !solution && (
            <Button
              secondary
              label={level === 0 ? 'Repetir en Normal' : 'Repetir en Desafío'}
              run={() => {
                setLevel(level + 1);
                set(data.initial);
                show(false);
                hint(0);
                change(0);
                reveal(false);
                scroll.current?.scrollTo({ y: 0, animated: !reduced });
              }}
            />
          )}
          {finished ? (
            <Button label={doneLabel} run={done} />
          ) : (
            <>
              <Button label="Comprobar reto" disabled={!ready || checked} run={submit} />
              {checked && (
                <Link label="Ver solución explicada" icon="eye-outline" run={() => reveal(true)} />
              )}
            </>
          )}
          {(diff > 0 || checked) && (
            <Link
              label="Reiniciar reto"
              icon="refresh-outline"
              run={() => {
                set(data.initial);
                show(false);
                hint(0);
                change(0);
                reveal(false);
                scroll.current?.scrollTo({ y: 0, animated: !reduced });
              }}
            />
          )}
        </View>
      </Reveal>
    </ScrollView>
  );
}
