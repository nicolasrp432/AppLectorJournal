import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View, type ImageSourcePropType } from 'react-native';
import { Icon as Ionicons } from '../ui/Icon';
import { Button, Link, Reveal, font, ink, u, useReduced, type Icon } from '../quests/ui';
import { useAppearance } from '../quests/useAppearance';
import { SceneImage } from '../loci/SceneImage';
import { ExerciseTopBar } from './ExerciseTopBar';
import { LOCI_OBJECTS } from '../../constants/passages';
import { lociScene, memoryImage } from '../../constants/lociScenes';
import { getLociPresetStory, LOCI_OBJECT_METAS } from '../../constants/lociPresets';
import { useRewardsStore } from '../../store/useRewardsStore';
import { usePrefsStore } from '../../store/usePrefsStore';
import { useLociStore } from '../../store/useLociStore';
import { matchesRecall, scoreToQuality } from '../../lib/loci';
import { shuffled } from '../../lib/warmups';

const ROOM_THEMES = {
  casa: [
    { id: 'entrance', label: 'Entrada',   icon: 'log-in-outline' },
    { id: 'kitchen',  label: 'Cocina',    icon: 'restaurant-outline' },
    { id: 'living',   label: 'Sala',      icon: 'tv-outline' },
    { id: 'bedroom',  label: 'Dormitorio',icon: 'bed-outline' },
    { id: 'office',   label: 'Oficina',   icon: 'desktop-outline' },
    { id: 'bath',     label: 'Baño',      icon: 'water-outline' },
    { id: 'garden',   label: 'Jardín',    icon: 'leaf-outline' },
    { id: 'attic',    label: 'Ático',     icon: 'home-outline' },
  ],
  oficina: [
    { id: 'entrance', label: 'Recepción', icon: 'briefcase-outline' },
    { id: 'kitchen',  label: 'Cafetería', icon: 'cafe-outline' },
    { id: 'living',   label: 'Reuniones', icon: 'people-outline' },
    { id: 'bedroom',  label: 'Relax',     icon: 'happy-outline' },
    { id: 'office',   label: 'Escritorio',icon: 'desktop-outline' },
    { id: 'bath',     label: 'Sanitario', icon: 'water-outline' },
    { id: 'garden',   label: 'Terraza',   icon: 'trail-sign-outline' },
    { id: 'attic',    label: 'Archivo',   icon: 'archive-outline' },
  ],
  naturaleza: [
    { id: 'entrance', label: 'Sendero',   icon: 'walk-outline' },
    { id: 'kitchen',  label: 'Campamento',icon: 'bonfire-outline' },
    { id: 'living',   label: 'El Claro',  icon: 'sunny-outline' },
    { id: 'bedroom',  label: 'Cabaña',    icon: 'home-outline' },
    { id: 'office',   label: 'Mirador',   icon: 'compass-outline' },
    { id: 'bath',     label: 'Cascada',   icon: 'water-outline' },
    { id: 'garden',   label: 'El Lago',   icon: 'boat-outline' },
    { id: 'attic',    label: 'La Cueva',  icon: 'prism-outline' },
  ],
  cuerpo: [
    { id: 'head',     label: 'Cabeza',    icon: 'person-outline' },
    { id: 'eyes',     label: 'Ojos',      icon: 'eye-outline' },
    { id: 'mouth',    label: 'Boca',      icon: 'happy-outline' },
    { id: 'shoulders',label: 'Hombros',   icon: 'shield-outline' },
    { id: 'chest',    label: 'Pecho',     icon: 'heart-outline' },
    { id: 'hands',    label: 'Manos',     icon: 'hand-left-outline' },
    { id: 'knees',    label: 'Rodillas',  icon: 'walk-outline' },
    { id: 'feet',     label: 'Pies',      icon: 'foot-outline' },
  ],
  mano: [
    { id: 'thumb',    label: 'Pulgar',    icon: 'thumbs-up-outline' },
    { id: 'index',    label: 'Índice',    icon: 'hand-left-outline' },
    { id: 'middle',   label: 'Medio',     icon: 'finger-print-outline' },
    { id: 'ring',     label: 'Anular',    icon: 'star-outline' },
    { id: 'pinky',    label: 'Meñique',   icon: 'sparkles-outline' },
  ],
};

