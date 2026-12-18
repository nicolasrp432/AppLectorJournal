import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, AppState, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { rail, railDelay, railOrder, railCorrect, type Passage } from '../../lib/world2';
import { useReader } from '../../store/useReaderSettings';
import {
  Button,
  choiceProps,
  font,
  ink,
  Link,
  Meter,
  Reveal,
  serif,
  u,
  useReduced,
  type Icon,
} from './ui';
import type { WorldStep, WorldProps } from './worldKit';

const copper = '#953D17';
export const world2Steps: WorldStep[] = Array.from({ length: 12 }, (_, i): WorldStep => {
  const step = i + 1;
  const chapter = rail[step];
  if (!chapter)
    return {
      title: 'El cofre del vagón',
      short: 'Abrir cofre',
      guide: 'joy',
      icon: 'gift-outline',
      skill: 'Recompensa',
      goal: 'Abre el cofre del vagón y recoge la insignia Billete de cobre.',
      minutes: 0,
    };
  return {
    title: chapter.title,
    short: chapter.short,
    guide: 'swift',
    icon:
      step === 12
        ? 'trophy-outline'
        : chapter.questions[0].order
          ? 'reorder-three-outline'
          : step === 1
            ? 'train-outline'
            : 'musical-notes-outline',
    skill:
      step < 3
        ? 'Ritmo'
        : step < 7
          ? 'Lectura por bloques'
          : step < 10
            ? 'Comprensión'
            : 'Inferencia',
    goal: chapter.goal,
    minutes: chapter.questions.length,
  };
});

// Fade the marker independently so the text stays still and readable at high speeds.
function Highlight({
  active,
  reduced,
  children,
}: {
  active: boolean;
  reduced: boolean;
  children: React.ReactNode;
}) {
  const alpha = useRef(new Animated.Value(active ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) {
      alpha.setValue(active ? 1 : 0);
      return;
    }
    const motion = Animated.timing(alpha, {
      toValue: active ? 1 : 0,
      duration: 90,
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    });
    motion.start();
    return () => motion.stop();
  }, [active, reduced, alpha]);
  return (
    <View style={{ maxWidth: '100%' }}>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: 7, backgroundColor: '#FFDA9D', opacity: alpha },
        ]}
      />
      {children}
    </View>
  );
}
function Control({
  icon,
  label,
  action,
  disabled = false,
  filled = false,
}: {
  icon: Icon;
  label: string;
  action: () => void;
  disabled?: boolean;
  filled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={action}
      style={({ pressed }) => ({
        height: 48,
        width: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: filled ? copper : pressed ? '#FFE0BA' : 'transparent',
        opacity: disabled ? 0.37 : pressed ? 0.77 : 1,
      })}
    >
      <Ionicons name={icon} color={filled ? 'white' : copper} size={24} />
    </Pressable>
  );
}

export function World2({ step, onSuccess, paused }: WorldProps) {
  const chapter = rail[step];
  return chapter ? (
    <Train key={step} chapter={chapter} onSuccess={onSuccess} paused={paused} />
  ) : null;
}

