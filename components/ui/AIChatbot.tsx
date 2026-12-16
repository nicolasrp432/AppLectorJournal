import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EXERCISES } from '../../constants/exercises';
import { invokeEdgeFunction } from '../../lib/supabase';
import { useTrail } from '../../store/useTrail';
import { Dictation } from './Dictation';
import { u, ink, paper, teal } from '../quests/ui';

interface Props {
  mode?: 'embedded' | 'modal';
  exerciseId?: string;
  onClose?: () => void;
  guest?: boolean;
  mission?: { skill: string; stage: string; hint: string; example?: string };
}

interface Turn {
  question: string;
  reply: string;
}

const examples: Record<string, string> = {
  reading_test: 'Al terminar un párrafo, piensa cómo lo explicarías a alguien. Si falta una idea esencial, baja el ritmo.',
  focus_circle: 'Prueba a mirar el centro durante dos ciclos y observa si te resulta cómodo. Puedes parar cuando quieras.',
  schulte: 'Si buscas el siguiente número y no lo ves, recorre la tabla por filas. Prueba después con otra estrategia y compara tus errores.',
  reading: 'Prueba una frase a dos ritmos. Elige aquel con el que puedas volver a contar el significado.',
  wordspan: 'Para recordar nube, carta y bici, imagina una nube que deja caer una carta en la cesta de una bici.',
  loci: 'Imagina una sandía en la puerta de casa y un violín en el perchero. Recorre mentalmente esos lugares en orden.',
  comprehension: 'Si una frase dice que alguien abrió un paraguas, ¿qué sabes con certeza y qué estás suponiendo acerca del tiempo?',
  freereading: 'Al acabar una página anota una pregunta sobre la idea que te gustaría recordar al día siguiente.',
  boss: 'Antes de cada ronda, identifica si se trata de ordenar, recordar o entender una idea. Cambia de estrategia según la tarea.',
};

export function AIChatbot(props: Props) {
  const owner = useTrail(s => s.owner);
  // Descartar la conversación al cambiar de cuenta o de ejercicio.
  return <TutorPanel key={(owner ?? '') + ':' + (props.exerciseId ?? '')} {...props}
    guest={props.guest || !owner || owner === 'guest'} />;
}

