import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { archive, archiveCheck, archiveChoices } from '../../lib/world4';
import { useReader } from '../../store/useReaderSettings';
import { Button, choiceProps, font, ink, Reveal, serif, u, useReduced } from './ui';
import { worldThemes, type WorldProps, type WorldStep } from './worldKit';

const violet = worldThemes[4].color;
const stepOf = (
  title: string,
  short: string,
  skill: string,
  icon: WorldStep['icon'],
  goal: string,
  minutes = 2,
): WorldStep => ({ title, short, guide: 'memo', skill, icon, goal, minutes });
export const world4Steps: WorldStep[] = [
  stepOf(
    'Bajo las glicinias',
    'El arco',
    'Asociación',
    'library-outline',
    'Relaciona tres objetos con su función para entrar en la biblioteca.',
    1,
  ),
  stepOf(
    'Un plano doblado',
    'El plano',
    'Memoria visual',
    'map-outline',
    'Imagina un recorrido por tres lugares. Después une cada lugar con su símbolo sin mirar el plano.',
  ),
  stepOf(
    'El sonido del patio',
    'La verja',
    'Secuencia',
    'notifications-outline',
    'Reconstruye cuatro acciones aunque el relato empiece por el final.',
  ),
  stepOf(
    'Dos versiones',
    'La placa',
    'Inferencia',
    'reader-outline',
    'Contrasta la placa con el diario de Julián. Resuelve las dos preguntas.',
  ),
  stepOf(
    'El estuche de nogal',
    'El estuche',
    'Recompensa',
    'gift-outline',
    'Abre el estuche para recibir la insignia Llave de tinta.',
    0,
  ),
  stepOf(
    'Cuatro testigos',
    'Testigos',
    'Asociación',
    'people-outline',
    'Relaciona a cada testigo con un objeto. Usa los oficios para recordar los cuatro vínculos.',
  ),
  stepOf(
    'Antes de las nueve',
    'La hora',
    'Cronología',
    'time-outline',
    'Pon en orden cinco sucesos a partir de las horas y las pistas del relojero.',
  ),
  stepOf(
    'La segunda llave',
    'La copia',
    'Evidencia',
    'key-outline',
    'Distingue una posibilidad de una certeza. Resuelve dos desafíos sobre la misma puerta.',
    3,
  ),
  stepOf(
    'La mesa del archivo',
    'El archivo',
    'Memoria de fuentes',
    'documents-outline',
    'Recuerda qué dato procede de cada uno de los cinco documentos.',
    3,
  ),
  stepOf(
    'Con la mesa vacía',
    'Recuerdo',
    'Recuperación',
    'layers-outline',
    'Sin consultar el archivo, recupera tres pistas de capítulos anteriores. Si lo necesitas, puedes volver a practicar esos pasos.',
    3,
  ),
  stepOf(
    'Una carta en el atlas',
    'La carta',
    'Comprensión',
    'mail-open-outline',
    'Reconstruye cinco acciones y encuentra las dos pruebas que aclaran quién usó la llave.',
    3,
  ),
  stepOf(
    'Otra inscripción',
    'La verdad',
    'Síntesis',
    'trophy-outline',
    'Cruza cinco fuentes en tres retos. Elige la inscripción que mejor cuenta la historia.',
    4,
  ),
];

type Chapter = NonNullable<(typeof archive)[number]>;
type Task = Chapter['tasks'][number];

export function World4({ step, onSuccess }: WorldProps) {
  const chapter = archive[step];
  return chapter ? <Reading key={step} chapter={chapter} onSuccess={onSuccess} /> : null;
}