interface Props {
  count?: number;
  palaceId?: string;
  practiceOnly?: boolean;
  /**
   * Modo de recuerdo:
   * - 'recognition' (niveles bajos): se da el objeto y el usuario toca la
   *   habitación donde lo colocó.
   * - 'free' (niveles medios): se recorre la ruta en orden y el usuario recuerda
   *   QUÉ objeto puso en cada sitio eligiéndolo de un banco barajado.
   * - 'ordered' (niveles altos): igual que 'free' pero como recorrido ordenado
   *   completo sin pistas; alimenta el repaso espaciado.
   */
  recallMode?: 'recognition' | 'free' | 'ordered';
  /**
   * Recuerdo demorado: intercala una breve tarea distractora entre el estudio y
   * el recuerdo para impedir el repaso mental inmediato (nivel alto). El
   * resultado programa el repaso espaciado SM-2 del palacio.
   */
  delayed?: boolean;
  onFinish: (result: { correct: number; total: number; time: number; assisted: boolean }) => void;
  onQuit: () => void;
}

type Place = { id: string; label: string; word: string; story: string; icon: Icon; image?: ImageSourcePropType };

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

const GOOD = { back: '#E2F2E3', line: '#1F7A4D' };
const BAD = { back: '#FBE7E1', line: '#A6402F' };

function buildRoute(palaceId: string | undefined, count: number): Place[] {
  const palace = palaceId ? useLociStore.getState().getPalace(palaceId) : undefined;
  if (palace?.memories.length) {
    const rooms = ROOM_THEMES[palace.theme as keyof typeof ROOM_THEMES] ?? ROOM_THEMES.casa;
    return palace.memories.map((m, i) => ({
      // El id sale de la posición: un palacio propio puede tener más lugares que
      // la plantilla, o repetir nombres.
      id: String(i),
      label: m.room,
      word: m.item,
      story: m.story,
      icon: (rooms.find((r) => r.label.toLowerCase() === m.room.toLowerCase())?.icon ?? 'location-outline') as Icon,
      image: memoryImage(m),
    }));
  }
  const theme = usePrefsStore.getState().prefs.loci_palace || 'casa';
  const rooms = ROOM_THEMES[theme as keyof typeof ROOM_THEMES] ?? ROOM_THEMES.casa;
  return rooms.slice(0, Math.min(8, Math.max(3, count))).map((r, i) => {
    const word = LOCI_OBJECTS[i];
    const meta = LOCI_OBJECT_METAS[word.toLowerCase()] || LOCI_OBJECT_METAS.llave;
    return {
      id: String(i),
      label: r.label,
      word,
      story: getLociPresetStory(theme, r.label, word),
      icon: r.icon as Icon,
      // Los temas sin escena propia conservan la foto del objeto.
      image: lociScene(`${theme}_${r.id}_${word}`) ?? { uri: meta.imageUrl },
    };
  });
}

