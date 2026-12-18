import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { forestCodes, forestReadings, forestSignals, exactCodes } from '../../lib/world3';
import { sequence } from '../../lib/training';
import { shuffled } from '../../lib/warmups';
import { useReader } from '../../store/useReaderSettings';
import { Button, choiceProps, font, ink, Meter, Reveal, serif, u, useReduced } from './ui';
import type { WorldProps, WorldStep } from './worldKit';

const jade = '#106052',
  mist = '#E1F0E9',
  rust = '#953D17';
const label = { ...u.label, color: jade };
const level = (
  title: string,
  short: string,
  skill: string,
  icon: WorldStep['icon'],
  goal: string,
  minutes = 1,
): WorldStep => ({ title, short, guide: 'calm', skill, icon, goal, minutes });
export const world3Steps: WorldStep[] = [
  level(
    'El sendero de los abetos',
    'Del 16 al 1',
    'Schulte inversa',
    'grid-outline',
    'Leire sigue los postes del bosque hasta el puente. Toca del 16 al 1 en orden descendente. Puedes fallar una vez.',
  ),
  level(
    'Señales cruzadas',
    'Señales',
    'Atención selectiva',
    'navigate-outline',
    'Los carteles se contradicen. Sigue solo la flecha central en 4 de 5 cruces.',
  ),
  level(
    'El puesto del guarda',
    'Las marcas',
    'Discriminación visual',
    'search-outline',
    'Leire busca las placas del puente. Selecciona las tres que dicen C-17, sin incluir ninguna más.',
  ),
  level(
    'Una tarde de lluvia',
    'La libreta',
    'Lectura precisa',
    'book-outline',
    'Lee la anotación del puente y fíjate en las excepciones. Acierta las dos preguntas sin consultar el texto.',
    2,
  ),
  level(
    'El cofre del bosque',
    'Abrir cofre',
    'Recompensa',
    'gift-outline',
    'Abre el cofre para recibir la insignia «Hoja de jade».',
    0,
  ),
  level(
    'Las dos orillas',
    'Dos orillas',
    'Schulte alterna',
    'swap-horizontal-outline',
    'Leire revisa los postes de ambas orillas. Alterna los extremos del 1 al 16. Se admite un fallo.',
  ),
  level(
    'Bajo la niebla',
    'La palabra',
    'Interferencia',
    'text-outline',
    'La niebla ha torcido los carteles. Ahora sigue la palabra e ignora las flechas. Acierta 5 de 6.',
  ),
  level(
    'El archivo del río',
    'Dos códigos',
    'Atención dividida',
    'albums-outline',
    'Localiza los cuatro registros con las claves BA-12 o AB-21. Las letras y los números deben coincidir.',
  ),
  level(
    'Cinco segundos',
    'El audio',
    'Contraste de fuentes',
    'headset-outline',
    'Distingue lo que recoge cada registro. Responde bien a las tres preguntas sin volver a mirar.',
    2,
  ),
  level(
    'La pasarela',
    '25 postes',
    'Schulte alterna',
    'grid-outline',
    'La pasarela tiene 25 postes. Alterna los extremos hasta llegar al centro, con un fallo como máximo.',
    2,
  ),
  level(
    'El desvío de la cascada',
    'El desvío',
    'Cambio de regla',
    'shuffle-outline',
    'La regla puede cambiar en cada cruce. Lee qué manda, la palabra o la flecha central, y acierta 7 de 8.',
    2,
  ),
  level(
    'La voz del agua',
    'La prueba',
    'Evaluación de pruebas',
    'trophy-outline',
    'Leire pone a prueba una explicación. Distingue las observaciones de las hipótesis y responde bien a las cuatro preguntas.',
    3,
  ),
];

