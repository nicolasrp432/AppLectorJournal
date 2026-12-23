import React, { useEffect, useRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Daylight } from '../quests/Daylight';
import { Guide } from '../quests/Guide';
import { Link, Reveal, font, ink, sub, u, useReduced } from '../quests/ui';
import { useAppearance } from '../quests/useAppearance';

/** Marco común de las pantallas de Loci: mismo papel, cabecera y ancho que «Mis tarjetas». */
export function LociShell({
  title,
  back,
  action,
  banner = false,
  step,
  children,
}: {
  title: string;
  back: () => void;
  action?: React.ReactNode;
  /** Portada con paisaje y guía. Sin ella, el título va solo. */
  banner?: boolean;
  /** Al cambiar, la pantalla vuelve arriba. */
  step?: string | number;
  children: React.ReactNode;
}) {
  const { paper } = useAppearance();
  const wide = useWindowDimensions().width >= 980;
  const reduced = useReduced();
  const scroll = useRef<ScrollView>(null);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [step]);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            width: '100%',
            maxWidth: 640,
            alignSelf: 'center',
            paddingHorizontal: 20,
            paddingTop: 14,
            paddingBottom: 48,
            gap: 12,
          }}
        >
          <View style={u.between}>
            <Link label="Volver" icon="arrow-back" run={back} />
            {action ?? <Text style={u.label}>Memoria</Text>}
          </View>
          <Reveal key={step} reduced={reduced} style={{ gap: 18 }}>
            {banner ? (
              <View
                style={[
                  u.between,
                  {
                    paddingHorizontal: 18,
                    minHeight: wide ? 148 : 122,
                    overflow: 'hidden',
                    borderRadius: 26,
                  },
                ]}
              >
                <Daylight tone="dusk" />
                <Text
                  accessibilityRole="header"
                  style={[u.h1, { flex: 1, fontSize: wide ? 38 : 28, lineHeight: wide ? 44 : 34 }]}
                >
                  {title}
                </Text>
                <Guide name="loci" size={wide ? 122 : 87} interactive />
              </View>
            ) : (
              <Text accessibilityRole="header" style={[u.h1, { fontSize: 30, lineHeight: 36 }]}>
                {title}
              </Text>
            )}
            {children}
          </Reveal>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Field({ label, style, ...input }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 7 }}>
      <Text style={[u.note, { fontFamily: font.bodyBold, color: ink }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={sub}
        {...input}
        style={[
          u.body,
          {
            minHeight: 52,
            paddingHorizontal: 15,
            paddingVertical: 12,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: '#153F3240',
            backgroundColor: 'white',
          },
          input.multiline && { minHeight: 92, textAlignVertical: 'top' },
          style,
        ]}
      />
    </View>
  );
}