export function LociExercise({ count = 5, palaceId, practiceOnly = false, recallMode = 'recognition', delayed = false, onFinish, onQuit }: Props) {
  const { accent, paper, tint } = useAppearance();
  const reduced = useReduced();
  const reviewPalace = useLociStore((s) => s.reviewPalace);
  const [route] = useState(() => buildRoute(palaceId, count));
  // Banco de objetos barajado para el recuerdo libre (se construye una vez).
  const [bank] = useState(() => shuffled(route.length).map((i) => route[i].word));

  const [phase, setPhase] = useState<'learn' | 'distractor' | 'recall'>('learn');
  const [learnIdx, setLearnIdx] = useState(0);
  const [recallIdx, setRecallIdx] = useState(0);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const startTime = useRef(Date.now());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const { owned, consume } = useRewardsStore();
  const hasHint = practiceOnly || owned.includes('pw-hint');
  const usedHint = useRef(false);
  const [hintActive, setHintActive] = useState(false);

  const advance = (correct: boolean) => {
    const results = [...answers, correct];
    setAnswers(results);
    setPicked(null);
    setHintActive(false);
    if (recallIdx + 1 < route.length) {
      setRecallIdx((i) => i + 1);
      return;
    }
    const right = results.filter(Boolean).length;
    // Programa el repaso espaciado del palacio (solo palacios reales del
    // usuario; reviewPalace ignora los de ejemplo).
    if (palaceId && !practiceOnly && !usedHint.current) {
      void reviewPalace(palaceId, scoreToQuality(right / route.length));
    }
    onFinish({ correct: right, total: route.length, assisted: usedHint.current, time: (Date.now() - startTime.current) / 1000 });
  };

  const answer = (value: string, correct: boolean) => {
    if (picked !== null) return;
    setPicked(value);
    timer.current = setTimeout(() => advance(correct), 1100);
  };

  if (phase === 'distractor') {
    return (
      <View style={{ flex: 1, backgroundColor: paper }}>
        <ExerciseTopBar progress={1} accent={accent} onQuit={onQuit} title="Pausa" />
        <DistractorPhase onDone={() => setPhase('recall')} />
      </View>
    );
  }

  const learning = phase === 'learn';
  const at = learning ? learnIdx : recallIdx;
  const place = route[at];
  const last = learnIdx + 1 >= route.length;

  return (
    <View style={{ flex: 1, backgroundColor: paper }}>
      <ExerciseTopBar
        progress={learning ? (learnIdx + 1) / route.length : recallIdx / route.length}
        accent={accent}
        onQuit={onQuit}
        title={learning ? 'Aprende' : 'Recuerda'}
      />
      {/* El botón de avanzar queda siempre a la vista, también en móviles bajos. */}
      <ScrollView
        key={`${phase}-${at}`}
        style={{ flex: 1 }}
        contentContainerStyle={{ width: '100%', maxWidth: 600, alignSelf: 'center', padding: 20, paddingBottom: 32 }}
      >
        <Reveal reduced={reduced} style={{ gap: 16 }}>
          {learning ? (
            <>
              <View style={[u.card, { padding: 0, gap: 0, overflow: 'hidden' }]}>
                <SceneImage source={place.image} label={place.story} />
                <View style={{ padding: 18, gap: 6 }}>
                  <Text style={u.label}>{at + 1} de {route.length} · {place.label}</Text>
                  <Text accessibilityRole="header" style={u.h2}>{capital(place.word)}</Text>
                  {!!place.story && <Text style={u.body}>{place.story}</Text>}
                </View>
              </View>
              <Text style={u.note}>Sin prisa. Avanza cuando puedas ver la escena con los ojos cerrados.</Text>
            </>
          ) : recallMode === 'recognition' ? (
            <>
              <View style={{ gap: 4 }}>
                <Text style={u.label}>{at + 1} de {route.length}</Text>
                <Text accessibilityRole="header" style={u.h2}>¿Dónde está «{place.word}»?</Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {route.map((r) => (
                  <Option
                    key={r.id}
                    label={r.label}
                    icon={r.icon}
                    state={picked === null ? (hintActive && r.id === place.id ? 'hint' : 'idle')
                      : r.id === place.id ? 'right' : r.id === picked ? 'wrong' : 'idle'}
                    disabled={picked !== null}
                    run={() => answer(r.id, r.id === place.id)}
                  />
                ))}
              </View>
              {hasHint && !hintActive && picked === null && (
                <Link
                  icon="bulb-outline"
                  label={practiceOnly ? 'Ver una pista' : 'Usar una pista. Este intento no tendrá nota'}
                  run={() => {
                    if (!practiceOnly) consume('pw-hint');
                    usedHint.current = true;
                    setHintActive(true);
                  }}
                />
              )}
            </>
          ) : (
            <>
              <View style={[u.card, u.row, { backgroundColor: tint, borderWidth: 0, gap: 14 }]}>
                <Ionicons name={place.icon} size={28} color={accent} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={u.label}>{at + 1} de {route.length} · {place.label}</Text>
                  <Text accessibilityRole="header" style={u.h2}>¿Qué colocaste aquí?</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {bank.map((word, i) => {
                  const right = matchesRecall(word, place.word);
                  return (
                    <Option
                      key={`${word}_${i}`}
                      label={capital(word)}
                      state={picked === null ? 'idle' : right ? 'right' : word === picked ? 'wrong' : 'idle'}
                      disabled={picked !== null}
                      run={() => answer(word, right)}
                    />
                  );
                })}
              </View>
            </>
          )}
        </Reveal>
      </ScrollView>

      {learning && (
        <View style={{ width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 12 }}>
          <Button
            label={last ? 'Empezar a recordar' : 'Siguiente'}
            run={() => (last ? setPhase(delayed ? 'distractor' : 'recall') : setLearnIdx((i) => i + 1))}
          />
        </View>
      )}
    </View>
  );
}

