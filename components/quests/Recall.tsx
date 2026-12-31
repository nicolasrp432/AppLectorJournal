import React, { useState, useRef } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { saveCheck } from '../../store/saveCheck';
import { useReaderSettings } from '../../store/useReaderSettings';
import type { checkups, Check } from '../../lib/adaptive';
import { diagnostics } from '../../lib/training';
import { followUps } from '../../constants/checkups';
import { Button, Link, u } from './ui';
import { Guide } from './Guide';
import { useAppearance } from './useAppearance';
const date = (at: number) =>
  new Date(at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const elapsed = (from: number, to: number) => Math.floor((to - from) / 86400000);
type Probe = NonNullable<ReturnType<typeof checkups>['probe']>;
export function Recall({
  owner,
  probe,
  close,
  training = false,
}: {
  owner: string;
  probe: Probe;
  close: () => void;
  training?: boolean;
}) {
  const { paper, tint, accent } = useAppearance();
  const [chosen, set] = useState<number[]>([]);
  const [failed, fail] = useState(false);
  const saved = useReaderSettings((s) => !s.failed);
  const [result, report] = useState<Check>();
  const lock = useRef(false);
  const questions = followUps[probe.index];
  const i = chosen.length;
  const q = questions[i];
  const scroll = useRef<ScrollView>(null);
  function answer(n: number) {
    if (lock.current || failed || result) return;
    const answers = [...chosen, n];
    if (answers.length === 2) {
      lock.current = true;
      const check = {
        read: probe.at,
        index: probe.index,
        at: Date.now(),
        hits: answers.filter((v, k) => v === questions[k][4]).length,
        skipped: answers.filter((v) => v < 0).length,
      };
      if (!saveCheck(owner, check)) {
        fail(true);
        return;
      }
      report(check);
    }
    set(answers);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <ScrollView
        ref={scroll}
        contentContainerStyle={[
          { alignSelf: 'center', width: '100%', gap: 16, padding: 18, maxWidth: 620 },
        ]}
      >
        <Link label={training ? 'Mi sesión' : 'Mi aprendizaje'} run={close} icon="arrow-back" />
        <Text style={u.label}>
          Después de {elapsed(probe.at, result?.at ?? Date.now())} días · {date(probe.at)}
        </Text>
        <Text style={u.h1}>{diagnostics[probe.index].title}</Text>
        {failed ? (
          <>
            <Text accessibilityRole="alert" style={u.body}>
              Esta comprobación ya no está disponible. Vuelve a tu historial.
            </Text>
            <Button label={training ? 'Ver mi sesión' : 'Ver historial'} run={close} />
          </>
        ) : result ? (
          <>
            <View style={u.row}>
              <Guide name="memo" size={62} mood={result.hits === 2 ? 'success' : 'think'} />
              <Text style={[u.h2, { flex: 1 }]}>{result.hits} de 2 aciertos</Text>
            </View>
            <Text style={u.body}>
              {result.hits === 2
                ? 'Reconociste los dos detalles sin releer.'
                : 'En tu próxima lectura, asocia un dato a un lugar y explícalo al terminar.'}
            </Text>
            {questions.map(([ask, a, b, c, k], j) => (
              <View style={[u.card, { gap: 5 }]} key={ask}>
                <Text style={u.note}>
                  {chosen[j] === k ? 'Acierto' : chosen[j] === -1 ? 'Sin recuerdo' : 'Para revisar'}{' '}
                  · {ask}
                </Text>
                <Text style={u.body}>{[a, b, c][k]}</Text>
              </View>
            ))}
            {!saved && (
              <Text accessibilityRole="alert" style={u.body}>
                No se pudo guardar en el dispositivo.
              </Text>
            )}
            <Button label={training ? 'Volver a mi sesión' : 'Ver mi evolución'} run={close} />
          </>
        ) : (
          <View key={i} style={{ gap: 12 }}>
            <Text style={[u.label, { color: accent }]}>Pregunta {i + 1} de 2</Text>
            <Text accessibilityLiveRegion="polite" style={u.h2}>
              {q[0]}
            </Text>
            <Text style={u.note}>
              Intenta recordarlo antes de elegir. Verás las soluciones al terminar.
            </Text>
            {[q[1], q[2], q[3]].map((v, n) => (
              <Pressable
                accessibilityRole="button"
                key={v}
                onPress={() => answer(n)}
                style={({ pressed }) => [u.card, pressed && { backgroundColor: tint }]}
              >
                <Text style={u.body}>{v}</Text>
              </Pressable>
            ))}
            <Button
              secondary
              label="No lo recuerdo"
              run={() => answer(-1)}
              icon="remove-circle-outline"
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
