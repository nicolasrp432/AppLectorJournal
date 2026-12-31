import React, { useRef, useState } from 'react';
import {
  Image,
  Keyboard,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { type Answer, type Episode, type Reading, skillLabels } from '../../lib/serials';
import { questionNote, storyLead, strategies } from '../../lib/guidance';
import { shuffled } from '../../lib/warmups';
import { useReader } from '../../store/useReaderSettings';
import { Dictation } from '../ui/Dictation';
import { Coach } from './Coach';
import { Button, font, ink, Meter, Reveal, serif, u, useReduced } from './ui';
import { useAppearance } from './useAppearance';
import { worldThemes } from './worldKit';

type Props = Reading & {
  episode: Episode;
  onClose: () => void;
  onFinish: (answers: Answer[]) => void;
};

const guides = { 1: 'focus', 2: 'swift', 3: 'calm', 4: 'memo', 5: 'joy', 6: 'boss' } as const;
const modeNames = { story: 'Historia', review: 'Repaso', mastery: 'Práctica libre' };
const valley = {
  color: '#8D4715',
  art: require('../../assets/quests/bakery.jpg'),
  title: 'El valle de las pistas',
};
const tips = {
  detail: 'Fíjate en un dato que cambie el sentido de la historia.',
  sequence: 'Reconstruye el orden de los hechos antes de responder.',
  inference: 'Busca dos pistas que te permitan deducir algo.',
  main: 'Al terminar, intenta resumir la historia en una frase.',
};

// Keep the same option positions when reopening the story or rotating the phone.
function optionOrder(seed: number, index: number) {
  let state = (seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0;
  return shuffled(3, () => {
    // Mulberry32 disperses successive seeds so short retries also change the order.
    state = (state + 0x6d2b79f5) >>> 0;
    let x = Math.imul(state ^ (state >>> 15), state | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  });
}

export function SerialSession(props: Props) {
  const { world, number, indices, mode, seed } = props;
  return <Run key={[world, number, mode, seed, ...indices].join('/')} {...props} />;
}

function Run({ episode, world, number, indices, mode, onClose, onFinish, seed }: Props) {
  const [reading, showStory] = useState(mode !== 'review');
  const [optionsShown, revealOptions] = useState(false);
  const [draft, write] = useState('');
  const skip = () => { Keyboard.dismiss(); choose(first => first ?? -1); };
  const [assisted, assist] = useState(false);
  const [answers, advance] = useState<Answer[]>([]);
  const [choice, choose] = useState<number>();
  const finished = useRef(false);
  const { width, height } = useWindowDimensions();
  const wide = width >= 980 && height > 540;
  const reduced = useReduced();
  const { paper, tint } = useAppearance();
  const { size, journal, coachHints } = useReader();
  const personal = coachHints !== false;
  const lead =
    personal && reading && !assisted && mode === 'story'
      ? storyLead(
          journal,
          world,
          episode.tasks.slice(0, 3).map((t) => t.skill),
          seed,
        )
      : undefined;
  const theme = world === 5 ? valley : worldThemes[world];
  const index = indices[answers.length];
  const task = episode.tasks[index];
  const transfer = index === 3;
  const prior =
    personal && mode === 'review' && !transfer
      ? journal?.[world]?.stories[number]?.answers[index]?.last
      : undefined;
  const contextual =
    prior === 'miss'
      ? 'La otra vez esta pista se te escapó. Intenta responder antes de mirar las opciones.'
      : prior === 'hint'
        ? 'La última vez volviste al texto. Prueba a recordar la escena sin mirar.'
        : undefined;
  const answered = choice !== undefined;
  const right = choice === 0;
  const last = answers.length + 1 === indices.length;
  const page = reading ? 'read' : answered ? 'feedback' : 'question';
  const next = () => {
    if (!answered || finished.current) return;
    const batch = [...answers, { index, right, assisted }];
    if (last) {
      finished.current = true;
      onFinish(batch);
    } else {
      advance(batch);
      choose(undefined);
      assist(false);
      revealOptions(false);
      write('');
    }
  };

  const passage = {
    fontFamily: serif,
    fontSize: size,
    lineHeight: Math.round(size * 1.55),
    color: ink,
  };
  const label = { color: theme.color };
  const title = (
    <Text accessibilityRole="header" style={[u.h1, !wide && s.mobileTitle]}>
      {episode.title}
    </Text>
  );
  return (
    <View style={{ flex: 1, backgroundColor: paper }}>
      <View style={[u.row, s.bar]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Salir del episodio"
          onPress={onClose}
          style={({ pressed }) => [s.close, { opacity: pressed ? 0.5 : 1 }]}
        >
          <Ionicons name="close" size={25} color={ink} />
        </Pressable>
        <Text style={s.status}>{modeNames[mode]}</Text>
        <Meter value={(answers.length + Number(answered)) / indices.length} />
        <Text
          style={s.status}
          accessibilityLabel={'Pregunta ' + (answers.length + 1) + ' de ' + indices.length}
        >
          {answers.length + 1} / {indices.length}
        </Text>
      </View>
      <ScrollView
        key={page + index}
        keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
        style={{ flex: 1 }}
        contentContainerStyle={[s.content, wide && reading && !assisted && { maxWidth: 1040 }]}
      >
        <Reveal reduced={reduced} style={{ gap: 16 }}>
          {reading ? (
            <View
              style={{ flexDirection: wide && !assisted ? 'row' : 'column', gap: wide ? 34 : 14 }}
            >
              {!assisted && (
                <Image
                  accessible={false}
                  source={theme.art}
                  resizeMode="cover"
                  style={[
                    s.art,
                    wide
                      ? { width: '34%', alignSelf: 'stretch', minHeight: 352 }
                      : { width: '100%', height: height < 650 ? 74 : 112 },
                  ]}
                />
              )}
              <View style={[s.copy, wide && !assisted && { flex: 1 }]}>
                <Text style={[u.label, label]}>
                  {theme.title} · Episodio {number}
                </Text>
                {title}
                {assisted ? (
                  <Text style={u.body}>{task.ask}</Text>
                ) : lead ? (
                  <Coach name={lead.guide} message={lead.message} extra={lead.extra} mood="read" />
                ) : (
                  <Text style={[u.body, label]}>{tips[task.skill]}</Text>
                )}
                <Text selectable style={passage}>
                  {episode.story}
                </Text>
                <Text style={u.note}>
                  {assisted
                    ? 'Esta respuesta contará como práctica con ayuda.'
                    : 'El texto se ocultará al continuar. Podrás volver a leerlo.'}
                </Text>
                <Button
                  label={assisted ? 'Volver a la pregunta' : 'Ya lo leí'}
                  icon="eye-off-outline"
                  run={() => showStory(false)}
                />
              </View>
            </View>
          ) : answered ? (
            <>
              <View style={u.row}>
                <Ionicons
                  name={right ? 'checkmark-circle' : 'search-circle'}
                  color={right ? '#146344' : '#92400E'}
                  size={26}
                />
                <Text
                  accessibilityLiveRegion="polite"
                  accessibilityRole="header"
                  style={[u.h2, { flex: 1 }]}
                >
                  {right ? (assisted ? 'Acierto con ayuda' : '¡Acertaste!') : 'Revisemos la pista'}
                </Text>
              </View>
              <Text style={u.body}>{task.ask}</Text>
              {!!draft.trim() && <View style={s.line}><Text style={u.note}>Tu primera idea</Text><Text style={u.body}>{draft.trim()}</Text></View>}
              {!right && choice !== -1 && (
                <View style={s.line}>
                  <Text style={u.note}>Tu respuesta</Text>
                  <Text style={u.body}>{task.options[choice]}</Text>
                </View>
              )}
              <View style={[s.line, s.solution]}>
                <Text style={[u.label, { color: '#146344' }]}>Respuesta correcta</Text>
                <Text style={s.answer}>{task.options[0]}</Text>
              </View>
              <Coach
                name={guides[world]}
                mood={right ? 'success' : 'retry'}
                message={questionNote(prior, right, assisted) + task.why}
                extra={strategies[task.skill].tip}
              />
              <Button label={last ? 'Ver resultado' : 'Siguiente pregunta'} run={next} />
            </>
          ) : (
            <>
              <View style={s.line}>
                <Text style={[u.label, label]}>
                  {transfer ? 'Caso práctico' : skillLabels[task.skill]}
                </Text>
                <Text style={u.note}>
                  {episode.title} · Episodio {number}
                </Text>
              </View>
              {transfer && (
                <View style={[s.case, { borderLeftColor: theme.color }]}>
                  <Text selectable style={passage}>
                    {episode.transfer}
                  </Text>
                </View>
              )}
              <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={u.h2}>
                {task.ask}
              </Text>
              {!optionsShown ? (
                <>
                  <Text style={u.body}>
                    {contextual ?? (transfer ? '¿Qué harías aquí y por qué?' : 'Responde de memoria. ¿Qué detalle de la historia te lo indica?')}
                  </Text>
                  <TextInput value={draft} onChangeText={write} maxLength={420} multiline
                    textAlignVertical="top" accessibilityLabel="Tu primera idea" placeholder="Escribe o dicta una frase…"
                    placeholderTextColor="#596F65" style={{minHeight:96,maxHeight:154,borderRadius:16,borderWidth:1,
                      borderColor:'#8CA198',backgroundColor:'#fff',padding:14,fontSize:16,lineHeight:24,color:ink}}/>
                  <View style={u.row}>
                    <Text style={[u.note,{flex:1}]}>Tu frase no se guarda.</Text>
                    <Dictation value={draft} onChangeText={write} maxLength={420}/>
                  </View>
                  <Button label={draft.trim() ? 'Comparar mi idea' : 'Ya respondí en voz alta'}
                    run={() => { Keyboard.dismiss(); revealOptions(true); }} />
                  <Pressable accessibilityRole="button" accessibilityLabel="No lo recuerdo" style={{minHeight:44,justifyContent:'center',alignItems:'center'}} onPress={skip}>
                    <Text style={u.body}>No lo recuerdo</Text>
                  </Pressable>
                </>
              ) : (
                <Reveal reduced={reduced} style={{ gap: 10 }}>
                  {!!draft.trim() && <Text style={u.body}>«{draft.trim()}»</Text>}
                  <Text style={u.note}>Elige la opción que coincide con tu primera idea.</Text>
                  {optionOrder(seed, index).map((value, position) => (
                    <Pressable
                      key={value}
                      accessibilityRole="button"
                      accessibilityLabel={task.options[value]}
                      onPress={() => choose((first) => first ?? value)}
                      style={({ pressed }) => [
                        u.row,
                        s.option,
                        pressed && { backgroundColor: tint, borderColor: theme.color },
                      ]}
                    >
                      <Text style={[s.letter, label]}>{'ABC'[position]}</Text>
                      <Text style={[u.body, { flex: 1 }]}>{task.options[value]}</Text>
                    </Pressable>
                  ))}
                  <Pressable accessibilityRole="button" accessibilityLabel="Mi idea era distinta" onPress={skip} style={{minHeight:44,alignItems:'center',justifyContent:'center'}}>
                    <Text style={u.body}>Mi idea era distinta</Text>
                  </Pressable>
                </Reveal>
              )}
              {!transfer && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Releer historia"
                  accessibilityHint="Esta respuesta contará como práctica con ayuda"
                  style={({ pressed }) => [u.row, s.reread, { opacity: pressed ? 0.6 : 1 }]}
                  onPress={() => {
                    assist(true);
                    showStory(true);
                  }}
                >
                  <Ionicons name="book-outline" size={20} color={theme.color} />
                  <View style={{ flex: 1 }}>
                    <Text style={[s.status, label]}>Releer historia</Text>
                    <Text style={u.note}>
                      {assisted
                        ? 'Has consultado el texto.'
                        : 'Esta pregunta contará como asistida.'}
                    </Text>
                  </View>
                </Pressable>
              )}
            </>
          )}
        </Reveal>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    width: '100%',
    alignSelf: 'center',
    maxWidth: 1040,
    minHeight: 56,
    paddingLeft: 6,
    paddingRight: 20,
  },
  status: { fontFamily: font.bodyBold, color: ink, fontSize: 14, flexShrink: 1 },
  close: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  content: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 32,
    maxWidth: 688,
    width: '100%',
    alignSelf: 'center',
  },
  art: { borderRadius: 18 },
  mobileTitle: { fontSize: 29, lineHeight: 34, letterSpacing: -0.8 },
  copy: { gap: 14 },
  option: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    minHeight: 58,
    borderWidth: 1,
    borderColor: '#D6DAD0',
    borderRadius: 16,
    backgroundColor: '#FFFEFA',
  },
  letter: { fontSize: 15, fontFamily: font.bodyBold, width: 20 },
  reread: { minHeight: 48, paddingHorizontal: 6 },
  line: { gap: 5 },
  case: { borderLeftWidth: 3, paddingHorizontal: 15, paddingVertical: 4 },
  solution: { borderRadius: 16, padding: 16, backgroundColor: '#E5F0E5' },
  answer: { fontFamily: font.bodyBold, color: ink, fontSize: 17, lineHeight: 25 },
});
