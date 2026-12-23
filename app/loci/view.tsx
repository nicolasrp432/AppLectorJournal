import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View, type ImageSourcePropType } from 'react-native';
import { router } from 'expo-router';
import { Icon as Ionicons } from '../../components/ui/Icon';
import { SceneImage } from '../../components/loci/SceneImage';
import { LociShell } from '../../components/loci/LociShell';
import { Button, Link, font, ink, u } from '../../components/quests/ui';
import { useAppearance } from '../../components/quests/useAppearance';
import { STARTER_PALACES, isStarterPalaceId } from '../../constants/lociStarterPalaces';
import { memoryImage } from '../../constants/lociScenes';
import { useLociStore, type UserMemoryPalace } from '../../store/useLociStore';
import { useTrail } from '../../store/useTrail';

const practise = (palaceId: string) =>
  router.push({ pathname: '/exercise/loci' as any, params: { palaceId } });

export default function LociViewScreen() {
  const { palaces, fetchPalaces, getDuePalaces, isLoading } = useLociStore();
  const { accent } = useAppearance();
  const [selected, select] = useState<UserMemoryPalace | null>(null);

  useEffect(() => {
    void fetchPalaces();
  }, [fetchPalaces]);

  if (selected) {
    // Se vuelve a leer del store para mostrar las imágenes recién creadas.
    const live = palaces.find((p) => p.id === selected.id) ?? selected;
    return <Walk palace={live} close={() => select(null)} />;
  }

  const due = getDuePalaces();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/clasica' as any));

  return (
    <LociShell banner title="Palacios de memoria" back={back} step="lista">
      <Text style={u.body}>
        Coloca lo que quieras recordar en un lugar conocido y recórrelo con la mente.
      </Text>
      <Button label="Crear un palacio" icon="add" run={() => router.push('/loci/create' as any)} />
      <Link label="Cómo funciona, en un minuto" icon="school-outline" run={() => router.push('/loci/tutorial' as any)} />
      {isLoading && !palaces.length && <ActivityIndicator color={accent} />}
      {/* El repaso va directo a recordar: ver antes el recorrido daría las respuestas. */}
      {!!due.length && <Group title="Para repasar hoy" palaces={due} open={(p) => practise(p.id)} />}
      {!!palaces.length && <Group title="Tus palacios" palaces={palaces} open={select} />}
      <Group title="Ejemplos" palaces={STARTER_PALACES} open={select} />
    </LociShell>
  );
}

