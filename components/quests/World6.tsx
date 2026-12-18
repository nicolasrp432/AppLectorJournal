import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { files, shuffled, solved } from '../../lib/world6';
import { useReader } from '../../store/useReaderSettings';
import { Coach } from './Coach';
import { Button, choiceProps, font, ink, Link, Reveal, serif, u, useReduced } from './ui';
import { worldThemes, type WorldStep, type WorldProps } from './worldKit';

const blue = worldThemes[6].color;
function stage(
  title: string,
  short: string,
  icon: WorldStep['icon'],
  skill: string,
  goal: string,
  minutes = 2,
): WorldStep {
  return { title, short, guide: 'boss', icon, skill, goal, minutes };
}
export const world6Steps: WorldStep[] = [
  stage(
    'Dos destellos',
    'La cúpula',
    'telescope-outline',
    'Secuencia',
    'Sube con Leire al observatorio. Sigue las pistas temporales y ordena tres acciones.',
  ),
  stage(
    'Un testigo sin voz',
    'El testigo',
    'videocam-outline',
    'Evidencia',
    'Separa lo que la cámara puede captar de lo que Leire sospecha.',
  ),
  stage(
    'Tres miradas',
    'Las cámaras',
    'eye-outline',
    'Memoria',
    'Relaciona cada cámara con su función. Responde a dos preguntas sin consultar la nota.',
  ),
  stage(
    'Un reloj rebelde',
    'El desfase',
    'time-outline',
    'Contraste',
    'Sincroniza dos fuentes y comprueba qué ocurrió realmente.',
    3,
  ),
  stage(
    'El cofre de la cúpula',
    'Abrir cofre',
    'gift-outline',
    'Recompensa',
    'Recoge tu insignia Estrella polar por contrastar las primeras pistas.',
    0,
  ),
  stage(
    'La noche sin red',
    'El apagón',
    'flash-outline',
    'Cronología',
    'Combina dos registros para situar las luces en la noche del apagón.',
    3,
  ),
  stage(
    'El código del relevo',
    'El código',
    'radio-outline',
    'Recuerdo activo',
    'Memoriza la clave y decide cómo responder sin consultar la placa.',
    3,
  ),
  stage(
    'El botón y la luz',
    'La consola',
    'toggle-outline',
    'Lectura crítica',
    'Clasifica tres afirmaciones según lo que permiten concluir las fuentes.',
    3,
  ),
  stage(
    'A ambos lados',
    'La prueba',
    'flask-outline',
    'Hipótesis',
    'Diseña una prueba para distinguir dos posibles explicaciones.',
    3,
  ),
  stage(
    'Una línea en la nieve',
    'La placa',
    'compass-outline',
    'Memoria espacial',
    'Imagina la escena y reconstruye de memoria cómo cambió la luz.',
    3,
  ),
  stage(
    'El eco del valle',
    'El boletín',
    'newspaper-outline',
    'Fuentes',
    'Sigue el origen de una noticia y decide si su titular se sostiene.',
    4,
  ),
  stage(
    'Te toca mirar',
    'El relevo',
    'sparkles-outline',
    'Síntesis',
    'Deja el informe del relevo. Recupera los hechos, ordénalos y elige una conclusión prudente sin volver a mirar.',
    4,
  ),
];

