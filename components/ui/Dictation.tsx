import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Icon as Ionicons } from './Icon';
import { appendSpeech, getSpeechEngine, speechSession, type DictationPhase } from '../../lib/dictation';

import { localVoice, supportsLocalVoice, scheduleVoice, usedVoice } from '../../lib/localVoice';

interface Props {
  value: string;
  onChangeText: (text: string) => void;
  maxLength?: number;
  disabled?: boolean;
}

const keyboardHelp = 'Toca el campo y usa el micrófono del teclado si está disponible. Puedes revisar el texto antes de continuar.';
const labels = {
  starting: 'Esperando permiso del micrófono…',
  listening: 'Escuchando en español…',
  stopping: 'Terminando la transcripción…',
};

export function Dictation({ value, onChangeText, maxLength, disabled = false }: Props) {
  const [visible, setVisible] = useState(false);
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState('');
  const [phase, setPhase] = useState<DictationPhase>('idle');
  const current = useRef<ReturnType<typeof speechSession> | null>(null);
  const Engine = Platform.OS === 'web' ? getSpeechEngine() : undefined;
  const local = Platform.OS === 'web' && supportsLocalVoice();
  const [useLocal, chooseLocal] = useState(true);
  const localMode = local && (useLocal || !Engine);
  useEffect(() => {
    if (localMode && !disabled) scheduleVoice();
  },[localMode,disabled]);
  const combined = appendSpeech(value, draft);
  const excess = maxLength == null ? 0 : combined.length - maxLength;
  const active = phase !== 'idle';

  const [offset, setOffset] = useState(0);
  useEffect(() => {
    if (!visible || Platform.OS !== 'web') return;
    const viewport = window.visualViewport;
    if (!viewport) return;
    const resize = () => setOffset(Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop));
    resize();
    viewport.addEventListener('resize',resize);
    viewport.addEventListener('scroll',resize);
    return () => {
      viewport.removeEventListener('resize',resize);
      viewport.removeEventListener('scroll',resize);
    };
  },[visible]);

  function dismiss() {
    current.current?.cancel();
    current.current = null;
    setPhase('idle');
    setDraft('');
    setNotice('');
    setVisible(false);
  }

  useEffect(() => {
    if (disabled) dismiss();
  }, [disabled]);

  useEffect(() => {
    if (!visible || (!Engine && !local)) return;
    function interrupt() {
      if (!current.current) return;
      current.current.cancel();
      current.current = null;
      setPhase('idle');
      setNotice('El dictado se detuvo al salir de la página.');
    }
    const check = () => { if (document.hidden) interrupt(); };
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pagehide', interrupt);
    return () => {
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pagehide', interrupt);
      current.current?.cancel();
      current.current = null;
    };
  }, [visible, Engine, local]);

  function begin() {
    if (disabled || current.current) return;
    if (Platform.OS === 'web' && document.activeElement instanceof HTMLElement) document.activeElement.blur();
    if (localMode) {
      const session = localVoice((next,text,message) => {
        if (next === 'idle') current.current = null;
        setDraft(appendSpeech(draft,text));
        setPhase(next);
        setNotice(message);
      });
      current.current = session;
      void session.start();
      return;
    }
    if (!Engine) return;
    try {
      const session = speechSession(new Engine(), (next, text, error) => {
        if (next === 'idle') current.current = null;
        setDraft(appendSpeech(draft, text));
        setPhase(next);
        setNotice(error ?? '');
      });
      current.current = session;
      session.start();
    } catch {
      current.current?.cancel();
      current.current = null;
      setPhase('idle');
      setNotice('Este navegador no pudo iniciar el dictado.');
    }
  }
  function accept() {
    if (disabled || active || !draft.trim() || excess > 0) return;
    onChangeText(combined);
    dismiss();
  }

  return <>
    <Pressable onPress={() => {setVisible(true); if (localMode && usedVoice()) begin()}} disabled={disabled}
      accessibilityRole="button" accessibilityLabel="Dictar" accessibilityState={{ disabled }}
      style={({pressed}) => [s.mic, (pressed || disabled) && s.dim]}>
      <Ionicons name="mic-outline" size={19} color="#123E34" />
      <Text style={s.label}>Dictar</Text>
    </Pressable>
    {visible && <Modal transparent visible onRequestClose={dismiss} animationType="none">
      <KeyboardAvoidingView style={[s.overlay,offset>0 && {paddingBottom:offset+12}]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View accessibilityViewIsModal style={s.panel}>
          <ScrollView contentContainerStyle={s.contents} keyboardShouldPersistTaps="handled">
            <View style={s.top}>
              <Text accessibilityRole="header" style={s.title}>{Engine || local ? 'Dictar en español' : 'Dictado del teclado'}</Text>
              {localMode && <Text style={s.chip}>Local</Text>}
            </View>
            {Engine || local ? <>
              {!active && <Text style={s.body}>{localMode
                ? 'Tu voz se procesa en este dispositivo. Hasta 90 s por toma.'
                : 'Tu navegador puede enviar el audio a su servicio de voz. Solo se añade el texto que confirmes.'}</Text>}
              {active && <Text accessibilityLiveRegion="polite" style={s.label}>{localMode ? notice : labels[phase]}</Text>}
              {!active && !!notice && <Text accessibilityRole="alert" style={s.error}>{notice} {keyboardHelp}</Text>}
              {(!!draft || active) && <>
                <TextInput style={s.field} multiline editable={!active} textAlignVertical="top"
                  value={draft} onChangeText={setDraft} accessibilityLabel="Revisar transcripción"
                  placeholder="Tu voz aparecerá aquí…" placeholderTextColor="#59675F" />
                {excess > 0 ? <Text style={s.error}>Reduce el texto en {excess} caracteres para que quepa en el campo.</Text>
                  : !active && <Text style={s.body}>Puedes corregirlo antes de añadirlo.</Text>}
              </>}
              {phase === 'listening' && <Pressable accessibilityRole="button" onPress={() => current.current?.stop()} style={s.action}>
                <Ionicons name="stop" size={16} color="white" /><Text style={s.white}>Detener dictado</Text>
              </Pressable>}
              {!active && <>
                {!!draft.trim() && <Pressable accessibilityRole="button" disabled={excess > 0}
                  accessibilityState={{ disabled: excess > 0 }} onPress={accept} style={[s.action, excess > 0 && s.dim]}>
                  <Text style={s.white}>Añadir texto</Text>
                </Pressable>}
                <Pressable accessibilityRole="button" onPress={begin} style={draft ? s.secondary : s.action}>
                  <Text style={draft ? s.label : s.white}>{draft ? 'Seguir dictando' : 'Empezar dictado'}</Text>
                </Pressable>
                {local && !!Engine && <Pressable accessibilityRole="button" style={s.secondary}
                  onPress={() => {chooseLocal(!localMode);setNotice('')}}>
                  <Text style={s.label}>{localMode?'Usar dictado del navegador':'Usar dictado local'}</Text>
                </Pressable>}
              </>}
            </> : <Text style={s.body}>{keyboardHelp}</Text>}
            <Pressable accessibilityRole="button" onPress={dismiss} style={s.secondary}>
              <Text style={s.label}>{Engine || local ? 'Cancelar' : 'Volver al campo'}</Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>}
  </>;
}