function Train({
  chapter,
  onSuccess,
  paused,
}: {
  chapter: Passage;
  onSuccess: () => void;
  paused?: boolean;
}) {
  const reader = useReader();
  const reduced = useReduced();
  const [pace, setPace] = useState(() => Math.max(80, Math.min(420, reader.pace ?? 180)));
  const [pos, move] = useState(0);
  const [playing, play] = useState(false);
  const [round, next] = useState(0);
  const [answers, select] = useState<number[]>([]);
  const [checked, check] = useState(false);
  const [orders, shuffle] = useState(() => chapter.questions.map((q) => railOrder(q)));
  const saved = useRef(false);
  const blocks = chapter.text.split('/').map((s) => s.trim());
  const block = blocks[pos];
  const reading = pos < blocks.length;
  const q = chapter.questions[round];
  const right = railCorrect(q, answers);
  const last = round === chapter.questions.length - 1;
  function rewind() {
    play(false);
    move(0);
  }
  function retry() {
    rewind();
    select([]);
    check(false);
    next(0);
    shuffle(chapter.questions.map((item) => railOrder(item)));
    setPace((p) => Math.max(80, p - 20));
  }
  useEffect(() => {
    if (paused) {
      play(false);
      return;
    }
    if (!playing || !block) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') play(false);
    });
    const id = setTimeout(
      () => {
        if (pos + 1 === blocks.length) play(false);
        move(pos + 1);
      },
      railDelay(block, pace),
    );
    return () => {
      clearTimeout(id);
      sub.remove();
    };
  }, [playing, block, pace, pos, blocks.length, paused]);

  if (reading) {
    const groupSize = Math.max(...blocks.map((s) => s.split(' ').length));
    const page = Math.floor(pos / 4) * 4;
    return (
      <View style={{ gap: 14 }}>
        <View style={u.row}>
          <Ionicons name="train-outline" color={copper} size={20} />
          <Meter value={(pos + 1) / blocks.length} />
          <Text style={u.note}>
            {pos + 1} de {blocks.length}
          </Text>
        </View>
        <View
          style={{
            alignItems: 'center',
            gap: 2,
            minHeight: 4 * (Math.round(reader.size * 1.5) + 8),
          }}
        >
          {blocks.slice(page, page + 4).map((text, i) => {
            const active = page + i === pos;
            return (
              <Highlight key={i} active={active} reduced={reduced}>
                <Text
                  style={{
                    fontFamily: serif,
                    fontSize: reader.size,
                    lineHeight: Math.round(reader.size * 1.5),
                    letterSpacing: reader.spaced ? 1 : 0,
                    textAlign: 'center',
                    paddingHorizontal: 10,
                    paddingVertical: 3,
                    borderRadius: 7,
                    overflow: 'hidden',
                    color: active ? '#522407' : ink,

                    fontWeight: 'normal',
                  }}
                >
                  {text}
                </Text>
              </Highlight>
            );
          })}
        </View>
        <View style={[u.row, { justifyContent: 'center', gap: 2, flexWrap: 'wrap' }]}>
          <Control
            icon="remove"
            label="Más lento"
            disabled={pace <= 80}
            action={() => setPace(Math.max(80, pace - 20))}
          />
          <Text
            accessibilityLiveRegion="polite"
            style={[u.body, { fontFamily: font.bodyBold, color: copper }]}
          >
            {pace} ppm
          </Text>
          <Control
            icon="add"
            label="Más rápido"
            disabled={pace >= 420}
            action={() => setPace(Math.min(420, pace + 20))}
          />
          <Control
            icon={playing ? 'pause' : 'play'}
            label={playing ? 'Pausar lectura' : pos ? 'Reanudar lectura' : 'Iniciar lectura'}
            filled
            action={() => play(!playing)}
          />
          <Control icon="refresh" label="Volver al principio" action={rewind} />
        </View>
        <Text style={[u.note, { textAlign: 'center' }]}>
          {playing
            ? 'Pausa cuando lo necesites.'
            : pos
              ? 'Lectura en pausa. Pulsa ▶ para seguir.'
              : 'Pulsa ▶ para seguir la guía.'}{' '}
          Bloques de hasta {groupSize} palabras con pausas en las comas y los puntos.
        </Text>
      </View>
    );
  }
  function advance() {
    if (!checked) {
      check(true);
      return;
    }
    if (!right) {
      retry();
      return;
    }
    if (last) {
      if (!saved.current) {
        saved.current = true;
        onSuccess();
      }
      return;
    }
    next(round + 1);
    check(false);
    select([]);
  }
  return (
    <Reveal key={round} reduced={reduced} style={{ gap: 12 }}>
      <Text style={[u.label, { color: copper }]}>
        Reto {round + 1} de {chapter.questions.length}
      </Text>
      <Text accessibilityLiveRegion="polite" accessibilityRole="header" style={u.h2}>
        {q.prompt}
      </Text>
      {q.order && !checked && (
        <Text style={u.note}>Toca cada acción en orden. Tócala de nuevo para quitarla.</Text>
      )}
      {!checked &&
        orders[round].map((id, i) => {
          const rank = answers.indexOf(id);
          const chosen = rank >= 0;
          return (
            <Pressable
              key={id}
              {...choiceProps(chosen, !!q.order)}
              onPress={() =>
                select(
                  !q.order ? [id] : chosen ? answers.filter((a) => a !== id) : [...answers, id],
                )
              }
              style={({ pressed }) => [
                u.row,
                {
                  minHeight: 54,
                  borderWidth: 1,
                  borderRadius: 14,
                  borderColor: chosen ? copper : '#D7D1C4',
                  padding: 12,
                  backgroundColor: pressed || chosen ? '#FFE7CC' : '#FFFEFA',
                },
              ]}
            >
              <Text style={[u.body, { color: copper, fontFamily: font.bodyBold, width: 20 }]}>
                {q.order ? (chosen ? rank + 1 : '○') : String.fromCharCode(65 + i)}
              </Text>
              <Text style={[u.body, { flex: 1 }]}>{q.options[id]}</Text>
            </Pressable>
          );
        })}
      {checked && (
        <Reveal reduced={reduced} style={{ gap: 8 }}>
          <Text
            accessibilityLiveRegion="polite"
            style={[u.body, { color: right ? ink : copper, fontFamily: font.bodyBold }]}
          >
            {right ? 'Bien visto' : 'Vuelve a leer con algo más de calma'}
          </Text>
          <Text style={u.body}>{q.why}</Text>
          {!right && (
            <Text style={u.note}>
              Tu respuesta · {answers.map((id) => q.options[id]).join(' → ')}
            </Text>
          )}
        </Reveal>
      )}
      <Button
        disabled={!checked && answers.length !== (q.order ? q.options.length : 1)}
        run={advance}
        label={
          !checked ? 'Comprobar' : !right ? 'Releer' : last ? 'Completar paso' : 'Siguiente reto'
        }
      />
      {!checked && <Link label="Leer otra vez" icon="refresh" run={rewind} />}
    </Reveal>
  );
}