function Reading({ chapter, onSuccess }: { chapter: Chapter; onSuccess: () => void }) {
  const { size, spaced } = useReader();
  const reduced = useReduced();
  const [reading, showReading] = useState(!!chapter.passage);
  const [index, advance] = useState(0);
  const [attempt, retry] = useState(0);
  const saved = useRef(false);
  const last = index === chapter.tasks.length - 1;
  if (reading)
    return (
      <Reveal reduced={reduced} style={styles.stack}>
        <Text
          style={[
            u.body,
            {
              fontFamily: serif,
              fontSize: size,
              lineHeight: Math.round(size * (spaced ? 1.85 : 1.55)),
              letterSpacing: spaced ? 1.15 : 0,
            },
          ]}
        >
          {chapter.passage}
        </Text>
        <View style={u.row}>
          <Ionicons name="eye-off-outline" color={violet} size={19} />
          <Text style={[u.note, { flex: 1 }]}>
            El texto se ocultará al empezar. Lee a tu ritmo.
          </Text>
        </View>
        <Button label="Empezar el reto" run={() => showReading(false)} />
      </Reveal>
    );
  return (
    <Puzzle
      key={index + '-' + attempt}
      task={chapter.tasks[index]}
      counter={'Reto ' + (index + 1) + ' de ' + chapter.tasks.length}
      closing={last ? chapter.closing : undefined}
      replay={() => {
        retry(attempt + 1);
        // Re-reading after a mistake gives a new attempt at the current question.
        showReading(!!chapter.passage);
      }}
      next={() => {
        if (!last) {
          advance(index + 1);
          return;
        }
        if (!saved.current) {
          saved.current = true;
          onSuccess();
        }
      }}
    />
  );
}