function TutorPanel({ exerciseId, mission, onClose, guest }: Props) {
  const exercise = exerciseId ? EXERCISES[exerciseId] : undefined;
  const skill = mission?.skill ?? exercise?.title ?? 'Lectura y memoria';
  const stage = mission?.stage ?? exercise?.category ?? 'Práctica';
  const hint = mission?.hint ?? exercise?.whyEffective ?? 'Antes de releer una página, cierra el libro y cuenta lo que recuerdas. Después vuelve al texto y comprueba qué te faltó.';
  const example = mission?.example ?? examples[exerciseId ?? ''] ?? 'Imagina que preparas una charla sobre el tema. ¿Qué idea quieres que recuerden al salir y qué ejemplo podrías usar?';
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const scroll = useRef<ScrollView>(null);
  const busy = useRef(false);
  const live = useRef(true);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      if (timeout.current) clearTimeout(timeout.current);
    };
  }, []);

  const send = async () => {
    const question = input.trim();
    if (busy.current || guest || !question) return;
    busy.current = true;
    setError('');
    setPending(question);
    setInput('');
    // Solo los mensajes redactados dentro del tutor y el contexto didáctico.
    // La función autenticada controla el cupo. Sin claves ni reintentos directos.
    const messages = turns.slice(-3).flatMap(turn => [
      { role: 'user', text: turn.question },
      { role: 'assistant', text: turn.reply },
    ]);
    messages.push({ role: 'user', text: question });
    // Compatibilidad con instalaciones anteriores de ai-chat.
    messages[0].text = 'Usa una pregunta orientadora o un ejemplo diferente. No des la solución ni elijas opciones. ' +
      'El relato y mis respuestas son privados. Mi consulta es la siguiente.\n' + messages[0].text;
    try {
      const { data, error: serviceError } = await Promise.race([
        invokeEdgeFunction<{ text: string }>('ai-chat', {
          messages,
          context: {
            exerciseId: mission ? 'mission' : exercise?.id ?? 'general',
            exerciseTitle: skill,
            exerciseCategory: stage,
            exerciseImproves: exercise?.improves ?? skill,
            exerciseDifficulty: exercise?.difficulty ?? 'Adaptable',
          },
        }),
        new Promise<never>((_, reject) => {
          timeout.current = setTimeout(() => reject(new Error('timeout')), 30000);
        }),
      ]);
      if (!live.current) return;
      const reply = typeof data?.text === 'string' ? data.text.trim() : '';
      if (serviceError || !reply || reply.startsWith('Tu sinapsis está cargando')) {
        throw new Error('unavailable');
      }
      setTurns(prev => [...prev, { question, reply }]);
    } catch {
      if (!live.current) return;
      setInput(question);
      setError('El tutor no pudo responder. Tu pregunta sigue aquí. Puedes usar la guía local o intentarlo más tarde.');
    } finally {
      if (timeout.current) clearTimeout(timeout.current);
      busy.current = false;
      if (live.current) setPending('');
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.page}>
      <View style={styles.column}>
        <View style={[u.between, styles.header]}>
          <View style={styles.flex}>
            <Text style={u.label}>{stage}</Text>
            <Text accessibilityRole="header" style={u.h2}>Tutor de lectura</Text>
          </View>
          {onClose && <Pressable onPress={onClose} accessibilityRole="button"
            accessibilityLabel="Cerrar tutor" style={styles.close}>
            <Ionicons name="close" size={24} color={ink}/>
          </Pressable>}
        </View>

        <ScrollView ref={scroll} style={styles.flex} contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => {
            if (pending || turns.length || error) scroll.current?.scrollToEnd({ animated: false });
          }}>
          <View style={[u.card, styles.tip]}>
            <Text style={u.label}>Guía local · {skill}</Text>
            <Text style={u.body}>{hint}</Text>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded }}
              onPress={() => setExpanded(v => !v)} style={[u.row, styles.toggle]}>
              <Ionicons name="bulb-outline" color={teal} size={19}/>
              <Text style={[u.body, styles.action]}>{expanded ? 'Ocultar ejemplo' : 'Ver otro ejemplo'}</Text>
              <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} color={teal} size={17}/>
            </Pressable>
            {expanded && <Text style={u.body}>{example}</Text>}
          </View>
          {guest ? <View style={u.card}>
            <Text style={u.label}>Tutor con IA</Text>
            <Text style={u.body}>Para conversar con el tutor, inicia sesión desde la pantalla de inicio. La guía y el ejemplo están disponibles sin cuenta.</Text>
            {onClose && <Pressable onPress={onClose} accessibilityRole="button" style={styles.send}>
              <Text style={styles.sendText}>Volver a la actividad</Text>
            </Pressable>}
          </View> : <>
            {!turns.length && !pending && <Text style={u.note}>Puedes pedir una estrategia o un ejemplo diferente. La IA puede equivocarse. Comprueba sus pistas con el texto.</Text>}
            {turns.map((turn, i) => <View key={i} style={styles.turn}>
              <Text selectable style={[u.body, styles.question]}>{turn.question}</Text>
              <View style={u.card}>
                <Text style={u.label}>Tutor con IA</Text>
                <Text selectable accessibilityLiveRegion="polite" style={u.body}>{turn.reply}</Text>
              </View>
            </View>)}
            {!!pending && <View style={styles.turn}>
              <Text style={[u.body, styles.question]}>{pending}</Text>
              <View style={u.row}>
                <ActivityIndicator color={teal}/>
                <Text accessibilityLiveRegion="polite" style={u.note}>Preparando una pista…</Text>
              </View>
            </View>}
            {!!error && <Text accessibilityRole="alert" style={u.body}>{error}</Text>}
          </>}
        </ScrollView>

        {!guest && <View style={styles.composer}>
          <Text style={u.note}>Al enviar, compartes con Gemini tu pregunta, hasta tres intercambios del chat y el tema del ejercicio. Evita datos privados.</Text>
          <TextInput value={input} onChangeText={setInput} maxLength={600} multiline
            placeholder="¿Cómo puedo abordar este reto?" placeholderTextColor="#596b62"
            accessibilityLabel="Pregunta para el tutor" editable={!pending}
            style={[u.body, styles.input]} />
          <View style={[u.between, styles.actions]}>
            <Dictation value={input} onChangeText={setInput} maxLength={600} disabled={!!pending}/>
            <Pressable onPress={send} disabled={!input.trim() || !!pending} accessibilityRole="button"
              accessibilityState={{ disabled: !input.trim() || !!pending }}
              style={[styles.send, (!input.trim() || !!pending) && styles.disabled]}>
              <Text style={styles.sendText}>Enviar a IA</Text>
              <Ionicons name="arrow-up" size={17} color="#fff"/>
            </Pressable>
          </View>
        </View>}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: paper },
  column: { flex: 1, width: '100%', maxWidth: 700, alignSelf: 'center' },
  header: { paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderColor: '#dedfd5' },
  flex: { flex: 1 },
  close: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 18, gap: 18, paddingBottom: 26 },
  tip: { backgroundColor: '#e8efdf', gap: 10, borderColor: '#d1dfc7' },
  toggle: { minHeight: 44 },
  action: { flexShrink: 1, fontWeight: '600', color: teal },
  turn: { gap: 10 },
  question: { maxWidth: '90%', alignSelf: 'flex-end', backgroundColor: '#eee8f5', padding: 15, borderRadius: 16 },
  composer: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 14, gap: 10, borderTopWidth: 1, borderColor: '#dedfd5' },
  input: { padding: 12, borderRadius: 13, minHeight: 54, maxHeight: 115, backgroundColor: '#fffefa', borderWidth: 1, borderColor: '#bbc7ba' },
  actions: { flexWrap: 'wrap', gap: 8 },
  send: { backgroundColor: '#123e34', minHeight: 46, paddingHorizontal: 16, borderRadius: 14, flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center' },
  sendText: { color: 'white', fontWeight: '600', fontSize: 15 },
  disabled: { opacity: 0.55 },
});