function Group({ title, palaces, open }: {
  title: string;
  palaces: UserMemoryPalace[];
  open: (palace: UserMemoryPalace) => void;
}) {
  const { accent, tint } = useAppearance();
  return (
    <View>
      <Text accessibilityRole="header" style={u.h2}>{title}</Text>
      {palaces.map((p) => {
        const cover = memoryImage(p.memories[0]);
        return (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            onPress={() => open(p)}
            style={({ pressed }) => [
              u.row,
              { gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderColor: '#DBDFD5', opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View style={{ width: 62, height: 62, borderRadius: 16, overflow: 'hidden', backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
              {cover
                ? <Image source={cover} style={{ width: 62, height: 62 }} />
                : <Ionicons name="business-outline" size={24} color={accent} />}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[u.body, { fontFamily: font.bodyBold }]}>{p.topic}</Text>
              <Text style={u.note}>{p.memories.length} lugares</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={ink} />
          </Pressable>
        );
      })}
    </View>
  );
}

function Walk({ palace, close }: { palace: UserMemoryPalace; close: () => void }) {
  const { accent, tint } = useAppearance();
  const deletePalace = useLociStore((s) => s.deletePalace);
  const [at, go] = useState(0);
  const [confirming, confirm] = useState(false);
  const own = !isStarterPalaceId(palace.id);
  const memory = palace.memories[at];
  const last = at + 1 >= palace.memories.length;

  return (
    <LociShell
      title={palace.topic}
      back={close}
      step={palace.id}
      action={own ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Eliminar este palacio"
          onPress={() => confirm(true)}
          style={{ padding: 13 }}
        >
          <Ionicons name="trash-outline" size={19} color={ink} />
        </Pressable>
      ) : undefined}
    >
      {confirming && (
        <View style={[u.card, { backgroundColor: tint, borderWidth: 0 }]}>
          <Text style={u.body}>¿Eliminar este palacio y sus imágenes? No se puede deshacer.</Text>
          <View style={u.between}>
            <Link label="Cancelar" run={() => confirm(false)} />
            <Link label="Sí, eliminar" run={() => { void deletePalace(palace.id); close(); }} />
          </View>
        </View>
      )}
      {memory && (
        <View style={[u.card, { padding: 0, gap: 0, overflow: 'hidden' }]}>
          <Scene key={memory.id} palaceId={palace.id} memory={memory} own={own} />
          <View style={{ padding: 18, gap: 6 }}>
            <Text style={u.label}>{at + 1} de {palace.memories.length} · {memory.room}</Text>
            <Text style={u.h2}>{memory.item}</Text>
            {!!memory.story && <Text style={u.body}>{memory.story}</Text>}
          </View>
        </View>
      )}
      <View style={u.between}>
        <Step label="Anterior" icon="arrow-back" off={at === 0} run={() => go(at - 1)} />
        <View style={[u.row, { gap: 6, flexShrink: 1, flexWrap: 'wrap', justifyContent: 'center' }]} aria-hidden>
          {palace.memories.map((m, i) => (
            <View key={m.id} style={{ width: i === at ? 20 : 7, height: 7, borderRadius: 4, backgroundColor: i === at ? accent : '#CDD4C8' }} />
          ))}
        </View>
        <Step label="Siguiente" icon="arrow-forward" off={last} run={() => go(at + 1)} />
      </View>
      <Button label="Recordar sin mirar" run={() => practise(palace.id)} />
    </LociShell>
  );
}

function Step({ label, icon, off, run }: { label: string; icon: 'arrow-back' | 'arrow-forward'; off: boolean; run: () => void }) {
  const { accent, tint } = useAppearance();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off }}
      disabled={off}
      onPress={run}
      style={({ pressed }) => ({
        width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center',
        backgroundColor: tint, opacity: off ? 0.35 : pressed ? 0.6 : 1,
      })}
    >
      <Ionicons name={icon} size={22} color={accent} />
    </Pressable>
  );
}

/** Ilustración de un lugar. En los palacios propios se crea solo si el lector la pide. */
function Scene({ palaceId, memory, own }: {
  palaceId: string;
  memory: UserMemoryPalace['memories'][number];
  own: boolean;
}) {
  const { accent, tint } = useAppearance();
  const createMemoryImage = useLociStore((s) => s.createMemoryImage);
  const owner = useTrail((s) => s.owner);
  const account = !!owner && owner !== 'guest' && owner !== 'local';
  const [working, work] = useState(false);
  const [notice, say] = useState('');
  const [broken, breakIt] = useState<string>();
  const uri = memory.image_url;
  const source = useMemo<ImageSourcePropType | undefined>(
    () => memoryImage({ id: memory.id, image_url: uri }),
    [memory.id, uri],
  );

  if (source && (!uri || broken !== uri)) {
    return (
      <SceneImage
        key={uri}
        source={source}
        label={memory.story || memory.item}
        ratio={1.1}
        onFail={() => breakIt(uri)}
      />
    );
  }
  if (!own) return null;
  // Sin sincronizar no hay fila en la base a la que asociar la imagen.
  const synced = account && !palaceId.startsWith('pal_');
  return (
    <View style={{ backgroundColor: tint, padding: 18, gap: 12 }}>
      <Text style={u.body}>
        Imagina primero la escena. Si te ayuda, crea después una ilustración.
      </Text>
      {synced ? (
        <Button
          secondary
          icon="image-outline"
          label={working ? 'Dibujando…' : 'Crear imagen'}
          disabled={working}
          run={async () => {
            work(true);
            say('');
            const error = await createMemoryImage(palaceId, memory.id);
            if (error) say(error);
            work(false);
          }}
        />
      ) : (
        <Text style={u.note}>
          {account ? 'Este palacio aún no se ha guardado en tu cuenta.' : 'Para crear imágenes necesitas una cuenta.'}
        </Text>
      )}
      {working && <ActivityIndicator color={accent} />}
      {!!notice && <Text accessibilityLiveRegion="polite" style={u.note}>{notice}</Text>}
    </View>
  );
}
