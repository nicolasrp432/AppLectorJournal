import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Icon as Ionicons } from '../../components/ui/Icon';
import { Field, LociShell } from '../../components/loci/LociShell';
import { Button, Link, choiceProps, font, u, type Icon } from '../../components/quests/ui';
import { useAppearance } from '../../components/quests/useAppearance';
import { useLociStore, type UserMemoryPalace } from '../../store/useLociStore';
import { useTrail } from '../../store/useTrail';
import { invokeEdgeFunction } from '../../lib/supabase';

type Theme = UserMemoryPalace['theme'];
type Concept = { room: string; concept: string; story: string };

const THEMES: { id: Theme; icon: Icon; label: string; rooms: string[] }[] = [
  { id: 'casa', icon: 'home-outline', label: 'Casa', rooms: ['Entrada', 'Cocina', 'Sala', 'Dormitorio', 'Oficina'] },
  { id: 'oficina', icon: 'briefcase-outline', label: 'Oficina', rooms: ['Recepción', 'Cafetería', 'Reuniones', 'Relax', 'Escritorio'] },
  { id: 'naturaleza', icon: 'leaf-outline', label: 'Parque natural', rooms: ['Sendero', 'Campamento', 'El Claro', 'Cabaña', 'Mirador'] },
  { id: 'cuerpo', icon: 'person-outline', label: 'Tu cuerpo', rooms: ['Cabeza', 'Ojos', 'Boca', 'Hombros', 'Pecho', 'Manos', 'Rodillas', 'Pies'] },
  { id: 'mano', icon: 'hand-left-outline', label: 'Los dedos de la mano', rooms: ['Pulgar', 'Índice', 'Medio', 'Anular', 'Meñique'] },
  { id: 'custom', icon: 'create-outline', label: 'Tus propios lugares', rooms: [] },
];