function Puzzle({
  task,
  counter,
  closing,
  next,
  replay,
}: {
  task: Task;
  counter: string;
  closing?: string;
  next: () => void;
  replay: () => void;
}) {
  const reduced = useReduced();
  const [order] = useState(() => archiveChoices(task));
  const [answers, setAnswers] = useState<number[]>(() =>
    task.kind === 'pair' ? order.map(() => -1) : [],
  );
  const [pending, pick] = useState<{ side: number; id: number } | null>(null);
  const [checked, check] = useState(false);
  const required = task.kind === 'select' ? task.facts.length : order.length;
  const filled = task.kind === 'pair' ? answers.filter((n) => n >= 0).length : answers.length;
  const solved = archiveCheck(task, answers);
  const prompt =
    task.kind === 'pair'
      ? 'Toca una ficha de cada columna. Para deshacer una pareja, toca una de sus fichas.'
      : task.kind === 'order'
        ? 'Toca los hechos en orden. Vuelve a tocar uno para retirarlo.'
        : required === 1
          ? 'Elige una respuesta.'
          : 'Elige ' + required + ' respuestas. Vuelve a tocar una para retirarla.';
  function pair(side: number, id: number) {
    // Answers map the left-hand card id to the id of the card on its right.
    const left = side === 0 ? id : answers.indexOf(id);
    if (left >= 0 && answers[left] >= 0) {
      const adjusted = answers.slice();
      adjusted[left] = -1;
      setAnswers(adjusted);
      pick(null);
    } else if (!pending || pending.side === side) {
      pick(pending?.id === id ? null : { side, id });
    } else {
      const changed = answers.slice();
      changed[side === 0 ? id : pending.id] = side === 0 ? pending.id : id;
      setAnswers(changed);
      pick(null);
    }
  }
  function toggle(id: number) {
    if (answers.includes(id)) setAnswers(answers.filter((x) => x !== id));
    else if (required === 1) setAnswers([id]);
    else if (answers.length < required) setAnswers([...answers, id]);
  }
  return (
    <Reveal reduced={reduced} style={styles.stack}>
      <View style={u.between}>
        <Text style={[u.label, { color: violet }]}>{counter}</Text>
        <Text accessibilityLiveRegion="polite" style={u.note}>
          {filled} de {required}{' '}
          {task.kind === 'pair'
            ? 'pares'
            : task.kind === 'order'
              ? 'hechos'
              : required === 1
                ? 'respuesta'
                : 'respuestas'}
        </Text>
      </View>
      <Text accessibilityRole="header" style={u.h2}>
        {task.ask}
      </Text>
      {!checked && <Text style={u.note}>{prompt}</Text>}
      {task.kind === 'pair' ? (
        <View style={{ flexDirection: 'row', gap: 9 }}>
          {[0, 1].map((side) => (
            <View key={side} style={{ flex: 1, gap: 9 }}>
              {order.map((placement, row) => {
                const id = side === 0 ? row : placement;
                const owner = side === 0 ? id : answers.indexOf(id);
                const paired = owner >= 0 && answers[owner] >= 0;
                const active = pending?.side === side && pending.id === id;
                const label = task.pairs[id][side];
                const bad = checked && answers[owner] !== owner;
                return (
                  <Pressable
                    key={id}
                    {...choiceProps(active || paired, true)}
                    disabled={checked}
                    accessibilityLabel={
                      label +
                      (paired ? ', pareja ' + (owner + 1) : '') +
                      (bad ? ', incorrecta' : '')
                    }
                    onPress={() => pair(side, id)}
                    style={({ pressed }) => [
                      styles.tile,
                      { flexGrow: 1 },
                      paired && styles.joined,
                      pressed && styles.joined,
                      active && styles.current,
                      bad && styles.wrong,
                    ]}
                  >
                    {paired && (
                      <Text style={[styles.tag, bad && { color: '#943D28' }]}>
                        {bad ? '× ' : ''}
                        {owner + 1}
                      </Text>
                    )}
                    <Text style={[styles.word, active && { color: '#fff' }]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          {order.map((id) => {
            const rank = answers.indexOf(id);
            const chosen = rank >= 0;
            const bad = checked && chosen && (task.kind === 'order' ? rank !== id : id >= required);
            const label =
              task.kind === 'order' ? task.items[id] : [...task.facts, ...task.distractors][id];
            return (
              <Pressable
                key={id}
                {...choiceProps(chosen, required > 1)}
                disabled={checked}
                accessibilityLabel={
                  label +
                  (task.kind === 'order' && chosen ? ', posición ' + (rank + 1) : '') +
                  (bad ? ', incorrecto' : '')
                }
                onPress={() => toggle(id)}
                style={({ pressed }) => [
                  styles.option,
                  (chosen || pressed) && styles.joined,
                  bad && styles.wrong,
                ]}
              >
                {task.kind === 'order' && chosen ? (
                  <Text style={[styles.tag, { width: 22 }]}>{rank + 1}</Text>
                ) : (
                  <Ionicons
                    name={chosen ? 'checkmark-circle' : 'ellipse-outline'}
                    color={violet}
                    size={22}
                  />
                )}
                <Text style={[u.body, { flex: 1 }]}>{label}</Text>
                {bad && <Ionicons name="close-circle" color="#943D28" size={21} />}
              </Pressable>
            );
          })}
        </View>
      )}
      {checked ? (
        <Reveal reduced={reduced} style={styles.stack}>
          <View
            style={[
              u.card,
              { gap: 7, padding: 14, backgroundColor: solved ? '#F3ECF9' : '#FFF3E6' },
            ]}
          >
            <Text
              accessibilityLiveRegion="polite"
              style={[u.body, { fontFamily: font.bodyBold, color: solved ? violet : '#943D28' }]}
            >
              {solved ? 'Bien conectado' : 'Revisa las fichas marcadas'}
            </Text>
            <Text style={u.body}>{task.why}</Text>
          </View>
          {solved && !!closing && (
            <Text style={[u.body, { fontFamily: serif, fontSize: 19, lineHeight: 28 }]}>
              {closing}
            </Text>
          )}
          <Button
            label={solved ? (closing ? 'Completar paso' : 'Siguiente reto') : 'Volver a intentar'}
            icon={solved ? 'arrow-forward' : 'refresh'}
            run={solved ? next : replay}
          />
        </Reveal>
      ) : (
        <Button
          label="Comprobar"
          disabled={filled !== required}
          run={() => check(true)}
          icon="checkmark"
        />
      )}
    </Reveal>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  tile: {
    paddingVertical: 8,
    paddingHorizontal: 6,
    minHeight: 72,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFCF5',
    borderWidth: 1.5,
    borderColor: '#CABCD1',
    gap: 3,
  },
  option: {
    ...u.row,
    minHeight: 54,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#D8CFE0',
    backgroundColor: '#FFFEFA',
  },
  tag: { fontFamily: font.bodyBold, color: violet, fontSize: 15, textAlign: 'center' },
  word: { fontFamily: serif, fontSize: 16, lineHeight: 21, color: ink, textAlign: 'center' },
  joined: { backgroundColor: '#EFE4F5', borderColor: violet },
  current: { backgroundColor: violet, borderColor: violet },
  wrong: { backgroundColor: '#FFF2E9', borderColor: '#A84226' },
});