export function World6(props: WorldProps) {
  const dossier = files[props.step];
  if (!dossier) return null;
  return (
    <Investigation
      key={props.step}
      dossier={dossier}
      onSuccess={props.onSuccess}
      step={props.step}
    />
  );
}
function Investigation({
  dossier,
  step,
  onSuccess,
}: WorldProps & { dossier: NonNullable<(typeof files)[number]> }) {
  const { size, spaced } = useReader();
  const reduced = useReduced();
  const [reading, read] = useState(!!dossier.memory);
  const [page, go] = useState(0);
  const [answer, set] = useState<number[]>([]);
  const [status, mark] = useState<'ready' | 'correct' | 'retry'>('ready');
  const [order, reorder] = useState(() => shuffled(dossier.tasks[0]));
  const done = useRef(false);
  const challenge = dossier.tasks[page];
  const multi = challenge.key.length > 1;
  const last = page === dossier.tasks.length - 1;
  const checked = status !== 'ready';
  const correct = status === 'correct';

  function toggle(id: number) {
    if (checked) return;
    set((prev) => {
      if (prev.includes(id)) return prev.filter((n) => n !== id);
      if (!multi) return [id];
      return prev.length < challenge.key.length ? [...prev, id] : prev;
    });
  }
  function next(target: number) {
    reorder(shuffled(dossier.tasks[target]));
    set([]);
    mark('ready');
    go(target);
  }
  function advance() {
    if (!checked) {
      mark(solved(challenge, answer) ? 'correct' : 'retry');
    } else if (!correct) {
      next(page);
    } else if (!last) {
      next(page + 1);
    } else if (!done.current) {
      done.current = true;
      onSuccess();
    }
  }
  return (
    <View style={{ gap: 15 }}>
      {(reading || !dossier.memory) && (
        <View style={s.document}>
          {dossier.documents.map(([source, entry]) => (
            <View key={source} style={{ gap: 7 }}>
              <Text style={[u.label, { color: blue }]}>{source}</Text>
              <Text
                style={[
                  u.body,
                  {
                    fontFamily: serif,
                    fontSize: size,
                    lineHeight: Math.round(size * (spaced ? 1.86 : 1.55)),
                    letterSpacing: spaced ? 1.1 : 0,
                  },
                ]}
              >
                {entry}
              </Text>
            </View>
          ))}
        </View>
      )}
      {reading ? (
        <Button label="Ocultar y responder" icon="eye-off-outline" run={() => read(false)} />
      ) : (
        <Reveal key={page + '-' + status} reduced={reduced} style={{ gap: 12 }}>
          <View style={u.between}>
            <Text style={[u.label, { color: blue }]}>
              {dossier.memory ? 'De memoria' : 'Investigación'} · {page + 1} de{' '}
              {dossier.tasks.length}
            </Text>
            <View style={[u.row, { gap: 4 }]}>
              {dossier.tasks.map((t, i) => (
                <Ionicons
                  key={t.prompt}
                  size={16}
                  color={i < page || (i === page && correct) ? '#A66302' : blue}
                  name={i < page || (i === page && correct) ? 'star' : 'star-outline'}
                />
              ))}
            </View>
          </View>
          <Text
            accessibilityRole="header"
            accessibilityLiveRegion="polite"
            style={[u.h2, { fontSize: 22, lineHeight: 27 }]}
          >
            {challenge.prompt}
          </Text>
          {checked ? (
            <>
              <Text style={[u.label, { color: correct ? blue : '#A64622' }]}>
                {correct
                  ? last && step === 12
                    ? 'Relevo completado'
                    : 'Bien observado'
                  : 'Revisa tu respuesta'}
              </Text>
              <Text style={[u.body, { fontFamily: font.body }]}>
                {answer.map((i) => challenge.options[i]).join(challenge.ordered ? ' → ' : ' · ')}
              </Text>
              <Coach
                name="boss"
                mood={correct ? 'success' : 'retry'}
                message={correct ? challenge.reason : challenge.tip}
              />
            </>
          ) : (
            <>
              {multi && (
                <Text style={u.note}>
                  {challenge.ordered
                    ? 'Toca en orden.'
                    : 'Selecciona ' + challenge.key.length + '.'}{' '}
                  Toca otra vez para quitar. · {answer.length}/{challenge.key.length}
                </Text>
              )}
              {order.map((i) => {
                const rank = answer.indexOf(i);
                const active = rank >= 0;
                const full = multi && !active && answer.length === challenge.key.length;
                return (
                  <Pressable
                    key={i}
                    {...choiceProps(active, multi)}
                    accessibilityLabel={
                      (active && challenge.ordered ? 'Posición ' + (rank + 1) + '. ' : '') +
                      challenge.options[i]
                    }
                    onPress={() => toggle(i)}
                    disabled={full}
                    style={({ pressed }) => [
                      u.row,
                      s.option,
                      {
                        borderColor: active ? blue : '#CACFDD',
                        backgroundColor: active ? '#E7ECFA' : '#FFFEF9',
                        opacity: pressed ? 0.76 : full ? 0.62 : 1,
                      },
                    ]}
                  >
                    <View style={[s.marker, { backgroundColor: active ? blue : '#EDF0F7' }]}>
                      {challenge.ordered ? (
                        <Text style={{ color: active ? 'white' : blue, fontFamily: font.bodyBold }}>
                          {active ? rank + 1 : '·'}
                        </Text>
                      ) : (
                        <Ionicons
                          name={active ? 'checkmark' : 'ellipse-outline'}
                          size={17}
                          color={active ? 'white' : blue}
                        />
                      )}
                    </View>
                    <Text
                      style={[
                        u.body,
                        {
                          flex: 1,
                          color: active ? blue : ink,
                          fontFamily: active ? font.body : font.bodyLight,
                        },
                      ]}
                    >
                      {challenge.options[i]}
                    </Text>
                  </Pressable>
                );
              })}
            </>
          )}
          <Button
            label={
              !checked
                ? 'Comprobar'
                : !correct
                  ? 'Reintentar'
                  : !last
                    ? 'Siguiente pista'
                    : step === 12
                      ? 'Completar el mundo'
                      : 'Completar paso'
            }
            icon={!checked ? 'checkmark' : status === 'retry' ? 'refresh' : 'arrow-forward'}
            disabled={answer.length !== challenge.key.length}
            run={advance}
          />
          {dossier.memory && status === 'retry' && (
            <Link
              label="Releer y empezar el paso"
              icon="book-outline"
              run={() => {
                next(0);
                read(true);
              }}
            />
          )}
        </Reveal>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  document: { backgroundColor: '#F3F4FC', borderRadius: 18, gap: 18, padding: 16 },
  option: { borderRadius: 15, borderWidth: 1, padding: 12, minHeight: 54 },
  marker: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
