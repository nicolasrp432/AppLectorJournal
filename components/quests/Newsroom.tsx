import { usePracticeLog } from '../../store/useReaderSettings';
import React, { useRef, useState, useEffect } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { editions } from '../../constants/editions';
import {
  correct,
  ready,
  recallOptions,
  type Archive,
  type Move,
  type Round,
} from '../../lib/edition';
import { choiceProps, Button, Link, Reveal, font, ink, serif, u, useReduced } from './ui';
import { Guide } from './Guide';
import { PressArt } from './PressArt';
import { useAppearance } from './useAppearance';
import { ExerciseDemo } from './ExerciseDemo';

const guides = ['focus', 'swift', 'memo', 'joy', 'calm', 'loci', 'boss'] as const;
const marker = '#FCE2A6';
const steps = ['Pruebas', 'Memoria', 'Titular'];
const results = {
  first: 'A la primera',
  help: 'Con ayuda',
  retry: 'Tras corregir',
  shown: 'Solución vista',
};
const prompts = ['Marcar pruebas', 'Recuperar datos', 'Revisar el titular'];

function Highlighter({ reduced }: { reduced: boolean }) {
  const progress = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) {
      progress.setValue(1);
      return;
    }
    const stroke = Animated.timing(progress, {
      toValue: 1,
      duration: 245,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    stroke.start();
    return () => stroke.stop();
  }, [progress, reduced]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        borderRadius: 10,
        backgroundColor: marker,
        width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
      }}
    />
  );
}

