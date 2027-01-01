import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { Icon as Ionicons } from './Icon';
import { extended } from '../../lib/learningPlan';
import { usePlan } from '../quests/LearningPlan';
import { EXERCISES } from '../../constants/exercises';
import { questionLimit, strategies, tutorError, tutorRequest, type TutorTurn } from '../../lib/tutor';
import { invokeEdgeFunction } from '../../lib/supabase';
import { useTrail } from '../../store/useTrail';
import { Dictation } from './Dictation';
import { u, ink, paper, teal } from '../quests/ui';

interface Props {
  mode?: 'embedded' | 'modal';
  exerciseId?: string;
  onClose?: () => void;
  guest?: boolean;
  mission?: { id: string; step: string; skill: string; stage: string; hint: string; technique?: string; check?: string; example?: string };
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
  return <TutorPanel key={(owner ?? '') + ':' + (props.mission?.id ?? props.exerciseId ?? '') + ':' + (props.mission?.step ?? '')} {...props}
    guest={props.guest || !owner || owner === 'guest'} />;
}

function TutorPanel({ exerciseId, mission, onClose, guest }: Props) {
  const plan = usePlan();
  const localOnly = guest || !extended(plan);
  const exercise = exerciseId ? EXERCISES[exerciseId] : undefined;
  const skill = mission?.skill ?? exercise?.title ?? 'Lectura y memoria';
  const stage = mission?.stage ?? exercise?.category ?? 'Práctica';
  const id = mission?.id ?? exercise?.id ?? 'general';
  const [fallbackTip, fallbackCheck] = strategies[id] ?? strategies.general;
  const technique = mission?.technique ?? fallbackTip;
  const check = mission?.check ?? fallbackCheck;
  const hint = mission?.hint ?? technique;
  const example = mission?.example ?? examples[exerciseId ?? ''] ?? 'Imagina que preparas una charla sobre el tema. ¿Qué idea quieres que recuerden al salir y qué ejemplo podrías usar?';
  const [active, setActive] = useState<'example' | 'check' | 'technique'>();
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<TutorTurn[]>([]);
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
    if (busy.current || localOnly || !question) return;
    busy.current = true;
    setError('');
    setActive(undefined);
    setPending(question);
    setInput('');
    // Solo los mensajes redactados dentro del tutor y el contexto didáctico.
    // La función autenticada controla el cupo. Sin claves ni reintentos directos.
    const payload = tutorRequest(id, mission?.step ?? 'practice', skill, stage, turns, question);
    try {
      const { data, error: serviceError } = await Promise.race([
        invokeEdgeFunction<{ text: string }>('ai-chat', payload),
        new Promise<never>((_, reject) => {
          timeout.current = setTimeout(() => reject(new Error('timeout')), 30000);
        }),
      ]);
      if (!live.current) return;
      const reply = typeof data?.text === 'string' ? data.text.trim() : '';
      if (serviceError) throw serviceError;
      if (!reply || reply.startsWith('Tu sinapsis está cargando')) {
        throw new Error('unavailable');
      }
      setTurns(prev => [...prev.slice(-19), { question, reply }]);
    } catch (reason) {
      if (!live.current) return;
      setInput(question);
      setError(tutorError(reason) + ' Tu pregunta sigue aquí.');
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
            if (pending || (!active && turns.length) || error) scroll.current?.scrollToEnd({ animated: false });
          }}>
          <View style={[u.card, styles.tip]}>
            <Text style={u.label}>Guía local · {skill}</Text>
            <Text style={u.body}>{hint}</Text>
            <View style={[u.row, {flexWrap:'wrap', gap:8}]}>
              {(['technique', 'example', 'check'] as const).map(key => {
                if (key === 'technique' && (!mission || technique === hint)) return null;
                const label = key === 'technique' ? 'Una pista' : key === 'example' ? 'Ver otro ejemplo' : 'Cómo comprobarlo';
                const selected = active === key;
                return <Pressable key={key} accessibilityRole="button" accessibilityState={{expanded:selected}}
                  onPress={()=>setActive(selected ? undefined : key)}
                  style={[styles.toggle, selected && {backgroundColor:teal}]}>
                  <Text style={[u.note, styles.action, selected && {color:'white'}]}>{label}</Text>
                </Pressable>;
              })}
            </View>
            {!!active && <Text accessibilityLiveRegion="polite" selectable style={u.body}>
              {active === 'technique' ? technique : active === 'example' ? example : check}
            </Text>}
          </View>
          {localOnly ? <View style={u.card}>
            <Text style={u.label}>Tutor con IA</Text>
            <Text style={u.body}>{plan === 'pending' ? 'Comprobando tu plan…' : plan === 'offline' ? 'No pudimos comprobar tu plan. Las pistas y los ejemplos siguen disponibles.' : plan === 'legacy' ? 'Para conversar con el tutor, inicia sesión desde la pantalla de inicio. La guía y el ejemplo están disponibles sin cuenta.' : 'Las pistas y los ejemplos son gratuitos. Con Premium también puedes hacer hasta 10 consultas al día al tutor.'}</Text>
            {onClose && <Pressable onPress={onClose} accessibilityRole="button" style={styles.send}>
              <Text style={styles.sendText}>Volver a la actividad</Text>
            </Pressable>}
          </View> : <>
            {!turns.length && !pending && <Text style={u.note}>{plan === 'premium' ? 'Hasta 10 consultas al día. El cupo se renueva a las 00:00 UTC.' : 'Puedes pedir una estrategia o un ejemplo diferente.'} La IA puede equivocarse. Comprueba sus pistas con el texto.</Text>}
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
            {!!error && <View style={u.card}>
              <Text accessibilityRole="alert" style={u.body}>{error}</Text>
              <Text style={u.label}>Pista sin conexión</Text>
              <Text selectable style={u.body}>{check}</Text>
            </View>}
            {turns.length > 0 && !pending && <Pressable accessibilityRole="button" style={styles.toggle}
              onPress={() => {setTurns([]);setError('');}}>
              <Text style={[u.note,styles.action]}>Vaciar conversación local</Text>
            </Pressable>}
          </>}
        </ScrollView>

        {!localOnly && <View style={styles.composer}>
          <Text style={u.note}>Al enviar, compartes con Cloudflare, que aloja la IA, tu pregunta, hasta tres intercambios del chat y el tema del ejercicio. Evita datos privados.</Text>
          <TextInput value={input} onChangeText={setInput} maxLength={questionLimit} multiline
            placeholder="¿Cómo puedo abordar este reto?" placeholderTextColor="#596b62"
            accessibilityLabel="Pregunta para el tutor" editable={!pending}
            style={[u.body, styles.input]} />
          <View style={[u.between, styles.actions]}>
            <Dictation draftField={`tutor:${id}`} value={input} onChangeText={setInput} maxLength={questionLimit} disabled={!!pending}/>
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
  toggle: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 8, maxWidth: '100%', justifyContent: 'center', backgroundColor:'#fffeF9', borderRadius:14 },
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
