import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Icon as Ionicons } from '../../components/ui/Icon';
import { Field, LociShell } from '../../components/loci/LociShell';
import { Button, Link, Meter, font, u, type Icon } from '../../components/quests/ui';
import { useAppearance } from '../../components/quests/useAppearance';
import { matchesRecall } from '../../lib/loci';

const PRINCIPLES: { icon: Icon; title: string; text: string }[] = [
  { icon: 'map-outline', title: 'Una ruta familiar', text: 'Usa un lugar que conoces bien, como tu casa, y recórrelo siempre en el mismo orden.' },
  { icon: 'location-outline', title: 'Un lugar, una cosa', text: 'Coloca cada dato en un punto concreto del recorrido.' },
  { icon: 'sparkles-outline', title: 'Una imagen absurda', text: 'Imagínala exagerada, en movimiento, gigante o ridícula. Lo extraño se recuerda mejor.' },
  { icon: 'walk-outline', title: 'Recorre para recordar', text: 'Camina mentalmente por la ruta, en orden, y encuentra otra vez cada imagen.' },
];

// Mini-ejemplo activo de 3 loci en una cocina imaginaria.
const EXAMPLE = [
  { room: 'La puerta', item: 'Plátano' },
  { room: 'La nevera', item: 'Paraguas' },
  { room: 'La mesa', item: 'Vela' },
];

export default function LociTutorialScreen() {
  const { accent, tint } = useAppearance();
  const [phase, setPhase] = useState<'intro' | 'place' | 'recall' | 'done'>('intro');
  const [placeIdx, setPlaceIdx] = useState(0);
  const [associations, setAssociations] = useState<string[]>(['', '', '']);
  const [guesses, setGuesses] = useState<string[]>(['', '', '']);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/loci/view' as any));

  const score = EXAMPLE.reduce((acc, e, i) => acc + (matchesRecall(guesses[i], e.item) ? 1 : 0), 0);

  if (phase === 'intro') {
    return (
      <LociShell banner title="Cómo crear un palacio" back={back} step={phase}>
        <Text style={u.body}>
          Un palacio de memoria convierte una lista en un paseo por un lugar que ya conoces.
        </Text>
        <View style={[u.card, { gap: 20 }]}>
          {PRINCIPLES.map((p) => (
            <View key={p.title} style={[u.row, { alignItems: 'flex-start', gap: 14 }]}>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={p.icon} size={20} color={accent} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[u.body, { fontFamily: font.bodyBold }]}>{p.title}</Text>
                <Text style={u.note}>{p.text}</Text>
              </View>
            </View>
          ))}
        </View>
        <Button label="Probar con tres objetos" run={() => { setPlaceIdx(0); setPhase('place'); }} />
      </LociShell>
    );
  }

  if (phase === 'place') {
    const { item, room } = EXAMPLE[placeIdx];
    const last = placeIdx + 1 >= EXAMPLE.length;
    return (
      <LociShell title={`${item} en ${room.toLowerCase()}`} back={back} step={`${phase}${placeIdx}`}>
        <Meter value={(placeIdx + 1) / EXAMPLE.length} />
        <Text style={u.body}>
          Cierra los ojos un momento e imagina la escena más absurda posible. Después descríbela con tus palabras.
        </Text>
        <Field
          label="Tu escena"
          value={associations[placeIdx]}
          onChangeText={(v) => setAssociations((a) => a.map((x, i) => (i === placeIdx ? v : x)))}
          placeholder="¿Qué ocurre? ¿Qué se mueve?"
          multiline
        />
        <Button
          label={last ? 'Empezar a recordar' : 'Siguiente lugar'}
          disabled={!associations[placeIdx].trim()}
          run={() => {
            if (last) { setGuesses(['', '', '']); setPhase('recall'); }
            else setPlaceIdx((i) => i + 1);
          }}
        />
      </LociShell>
    );
  }

  if (phase === 'recall') {
    return (
      <LociShell title="Recorre tu cocina" back={back} step={phase}>
        <Text style={u.body}>¿Qué colocaste en cada sitio? Sigue la ruta en orden.</Text>
        {EXAMPLE.map((e, i) => (
          <Field
            key={e.room}
            label={`${i + 1}. ${e.room}`}
            value={guesses[i]}
            onChangeText={(v) => setGuesses((g) => g.map((x, j) => (j === i ? v : x)))}
            placeholder="Escribe el objeto"
          />
        ))}
        <Button label="Ver resultado" disabled={guesses.some((g) => !g.trim())} run={() => setPhase('done')} />
      </LociShell>
    );
  }

  return (
    <LociShell banner title={`Recordaste ${score} de ${EXAMPLE.length}`} back={back} step={phase}>
      <Text style={u.body}>
        {score === EXAMPLE.length
          ? 'Acabas de usar un palacio de memoria. Prueba ahora con algo que quieras aprender.'
          : 'Prueba con escenas más exageradas: con movimiento, con ruido o con un tamaño imposible.'}
      </Text>
      <View style={u.card}>
        {EXAMPLE.map((e, i) => {
          const ok = matchesRecall(guesses[i], e.item);
          return (
            <View key={e.room} style={u.row}>
              <Ionicons name={ok ? 'checkmark-circle' : 'close-circle'} size={20} color={ok ? '#1F7A4D' : '#A6402F'} />
              <Text style={[u.body, { flex: 1 }]}>
                {e.room}: <Text style={{ fontFamily: font.bodyBold }}>{e.item}</Text>
              </Text>
            </View>
          );
        })}
      </View>
      <Button label="Crear mi palacio" run={() => router.replace('/loci/create' as any)} />
      <Link label="Practicar con un ejemplo" run={() => router.replace('/loci/view' as any)} />
    </LociShell>
  );
}