export default function LociCreateScreen() {
  const { accent, tint } = useAppearance();
  const createPalace = useLociStore((s) => s.createPalace);
  const owner = useTrail((s) => s.owner);
  const account = !!owner && owner !== 'guest' && owner !== 'local';
  const [topic, setTopic] = useState('');
  const [theme, setTheme] = useState<Theme>('casa');
  const [customRooms, setCustomRooms] = useState('');
  const [step, setStep] = useState<'input' | 'concepts' | 'success'>('input');
  const [concepts, setConcepts] = useState<Concept[]>([]);
  const [thinking, setThinking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const rooms =
    theme === 'custom'
      ? customRooms.split(',').map((r) => r.trim()).filter(Boolean)
      : THEMES.find((t) => t.id === theme)!.rooms;
  const ready = !!topic.trim() && rooms.length >= 3;

  const back = () => {
    if (step === 'concepts') { setNotice(''); setStep('input'); }
    else if (step === 'input' && router.canGoBack()) router.back();
    else router.replace('/loci/view' as any);
  };

  // El lector es el autor de cada asociación. La IA solo ayuda si la pide, y
  // nunca pisa lo que ya está escrito. Ver docs/PLAN_MEJORAS_Y_EJERCICIOS.md (B2).
  const author = () => {
    // Si vuelve atrás sin cambiar de lugares, conserva lo escrito.
    setConcepts((old) =>
      rooms.map((room, i) => (old[i]?.room === room ? old[i] : { room, concept: '', story: '' })),
    );
    setNotice('');
    setStep('concepts');
  };

  const suggest = async () => {
    setThinking(true);
    setNotice('');
    const { data, error } = await invokeEdgeFunction<{ concepts: Partial<Concept>[] }>('ai-loci-split', {
      topic, theme, rooms: concepts.map((c) => c.room),
    });
    if (error || !data?.concepts?.length) {
      setNotice('La IA no está disponible ahora. Puedes escribir tus propias escenas.');
    } else {
      setConcepts((cs) => cs.map((c, i) => ({
        room: c.room,
        concept: c.concept.trim() ? c.concept : data.concepts[i]?.concept ?? '',
        story: c.story.trim() ? c.story : data.concepts[i]?.story ?? '',
      })));
    }
    setThinking(false);
  };

  const update = (idx: number, field: 'concept' | 'story', value: string) =>
    setConcepts((cs) => cs.map((c, i) => (i === idx ? { ...c, [field]: value } : c)));

  const save = async () => {
    const missing = concepts.filter((c) => !c.concept.trim());
    if (missing.length) {
      setNotice(`Falta escribir qué recordar en: ${missing.map((c) => c.room).join(', ')}.`);
      return;
    }
    setSaving(true);
    await createPalace(topic.trim(), theme, concepts.map((c) => ({
      room: c.room, item: c.concept.trim(), story: c.story.trim(),
    })));
    setSaving(false);
    setStep('success');
  };

  if (step === 'success') {
    return (
      <LociShell banner title="Palacio guardado" back={back} step={step}>
        <Text style={u.body}>
          Recórrelo una vez con calma. Después, prueba a recordarlo sin mirar.
        </Text>
        <View style={u.card}>
          {concepts.map((c, i) => (
            <View key={i} style={[u.row, { alignItems: 'flex-start' }]}>
              <Text style={[u.body, { width: 24, color: accent, fontFamily: font.bodyBold }]}>{i + 1}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[u.body, { fontFamily: font.bodyBold }]}>{c.concept}</Text>
                <Text style={u.note}>{c.room}</Text>
              </View>
            </View>
          ))}
        </View>
        <Button label="Recorrer mi palacio" run={() => router.replace('/loci/view' as any)} />
      </LociShell>
    );
  }

  if (step === 'concepts') {
    return (
      <LociShell title={topic.trim()} back={back} step={step}>
        <Text style={u.body}>
          Escribe qué quieres recordar en cada lugar y una escena que lo una a él. Cuanto más absurda, mejor.
        </Text>
        {account && (
          <Button
            secondary
            icon="sparkles-outline"
            label={thinking ? 'Pensando…' : 'Rellenar lo vacío con IA'}
            disabled={thinking}
            run={suggest}
          />
        )}
        {concepts.map((c, idx) => (
          <View key={idx} style={u.card}>
            <Text style={u.label}>{idx + 1} · {c.room}</Text>
            <Field
              label="Qué recordar"
              accessibilityLabel={`Qué recordar en ${c.room}`}
              value={c.concept}
              onChangeText={(v) => update(idx, 'concept', v)}
              placeholder="Un dato, un nombre, una fecha"
            />
            <Field
              label="Tu escena"
              accessibilityLabel={`Tu escena en ${c.room}`}
              value={c.story}
              onChangeText={(v) => update(idx, 'story', v)}
              placeholder="Un termómetro con patas corre por aquí"
              multiline
            />
          </View>
        ))}
        {!!notice && <Text accessibilityLiveRegion="polite" style={u.body}>{notice}</Text>}
        <Button label={saving ? 'Guardando…' : 'Guardar palacio'} disabled={saving || thinking} run={save} />
        {saving && <ActivityIndicator color={accent} />}
      </LociShell>
    );
  }

  return (
    <LociShell banner title="Nuevo palacio" back={back} step={step}>
      <Field
        label="¿Qué quieres memorizar?"
        value={topic}
        onChangeText={setTopic}
        placeholder="Las leyes de Newton"
      />
      <View style={{ gap: 8 }}>
        <Text style={[u.body, { fontFamily: font.bodyBold }]}>Elige un recorrido</Text>
        {THEMES.map((t) => {
          const on = theme === t.id;
          return (
            <Pressable
              key={t.id}
              {...choiceProps(on)}
              onPress={() => setTheme(t.id)}
              style={({ pressed }) => [
                u.row,
                {
                  gap: 13, minHeight: 66, paddingHorizontal: 15, paddingVertical: 11, borderRadius: 18,
                  borderWidth: 1, borderColor: on ? accent : '#163C300F',
                  backgroundColor: on ? tint : 'white', opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Ionicons name={t.icon} size={22} color={accent} />
              <View style={{ flex: 1 }}>
                <Text style={[u.body, { fontFamily: font.bodyBold }]}>{t.label}</Text>
                <Text style={u.note}>{t.rooms.join(', ') || 'Escribe al menos tres'}</Text>
              </View>
              {on && <Ionicons name="checkmark" size={20} color={accent} />}
            </Pressable>
          );
        })}
      </View>
      {theme === 'custom' && (
        <Field
          label="Tus lugares, separados por comas"
          value={customRooms}
          onChangeText={setCustomRooms}
          placeholder="Recibidor, Biblioteca, Terraza"
        />
      )}
      <Button label="Escribir mis escenas" disabled={!ready} run={author} />
      <Link label="Cómo funciona un palacio" icon="school-outline" run={() => router.push('/loci/tutorial' as any)} />
    </LociShell>
  );
}