export function EditionCard({ archive, open }: { archive: Archive; open: () => void }) {
  const [history, show] = useState(false);
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const item = editions[archive.next];
  const action = archive.current
    ? 'Continuar caso'
    : archive.lap && !archive.next
      ? 'Volver a jugar'
      : archive.next
        ? 'Siguiente caso'
        : 'Abrir caso';
  return (
    <View style={{ gap: 3 }}>
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={action + ' · ' + item.title}
        style={({ pressed }) => [s.cover, { padding: wide ? 26 : 18, opacity: pressed ? 0.92 : 1 }]}
      >
        <View style={{ flex: 1, gap: 9 }}>
          <Text style={[u.label, { color: '#F4C496' }]}>La última edición</Text>
          <Text style={[u.h2, { color: 'white' }, wide && { fontSize: 36, lineHeight: 42 }]}>
            {item.title}
          </Text>
          <Text style={[u.note, { color: '#D6E4DC' }]}>
            {archive.current
              ? 'Continúa en ' + steps[archive.current.stage].toLowerCase() + '.'
              : 'Encuentra las pruebas y decide qué titular publicar.'}
          </Text>
          <View style={[u.row, { marginTop: 4 }]}>
            <Text style={[u.body, s.bold, { color: '#FFF6DF' }]}>{action}</Text>
            <Ionicons name="arrow-forward" size={19} color="#FFF6DF" />
          </View>
        </View>
        <PressArt index={archive.next} size={wide ? 194 : Math.min(135, width * 0.28)} />
      </Pressable>
      {!!archive.issues.length && (
        <>
          <Pressable
            accessibilityRole="button"
            aria-expanded={history}
            onPress={() => show(!history)}
            style={[u.between, { minHeight: 46, paddingHorizontal: 7 }]}
          >
            <Text style={[u.note, s.bold]}>Mis portadas · {archive.issues.length} de 7</Text>
            <Ionicons name={history ? 'chevron-up' : 'chevron-down'} size={18} color={ink} />
          </Pressable>
          {history && (
            <View style={u.card}>
              {archive.issues.map((row, i) => (
                <View key={i} style={u.row}>
                  <PressArt index={i} size={wide ? 94 : 68} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={u.label}>
                      {editions[i].section} · {row[2] === 'shown' ? 'Ejemplo' : 'Publicada'}
                    </Text>
                    <Text style={s.prose}>{editions[i].headlines[editions[i].publish][0]}</Text>
                    <Text style={u.note}>
                      {row.filter((v) => v === 'first').length} de 3 a la primera
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </>
      )}
    </View>
  );
}

type Props = {
  r: Round;
  send: (action: Move) => void;
  temporary: boolean;
  practice: (id: string) => void;
  close: () => void;
  another: () => void;
};
export function Newsroom({ r, send, temporary, practice, close, another }: Props) {
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const reduced = useReduced();
  const { accent, tint } = useAppearance();
  const scroll = useRef<ScrollView>(null);
  const item = editions[r.index];
  const last = r.stage === 2;
  const won = r.checked && correct(r);
  const published = won && last;
  const fail = r.checked && !won;
  const count = r.picks.filter((n) => n >= 0).length;
  const selected = r.stage === 0 ? item.evidence.length : r.stage === 1 ? item.memory.length : 1;
  const practiceId =
    r.results[1] !== 'first' ? 'wordspan' : r.results[0] !== 'first' ? 'comprehension' : item.id;
  const mistake = r.stage === 1 ? r.picks.findIndex((n) => n !== 0) : -1;
  const tip =
    r.stage === 0
      ? item.clue
      : r.stage === 1
        ? 'Vuelve a leer la nota y reconstruye los tres datos.'
        : item.tip;
  const feedback =
    r.stage === 0
      ? won
        ? item.reason
        : r.picks.filter((p) => item.evidence.includes(p)).length +
          ' de ' +
          selected +
          ' pruebas bien elegidas. ' +
          tip
      : r.stage === 1
        ? won
          ? item.memory.map((row) => row[1]).join('  ·  ')
          : 'Revisa «' +
            item.memory[mistake]?.[0].toLowerCase() +
            '». Puedes volver a consultar la nota.'
        : item.headlines[r.picks[0]]?.[1];
  function choose(value: number, pos = 0) {
    send({ type: 'pick', value, pos });
  }
  const log = usePracticeLog();
  function check(type: 'check' | 'show' | 'hint') {
    if (last && type === 'check' && correct(r)) log({kind:'practice',exercise:'news',level:r.index});
    send({ type });
    if (!(last && (type === 'show' || (type === 'check' && correct(r)))))
      requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: !reduced }));
  }
  const header = (
    <View style={u.between}>
      <View style={{ flex: 1, gap: 5 }}>
        <Text style={u.label}>
          {item.section} · Caso 0{r.index + 1} / 07
        </Text>
        <Text accessibilityRole="header" style={[u.h1, !wide && { fontSize: 29, lineHeight: 34 }]}>
          {item.title}
        </Text>
      </View>
      <Guide
        name={guides[r.index]}
        interactive
        size={wide ? 90 : 54}
        mood={won ? 'success' : fail ? 'retry' : count ? 'think' : 'read'}
      />
    </View>
  );
  return (
    <ScrollView
      ref={scroll}
      contentContainerStyle={{
        width: '100%',
        maxWidth: wide ? 1100 : 670,
        alignSelf: 'center',
        paddingHorizontal: wide ? 32 : 17,
        paddingTop: 6,
        paddingBottom: 40,
        gap: 18,
      }}
    >
      <View style={u.row}>
        {steps.map((text, i) => (
          <View key={text} style={{ flex: 1, gap: 6 }}>
            <View
              style={{
                height: 5,
                borderRadius: 4,
                backgroundColor:
                  i < r.results.length ? accent : i === r.stage ? '#D8783B' : '#DEDFD3',
              }}
            />
            <Text style={[u.note, i === r.stage && s.bold]}>
              {i < r.results.length ? '✓ ' : i + 1 + '. '}
              {text}
            </Text>
          </View>
        ))}
      </View>
      {temporary && (
        <Text accessibilityRole="alert" style={u.note}>
          No se pudo guardar. Esta edición es temporal.
        </Text>
      )}
      <Reveal
        key={r.index + '-' + r.stage + '-' + published}
        reduced={reduced}
        style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 46 : 14 }}
      >
        <View style={[wide && { flex: 1 }, { gap: 14 }]}>
          {published ? (
            <View
              style={[s.cover, { padding: 23, flexDirection: 'column', alignItems: 'flex-start' }]}
            >
              <Text style={[u.label, { color: '#FFD49F' }]}>
                {r.results[2] === 'shown' ? 'Portada de ejemplo' : 'Edición publicada'} · 0
                {r.index + 1} / 07
              </Text>
              <View style={{ alignSelf: 'center' }}>
                <PressArt index={r.index} size={wide ? 215 : 134} />
              </View>
              <Text
                accessibilityRole="header"
                style={[
                  u.h1,
                  { color: 'white', fontSize: wide ? 36 : 28, lineHeight: wide ? 41 : 33 },
                ]}
              >
                {item.headlines[item.publish][0]}
              </Text>
            </View>
          ) : (
            <>
              {header}
              {wide && (
                <View style={{ alignSelf: 'center' }}>
                  <PressArt index={r.index} size={184} />
                </View>
              )}
              <Text style={[u.body, s.bold]}>
                {r.stage === 0
                  ? item.question
                  : r.stage === 1
                    ? 'Sin mirar la nota, reconstruye los tres datos.'
                    : 'Llega información nueva. ¿Qué titular sigue en pie?'}
              </Text>
              {last && (
                <View style={[u.card, { backgroundColor: '#F7EAD5', borderWidth: 0, gap: 7 }]}>
                  <Text style={u.label}>Última hora</Text>
                  <Text style={s.prose}>{item.update}</Text>
                </View>
              )}
              {wide && !won && (
                <ExerciseDemo id={item.id} onOpen={() => send({ type: 'assist' })} />
              )}
            </>
          )}
        </View>
        <View style={[wide && { flex: 1.28 }, { gap: 12 }]}>
          {published ? (
            <>
              <Text style={u.label}>Cierre de edición</Text>
              <Text style={u.h2}>
                {r.results.every((v) => v === 'first')
                  ? 'Tres decisiones a la primera'
                  : 'Así resolviste el caso'}
              </Text>
              <Text style={u.body}>{feedback}</Text>
              <View style={u.card}>
                {r.results.map((result, i) => (
                  <View key={i} style={[u.between, { flexWrap: 'wrap' }]}>
                    <Text style={[u.note, s.bold]}>{prompts[i]}</Text>
                    <Text style={u.note}>{results[result]}</Text>
                  </View>
                ))}
              </View>
              <Text style={u.note}>
                {r.results[1] !== 'first'
                  ? 'En el próximo caso, enlaza cada dato con una imagen antes de ocultar la nota.'
                  : r.results[0] !== 'first'
                    ? item.clue
                    : r.results[2] !== 'first'
                      ? item.tip
                      : 'Prueba a contar la noticia con tus palabras antes de continuar.'}
              </Text>
              {r.index < editions.length - 1 ? (
                <Button label={'Siguiente · ' + editions[r.index + 1].title} run={another} />
              ) : (
                <Text style={[u.body, s.bold]}>Has cerrado las siete ediciones.</Text>
              )}
              <Link
                icon="fitness-outline"
                label={
                  practiceId === 'wordspan'
                    ? 'Entrenar memoria'
                    : practiceId === 'comprehension'
                      ? 'Entrenar búsqueda de pistas'
                      : 'Probar otro contexto'
                }
                run={() => practice(practiceId)}
              />
              <Button
                label="Volver a ejercicios"
                secondary={r.index < editions.length - 1}
                run={close}
              />
            </>
          ) : (
            <>
              {r.stage === 0 ? (
                <View style={[u.card, { padding: 9, gap: 2 }]}>
                  <Text style={[u.note, { padding: 7 }]}>
                    {count === selected && !won
                      ? 'Toca de nuevo para quitar'
                      : 'Toca para subrayar'}{' '}
                    · {count} de {selected}
                  </Text>
                  {item.lines.map((line, i) => {
                    const active = r.picks.includes(i);
                    const locked = won || (!active && count === selected);
                    return (
                      <Pressable
                        key={line}
                        accessibilityLabel={line}
                        {...choiceProps(active, true)}
                        disabled={locked}
                        onPress={() => choose(i)}
                        style={({ pressed }) => [
                          u.row,
                          {
                            padding: 9,
                            minHeight: 48,
                            borderRadius: 10,
                            backgroundColor: pressed ? tint : 'transparent',
                          },
                        ]}
                      >
                        {active && <Highlighter reduced={reduced} />}
                        <Text
                          style={[
                            s.prose,
                            { flex: 1 },
                            active && { textDecorationLine: 'underline' },
                          ]}
                        >
                          {line}
                        </Text>
                        <Ionicons
                          name={active ? 'checkmark-circle' : 'ellipse-outline'}
                          size={19}
                          color={active ? ink : '#899890'}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              ) : r.stage === 1 ? (
                item.memory.map((row, pos) => (
                  <View key={row[0]} style={{ gap: 7 }}>
                    <Text style={[u.body, s.bold]}>{row[0]}</Text>
                    <View
                      role="group"
                      accessibilityLabel={row[0]}
                      style={[u.row, { flexWrap: 'wrap' }]}
                    >
                      {recallOptions(r, pos).map((i) => (
                        <Pressable
                          key={i}
                          disabled={won}
                          accessibilityLabel={row[0] + ', ' + row[i + 1]}
                          {...choiceProps(r.picks[pos] === i)}
                          onPress={() => choose(i, pos)}
                          style={({ pressed }) => [
                            s.option,
                            {
                              flex: 1,
                              minWidth: 82,
                              backgroundColor:
                                r.picks[pos] === i ? accent : pressed ? tint : 'white',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              u.note,
                              s.bold,
                              { textAlign: 'center', color: r.picks[pos] === i ? 'white' : ink },
                            ]}
                          >
                            {row[i + 1]}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ))
              ) : (
                <View role="group" accessibilityLabel="Titular" style={{ gap: 10 }}>
                  {item.headlines.map(([title], i) => (
                    <Pressable
                      key={i}
                      {...choiceProps(r.picks[0] === i)}
                      onPress={() => choose(i)}
                      style={({ pressed }) => [
                        s.option,
                        u.row,
                        {
                          padding: 15,
                          backgroundColor: r.picks[0] === i ? accent : pressed ? tint : 'white',
                        },
                      ]}
                    >
                      <Text style={[s.prose, { flex: 1, color: r.picks[0] === i ? 'white' : ink }]}>
                        {title}
                      </Text>
                      <Ionicons
                        name={r.picks[0] === i ? 'radio-button-on' : 'radio-button-off'}
                        size={20}
                        color={r.picks[0] === i ? 'white' : ink}
                      />
                    </Pressable>
                  ))}
                </View>
              )}
              {r.hint && !won && (
                <View
                  style={[u.card, { backgroundColor: tint, gap: 8 }]}
                  accessibilityLiveRegion="polite"
                >
                  <Text style={u.label}>Pista</Text>
                  <Text style={u.body}>{tip}</Text>
                  {r.stage !== 0 && <Text style={s.prose}>{item.lines.join(' ')}</Text>}
                </View>
              )}
              {r.checked && (
                <Reveal reduced={reduced}>
                  <View
                    accessibilityLiveRegion="polite"
                    style={[u.card, { backgroundColor: won ? '#E4EED9' : '#F9E7CF', gap: 6 }]}
                  >
                    <Text style={[u.body, s.bold]}>
                      {!won
                        ? 'Revisa tu elección'
                        : r.results[r.stage] === 'shown'
                          ? 'Solución'
                          : r.stage === 0
                            ? 'Pruebas localizadas'
                            : 'Datos identificados'}
                    </Text>
                    <Text style={u.body}>{feedback}</Text>
                  </View>
                </Reveal>
              )}
              {won ? (
                <Button
                  label={r.stage === 0 ? 'Ocultar y recordar' : 'Leer la última hora'}
                  run={() => send({ type: 'next' })}
                />
              ) : (
                <>
                  <Button
                    label={fail ? 'Cambia tu selección' : last ? 'Publicar titular' : 'Comprobar'}
                    disabled={!ready(r) || fail}
                    run={() => check('check')}
                  />
                  <View style={[u.between, { flexWrap: 'wrap' }]}>
                    {!r.hint && (
                      <Link
                        label={r.stage === 1 ? 'Consultar nota' : 'Dame una pista'}
                        icon="bulb-outline"
                        run={() => check('hint')}
                      />
                    )}
                    {fail && (
                      <Link label="Ver solución" icon="eye-outline" run={() => check('show')} />
                    )}
                  </View>
                </>
              )}
              {!wide && !won && (
                <ExerciseDemo id={item.id} onOpen={() => send({ type: 'assist' })} />
              )}
            </>
          )}
        </View>
      </Reveal>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  cover: {
    backgroundColor: '#123E34',
    borderRadius: 21,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  prose: { fontFamily: serif, fontSize: 18, lineHeight: 25, color: ink },
  bold: { fontFamily: font.bodyBold, color: ink },
  option: {
    paddingHorizontal: 9,
    paddingVertical: 11,
    borderRadius: 14,
    minHeight: 50,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CCD3C9',
  },
});