const s = StyleSheet.create({
  mic: { alignSelf: 'center', minHeight: 44, paddingHorizontal: 10, borderRadius: 14, gap: 5,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#E5EDDE' },
  dim: { opacity: 0.5 },
  overlay: { flex: 1, backgroundColor: 'rgba(11,35,27,.56)', alignItems: 'center', justifyContent: 'center', padding: 18 },
  panel: { backgroundColor: '#F9F8F2', borderRadius: 22, maxHeight: '90%', width: '100%', maxWidth: 470, overflow: 'hidden' },
  contents: { padding: 18, gap: 10 },
  top: {flexDirection:'row',alignItems:'center',gap:6,justifyContent:'space-between',flexWrap:'wrap'},
  chip: {fontSize:13,fontWeight:'600',color:'#134B37',backgroundColor:'#DFEEDF',borderRadius:12,paddingVertical:5,paddingHorizontal:10},
  title: { color: '#123E34', fontSize: 22, fontWeight: '600' },
  label: { fontWeight: '600', fontSize: 15, color: '#123E34' },
  body: { color: '#42574C', fontSize: 15, lineHeight: 21 },
  error: { color: '#913911', fontSize: 15, lineHeight: 21 },
  field: { backgroundColor: '#FFFEFB', padding: 14, minHeight: 120, maxHeight: 200,
    color: '#122F29', fontSize: 17, lineHeight: 24, borderColor: '#9BB2A3', borderWidth: 1, borderRadius: 14 },
  action: { backgroundColor: '#123E34', minHeight: 48, borderRadius: 14, justifyContent: 'center',
    alignItems: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 10 },
  white: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  secondary: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
});