function Option({ label, icon, state, disabled, run }: {
  label: string;
  icon?: Icon;
  state: 'idle' | 'hint' | 'right' | 'wrong';
  disabled: boolean;
  run: () => void;
}) {
  const { accent, tint } = useAppearance();
  const mark = state === 'right' ? GOOD : state === 'wrong' ? BAD : undefined;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label + (state === 'right' ? ', correcto' : state === 'wrong' ? ', incorrecto' : '')}
      disabled={disabled}
      onPress={run}
      style={({ pressed }) => ({
        flexGrow: 1, flexBasis: '45%', minHeight: 64, paddingHorizontal: 14, paddingVertical: 12,
        flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 18, borderWidth: 1.5,
        borderColor: mark?.line ?? (state === 'hint' ? accent : '#163C3020'),
        backgroundColor: mark?.back ?? (state === 'hint' || pressed ? tint : 'white'),
      })}
    >
      {icon && <Ionicons name={icon} size={20} color={mark?.line ?? accent} />}
      <Text style={{ flex: 1, fontFamily: font.bodyBold, fontSize: 16, lineHeight: 22, color: ink }}>{label}</Text>
      {mark && <Ionicons name={state === 'right' ? 'checkmark-circle' : 'close-circle'} size={20} color={mark.line} />}
    </Pressable>
  );
}

// Tarea distractora del recuerdo demorado: ocupa la memoria de trabajo durante
// ~20 s (tocar números desordenados en orden ascendente) para que el usuario no
// pueda repasar mentalmente el palacio justo antes de recordarlo. Termina al
// completar la secuencia o al agotarse el tiempo.
const DISTRACTOR_SECONDS = 20;
const DISTRACTOR_COUNT = 9;

function DistractorPhase({ onDone }: { onDone: () => void }) {
  const { accent, tint } = useAppearance();
  const [numbers] = useState(() => shuffled(DISTRACTOR_COUNT).map((i) => i + 1));
  const [next, setNext] = useState(1);
  const [left, setLeft] = useState(DISTRACTOR_SECONDS);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  const over = left === 0 || next > DISTRACTOR_COUNT;
  useEffect(() => {
    if (over) done.current();
  }, [over]);

  return (
    <ScrollView contentContainerStyle={{ width: '100%', maxWidth: 420, alignSelf: 'center', padding: 20, gap: 18 }}>
      <View style={{ gap: 6 }}>
        <Text style={u.label}>Quedan {left} s</Text>
        <Text accessibilityRole="header" style={u.h2}>Toca los números en orden</Text>
        <Text style={u.body}>No repases el palacio. Lo difícil es recordarlo después de una pausa.</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {numbers.map((n) => {
          const tapped = n < next;
          return (
            <Pressable
              key={n}
              accessibilityRole="button"
              disabled={tapped}
              onPress={() => { if (n === next) setNext(n + 1); }}
              style={({ pressed }) => ({
                flexGrow: 1, flexBasis: '30%', minHeight: 76, borderRadius: 18, borderWidth: 1,
                borderColor: '#163C3020', alignItems: 'center', justifyContent: 'center',
                backgroundColor: tapped || pressed ? tint : 'white',
              })}
            >
              <Text style={{ fontFamily: font.bodyBold, fontSize: 24, color: tapped ? accent : ink, opacity: tapped ? 0.45 : 1 }}>{n}</Text>
            </Pressable>
          );
        })}
      </View>
      <Link label="Saltar al recuerdo" icon="arrow-forward" run={() => setNext(DISTRACTOR_COUNT + 1)} />
    </ScrollView>
  );
}
