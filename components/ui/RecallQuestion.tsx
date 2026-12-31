import React, { useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { FONTS } from '../../constants/typography';
import { Dictation } from './Dictation';

type Props = {
  question: string;
  options: readonly string[];
  correct: number;
  last: boolean;
  // Daily practice uses free recall. Scored tests additionally require the correct choice.
  compareOnly?: boolean;
  deferFeedback?: boolean;
  onDone: (answer: number | null) => void;
};

function cue(question: string) {
  if (/por qué|causa|motivo|explica/i.test(question)) return 'Piensa en lo que ocurrió justo antes. ¿Cómo cambió lo que pasó después?';
  if (/dónde|quién|cuándo|objeto|lugar/i.test(question)) return 'Reconstruye la escena. ¿Dónde estaba cada persona y qué tenía cerca?';
  if (/idea|conclusión|resum|significa|sugiere/i.test(question)) return 'Imagina que cuentas el texto a un amigo. ¿Qué detalle usarías para defender tu idea?';
  return 'Recuerda el momento en que cambió algo. ¿Qué pasó antes y después?';
}

function Action({ label, press, primary = false }: { label: string; press: () => void; primary?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={press}
      style={({ pressed }) => [s.action, primary && s.primary, pressed && { opacity: 0.72 }]}>
      <Text style={[s.actionText, primary && { color: '#FFFFFF' }]}>{label}</Text>
    </Pressable>
  );
}

// Mount with a new key for every question. The draft stays in component state only.
// The score requires a committed answer and self-confirmation, never a text similarity guess.
export function RecallQuestion({ question, options, correct, onDone, compareOnly, deferFeedback, last }: Props) {
  const [draft, write] = useState('');
  const [stage, show] = useState<'recall' | 'match' | 'compare' | 'review'>('recall');
  const [help, hint] = useState(false);
  const [picked, pick] = useState<number | null>(null);
  const ended = useRef(false);
  const text = draft.trim();
  const reference = deferFeedback ? picked : correct;
  const next = last ? 'Ver resultado' : 'Siguiente pregunta';
  function end(answer: number | null) {
    if (ended.current) return;
    ended.current = true;
    onDone(answer);
  }
  function reveal(skip: boolean) {
    Keyboard.dismiss();
    if (skip && deferFeedback) return end(null);
    show(skip ? 'review' : compareOnly ? 'compare' : 'match');
  }
  return (
    <View style={s.wrap}>
      <Text accessibilityLiveRegion="polite" style={s.label}>
        {stage === 'recall' ? 'DE MEMORIA' : stage === 'match' ? 'COMPRUEBA TU IDEA' : 'CONTRASTA'}
      </Text>
      <Text accessibilityRole="header" style={s.title}>{question}</Text>
      {stage === 'recall' ? (
        <>
          <Text style={s.body}>Responde en una frase. ¿Qué detalle te hace pensar eso?</Text>
          <TextInput value={draft} onChangeText={write} maxLength={420}
            accessibilityLabel="Tu respuesta de memoria" multiline textAlignVertical="top"
            placeholder="Escribe o dicta tu idea…" placeholderTextColor="#5E726B"
            style={s.field} />
          <View style={s.row}>
            <Text style={[s.small, { flex: 1 }]}>LectorApp no guarda tu frase.</Text>
            <Dictation value={draft} onChangeText={write} maxLength={420} />
          </View>
          {help && <Text accessibilityLiveRegion="polite" style={s.hint}>{cue(question)}</Text>}
          <Action primary label={text ? 'Comparar mi respuesta' : 'Ya respondí en voz alta'} press={() => reveal(false)} />
          {!deferFeedback && !help && <Action label="¿Cómo empiezo?" press={() => hint(true)} />}
          {deferFeedback && <Text style={s.small}>Verás las soluciones al terminar.</Text>}
          <Action label="No lo recuerdo" press={() => reveal(true)} />
        </>
      ) : (
        <>
          {!!text && (
            <View style={s.panel}>
              <Text style={s.label}>TU RESPUESTA</Text>
              <Text style={s.body}>{text}</Text>
            </View>
          )}
          {stage === 'match' ? (
            <>
              <Text style={s.small}>¿Qué opción expresa lo que ya habías pensado?</Text>
              {options.map((option, i) => (
                <Action key={i} label={option} press={() => {
                  pick(i);
                  show(deferFeedback || i === correct ? 'compare' : 'review');
                }} />
              ))}
              <Action label="Ninguna coincide con mi idea" press={() => reveal(true)} />
            </>
          ) : (
            <>
              {!deferFeedback && picked !== null && picked !== correct && (
                <Text style={s.small}>Elegiste «{options[picked]}».</Text>
              )}
              <View accessibilityLiveRegion="polite" style={[s.panel, !deferFeedback && { backgroundColor: '#E4F0E7' }]}>
                <Text style={s.label}>{deferFeedback ? 'TU ELECCIÓN' : 'IDEA CLAVE'}</Text>
                <Text style={s.body}>{reference === null ? '' : options[reference]}</Text>
              </View>
              {stage === 'compare' ? (
                <>
                  <Text style={s.body}>¿Tu respuesta inicial ya incluía esta idea, aunque usaras otras palabras?</Text>
                  <Text style={s.small}>{deferFeedback ? 'Solo marca que sí si ya lo habías pensado. Verás el resultado al terminar.' : 'Solo cuenta si la recordaste antes de verla. Tú haces la comparación.'}</Text>
                  <Action primary label="Sí, ya la recordaba" press={() => end(deferFeedback ? picked : correct)} />
                  <Action label="La reconocí al verla" press={() => end(null)} />
                  <Action label="Me faltó una parte" press={() => end(null)} />
                </>
              ) : (
                <>
                  <Text style={s.body}>Aparta la vista e intenta explicar la idea una vez más.</Text>
                  <Text style={s.small}>Esta pregunta queda sin acierto.</Text>
                  <Action primary label={next} press={() => end(picked)} />
                </>
              )}
            </>
          )}
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { width: '100%', maxWidth: 600, alignSelf: 'center', gap: 12, paddingVertical: 6 },
  label: { color: '#376152', fontFamily: FONTS.bodyBold, fontSize: 12, letterSpacing: 1.1 },
  title: { color: '#122F29', fontFamily: FONTS.headingBold, fontSize: 23, lineHeight: 29 },
  body: { color: '#193B31', fontFamily: FONTS.body, fontSize: 16, lineHeight: 24 },
  small: { color: '#4C625B', fontFamily: FONTS.bodyLight, fontSize: 14, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  panel: { padding: 16, borderRadius: 16, backgroundColor: '#F1F1E9', gap: 6 },
  field: { minHeight: 104, maxHeight: 168, borderRadius: 16, borderWidth: 1, borderColor: '#839D92',
    backgroundColor: '#FFFFFF', color: '#122F29', padding: 14, fontFamily: FONTS.body, fontSize: 16, lineHeight: 24 },
  hint: { fontFamily: FONTS.body, fontSize: 15, lineHeight: 22, color: '#754319', backgroundColor: '#FFF0DE', padding: 14, borderRadius: 14 },
  action: { justifyContent: 'center', minHeight: 48, borderRadius: 16, paddingHorizontal: 15, paddingVertical: 12,
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C4D1CB' },
  primary: { backgroundColor: '#17493A', borderColor: '#17493A' },
  actionText: { textAlign: 'center', fontFamily: FONTS.body, fontSize: 15, lineHeight: 21, color: '#17493A' },
});