type Trial = { step: number; finish: (won: boolean, summary: string, tip: string) => void };
function Posts({ step, finish }: Trial) {
  const side = step === 10 ? 5 : 4;
  const order = sequence(side, step === 1 ? 1 : 2);
  const [cells] = useState(() => shuffled(side * side).map((n) => n + 1));
  const [index, advance] = useState(0);
  const [failed, miss] = useState<number>();
  const [errors, count] = useState(0);
  function touch(n: number) {
    if (n !== order[index]) {
      if (errors)
        finish(
          false,
          'Dos fallos en la tabla',
          'Busca el siguiente número antes de tocarlo. La nueva tabla tendrá otra distribución.',
        );
      else {
        miss(n);
        count(1);
      }
      return;
    }
    if (index === order.length - 1)
      finish(
        true,
        order.length + ' postes · ' + (errors ? '1 fallo' : 'sin fallos'),
        step === 1
          ? 'Has llegado al puente. Un golpe metálico resuena entre los árboles.'
          : step === 6
            ? 'Al otro lado hay un cartel medio desprendido. Aún se lee la palabra.'
            : 'El agua ya se oye bajo la pasarela. Queda un último desvío.',
      );
    else {
      advance(index + 1);
      miss(undefined);
    }
  }
  return (
    <View style={{ gap: 10, width: '100%', maxWidth: 360, alignSelf: 'center' }}>
      <View style={u.between}>
        <Text accessibilityLiveRegion="polite" style={{ ...u.h2, color: jade }}>
          Busca el {order[index]}
        </Text>
        <Text style={u.note}>
          {index} de {order.length}
        </Text>
      </View>
      <Text accessibilityLiveRegion="polite" style={[u.note, { color: failed ? rust : jade }]}>
        {failed
          ? 'Ese no era. Sigue con el ' + order[index] + '.'
          : order.slice(index, index + 4).join(' → ') + (index + 4 < order.length ? ' …' : '')}
      </Text>
      {Array.from({ length: side }, (_, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 6 }}>
          {cells.slice(i * side, (i + 1) * side).map((n) => {
            const done = order.indexOf(n) < index;
            return (
              <Pressable
                key={n}
                accessibilityRole="button"
                disabled={done}
                accessibilityState={{ disabled: done }}
                accessibilityLabel={String(n)}
                onPress={() => touch(n)}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: 44,
                  aspectRatio: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 13,
                  borderWidth: 1,
                  borderColor: done ? 'transparent' : failed === n ? rust : '#7FA89C',
                  backgroundColor: done
                    ? mist
                    : pressed
                      ? jade
                      : failed === n
                        ? '#FFE5DC'
                        : '#FFFDF4',
                })}
              >
                {({ pressed }) =>
                  done ? (
                    <Ionicons name="checkmark" size={18} color={jade} />
                  ) : (
                    <Text
                      style={{
                        fontFamily: font.headingBold,
                        fontSize: 21,
                        color: pressed ? 'white' : ink,
                      }}
                    >
                      {n}
                    </Text>
                  )
                }
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
function Signs({ step, finish }: Trial) {
  const [rounds] = useState(() => forestSignals(step));
  const [index, next] = useState(0);
  const [hits, score] = useState(0);
  const [correct, mark] = useState<boolean>();
  const reduced = useReduced();
  const signal = rounds[index];
  const side = (right: boolean) => (right ? 'Derecha' : 'Izquierda');
  function answer(right: boolean) {
    if (correct !== undefined) return;
    mark(right === signal.right);
    if (right === signal.right) score(hits + 1);
  }
  function move() {
    if (index === rounds.length - 1) {
      const won = hits >= rounds.length - 1;
      finish(
        won,
        hits + ' de ' + rounds.length + ' cruces',
        won
          ? step === 2
            ? 'Leire descubre una serie de placas junto al puente.'
            : step === 7
              ? 'Detrás del cartel hay dos fichas, una por cada orilla.'
              : 'El sendero acaba tras la cascada. Allí empieza el experimento de Leire.'
          : 'Primero lee la regla. Después decide qué parte de la señal puedes ignorar.',
      );
    } else {
      next(index + 1);
      mark(undefined);
    }
  }
  return (
    <View style={{ gap: 15 }}>
      <View style={u.row}>
        <Meter value={index / rounds.length} />
        <Text style={u.note}>
          Cruce {index + 1} de {rounds.length}
        </Text>
      </View>
      <Reveal reduced={reduced} key={index} style={{ gap: 15, alignItems: 'center' }}>
        <Text accessibilityLiveRegion="polite" style={[label, { fontSize: 14 }]}>
          Sigue la {signal.rule.toLowerCase()}
        </Text>
        <View
          accessible
          accessibilityLabel={
            'Flechas laterales hacia la ' +
            side(signal.flank) +
            '. Flecha central hacia la ' +
            side(signal.center) +
            (step === 2 ? '' : '. Palabra ' + side(signal.word))
          }
          style={{
            alignSelf: 'stretch',
            alignItems: 'center',
            gap: 10,
            paddingVertical: 20,
            borderRadius: 18,
            backgroundColor: mist,
          }}
        >
          {step !== 2 && <Text style={[u.h2, { color: jade }]}>{side(signal.word)}</Text>}
          <View style={u.row}>
            {[signal.flank, signal.flank, signal.center, signal.flank, signal.flank].map(
              (right, i) => (
                <Ionicons
                  key={i}
                  name={right ? 'arrow-forward' : 'arrow-back'}
                  size={34}
                  color={ink}
                />
              ),
            )}
          </View>
        </View>
      </Reveal>
      {correct === undefined ? (
        <View style={u.row}>
          {[false, true].map((right) => (
            <View key={side(right)} style={{ flex: 1 }}>
              <Button
                label={side(right)}
                icon={right ? 'arrow-forward' : 'arrow-back'}
                secondary
                run={() => answer(right)}
              />
            </View>
          ))}
        </View>
      ) : (
        <>
          <Text accessibilityLiveRegion="polite" style={[u.body, { color: correct ? jade : rust }]}>
            {correct ? 'Bien. ' : 'Fíjate en la regla. '}La {signal.rule.toLowerCase()} indica «
            {side(signal.right).toLowerCase()}».
          </Text>
          <Button
            label={index === rounds.length - 1 ? 'Ver resultado' : 'Siguiente cruce'}
            run={move}
          />
        </>
      )}
    </View>
  );
}

function Codes({ step, finish }: Trial) {
  const [{ targets, labels }] = useState(() => forestCodes(step));
  const [chosen, set] = useState<number[]>([]);
  const total = labels.filter((l) => targets.includes(l)).length;
  const check = () => {
    const won = exactCodes(labels, targets, chosen);
    finish(
      won,
      won ? 'Todas las claves coinciden' : 'Hay una clave distinta',
      won
        ? step === 3
          ? 'Bajo la última placa, Leire encuentra una libreta de campo.'
          : 'Las claves corresponden a dos grabaciones de la misma tarde.'
        : 'Comprueba primero las letras y luego las cifras. Busca ' + targets.join(' o ') + '.',
    );
  };
  return (
    <View style={{ gap: 10 }}>
      <View style={u.between}>
        <Text style={label}>{targets.join('  ·  ')}</Text>
        <Text style={u.note} accessibilityLiveRegion="polite">
          {chosen.length} de {total}
        </Text>
      </View>
      {Array.from({ length: labels.length / 3 }, (_, i) => (
        <View style={u.row} key={i}>
          {labels.slice(3 * i, 3 * i + 3).map((text, j) => {
            const id = i * 3 + j;
            const active = chosen.includes(id);
            return (
              <Pressable
                key={id}
                {...choiceProps(active, true)}
                onPress={() => set(active ? chosen.filter((n) => n !== id) : [...chosen, id])}
                style={({ pressed }) => ({
                  flex: 1,
                  borderRadius: 13,
                  borderWidth: 1,
                  borderColor: active ? jade : '#B6CEC4',
                  backgroundColor: active ? jade : pressed ? mist : 'white',
                  minHeight: 50,
                  alignItems: 'center',
                  justifyContent: 'center',
                })}
              >
                <Text
                  style={{ fontFamily: font.bodyBold, fontSize: 16, color: active ? 'white' : ink }}
                >
                  {text}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
      <Button
        label={chosen.length > total ? 'Retira las que sobran' : 'Comprobar'}
        run={check}
        disabled={chosen.length !== total}
        icon="checkmark"
      />
    </View>
  );
}

function Notes({ step, finish }: Trial) {
  const { text, questions } = forestReadings[step]!;
  const [index, next] = useState(-1);
  const [orders] = useState(() => questions.map(() => shuffled(3)));
  const [selection, pick] = useState<number>();
  const { size, spaced } = useReader();
  const reduced = useReduced();
  const q = questions[index];
  if (index < 0)
    return (
      <View style={{ gap: 16 }}>
        {text.split('\n\n').map((p, i) => (
          <Text
            key={i}
            style={{
              color: ink,
              fontFamily: serif,
              fontSize: size,
              lineHeight: Math.round(size * (spaced ? 1.86 : 1.55)),
              letterSpacing: spaced ? 1.2 : 0,
            }}
          >
            {p}
          </Text>
        ))}
        <Button label="Ya lo leí · Ocultar texto" run={() => next(0)} />
      </View>
    );
  function check() {
    if (selection === undefined) return;
    if (selection !== 0) {
      finish(false, 'Revisa esta pista', q[4]);
      return;
    }
    if (index === questions.length - 1) {
      finish(
        true,
        questions.length + ' respuestas correctas',
        step === 4
          ? 'El segundo golpe depende del agua. Hay algo que investigar en la otra orilla.'
          : step === 9
            ? 'El roce de madera da una pista nueva. Leire decide subir hasta la cascada.'
            : 'La rueda explica el segundo golpe. Leire guarda una última pregunta en la libreta. ¿Qué pasará cuando suba el río?',
      );
    } else {
      pick(undefined);
      next(index + 1);
    }
  }
  return (
    <Reveal reduced={reduced} key={index} style={{ gap: 12 }}>
      <Text style={label}>
        Pregunta {index + 1} de {questions.length}
      </Text>
      <Text accessibilityLiveRegion="polite" style={u.h2}>
        {q[0]}
      </Text>
      {orders[index].map((n) => (
        <Pressable
          key={n}
          {...choiceProps(selection === n)}
          onPress={() => pick(n)}
          style={({ pressed }) => ({
            padding: 14,
            minHeight: 50,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: selection === n ? jade : '#AEC5BC',
            backgroundColor: selection === n ? mist : pressed ? mist : 'white',
          })}
        >
          <Text style={[u.body, selection === n && { fontFamily: font.bodyBold }]}>{q[n + 1]}</Text>
        </Pressable>
      ))}
      <Button label="Comprobar" disabled={selection === undefined} run={check} icon="checkmark" />
    </Reveal>
  );
}
export function World3({ step, onSuccess }: WorldProps) {
  const [result, show] = useState<{ won: boolean; summary: string; tip: string }>();
  const reduced = useReduced();
  const finish: Trial['finish'] = (won, summary, tip) => show({ won, summary, tip });
  if (step === 5 || !world3Steps[step - 1]) return null;
  const Challenge = [1, 6, 10].includes(step)
    ? Posts
    : [2, 7, 11].includes(step)
      ? Signs
      : [3, 8].includes(step)
        ? Codes
        : Notes;
  return result ? (
    <Reveal reduced={reduced} style={{ gap: 14 }}>
      <Text style={[u.h2, { color: result.won ? jade : rust }]} accessibilityLiveRegion="polite">
        {result.summary}
      </Text>
      <Text style={u.body}>{result.tip}</Text>
      <Button
        label={result.won ? 'Completar paso' : 'Volver a intentar'}
        icon={result.won ? 'arrow-forward' : 'refresh'}
        run={() => (result.won ? onSuccess() : show(undefined))}
      />
    </Reveal>
  ) : (
    <Challenge key={step} step={step} finish={finish} />
  );
}
