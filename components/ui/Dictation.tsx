import React, { useEffect, useRef } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text } from 'react-native';
import { Icon as Ionicons } from './Icon';
import { appendSpeech, getSpeechEngine, speechSession } from '../../lib/dictation';
import { openVoiceSheet, supportsLocalVoice, scheduleVoice } from '../../lib/localVoice';

interface Props {
  value: string;
  onChangeText: (text: string) => void;
  maxLength?: number;
  disabled?: boolean;
}

export function Dictation(props: Props) {
  const { disabled = false } = props;
  const latest = useRef(props);
  latest.current = props;
  const panel = useRef<ReturnType<typeof openVoiceSheet>>(null);
  const local = Platform.OS === 'web' && supportsLocalVoice();
  useEffect(() => {
    if (local && !disabled) scheduleVoice();
    return () => { panel.current?.close(); };
  }, [local, disabled]);

  function begin() {
    if (disabled || panel.current) return;
    const Engine = Platform.OS === 'web' ? getSpeechEngine() : undefined;
    if (!local && !Engine) {
      const help = 'Toca el campo y usa el micrófono del teclado para dictar.';
      if (Platform.OS === 'web') window.alert(help);
      else Alert.alert('Dictado del teclado', help);
      return;
    }
    const excess = (text: string) => {
      const { value, maxLength } = latest.current;
      return maxLength == null ? 0 : appendSpeech(value, text).length - maxLength;
    };
    panel.current = openVoiceSheet({
      browser: Engine ? update => speechSession(new Engine(), update) : undefined,
      excess,
      accept(text) {
        const { disabled: unavailable, value, onChangeText } = latest.current;
        if (unavailable || excess(text) > 0) return false;
        onChangeText(appendSpeech(value, text));
        return true;
      },
      onClose() { panel.current = null; },
    });
  }
  return <Pressable onPress={begin} disabled={disabled}
      accessibilityRole="button" accessibilityLabel="Dictar" accessibilityState={{ disabled }}
      style={({pressed}) => [s.mic, (pressed || disabled) && s.dim]}>
      <Ionicons name="mic-outline" size={19} color="#123E34" />
      <Text style={s.label}>Dictar</Text>
    </Pressable>;
}

const s = StyleSheet.create({
  mic: { alignSelf: 'center', minHeight: 44, paddingHorizontal: 10, borderRadius: 14, gap: 5,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#E5EDDE' },
  dim: { opacity: 0.5 },
  label: { fontWeight: '600', fontSize: 15, color: '#123E34' },
});
