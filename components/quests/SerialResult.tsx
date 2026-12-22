import { landscape, narrators as guides } from '../../lib/landscape';
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Icon as Ionicons } from '../ui/Icon';
import { serials } from '../../constants/serials';
import { calendarDay } from '../../lib/activity';
import {
  progress,
  reviewBatch,
  reviewLabel,
  schedule,
  season,
  skillLabels,
  type Outcome,
  type Reading,
  type Stage,
  type SerialWorld,
} from '../../lib/serials';
import { useReader, useReaderSettings } from '../../store/useReaderSettings';
import { Guide } from './Guide';
import { Button, Link, font, ink, Reveal, u, useReduced } from './ui';
import { useAppearance } from './useAppearance';

const cues = {
  main: 'Resume el cambio más importante de la historia en una frase.',
  inference: 'Une dos pistas y comprueba qué conclusión puedes sacar de ellas.',
  detail: 'Asocia el dato que importa a una persona o un lugar.',
  sequence: 'Reconstruye la escena con tres palabras. Antes, durante y después.',
};

type Action =
  | { kind: 'reading'; session: Reading }
  | { kind: 'lab'; world: SerialWorld; stage: Stage };
export function SerialResult({
  result,
  practice,
  retried,
  onClose,
  limited = false,
  onLaunch,
}: {
  result: Outcome;
  practice: boolean;
  retried: boolean;
  onClose: () => void;
  limited?: boolean;
  onLaunch: (item: Action) => void;
}) {
  const { journal, coachHints } = useReader();
  const error = useReaderSettings((s) => s.failed);
  const { tint, accent } = useAppearance();
  const reduced = useReduced();
  const lab = result.kind === 'lab';
  const world = lab ? result.world : result.session.world;
  const current = season(journal, world);
  const { nextLab, next } = progress(current);
  const day = calendarDay(Date.now());
  const queue = schedule(journal, world);
  const due = reviewBatch(queue, day);
  const review = !lab && result.session.mode === 'review';
  const answers = lab ? [] : result.answers;
  const right = answers.filter((a) => a.right).length;
  const hints = answers.filter((a) => a.right && a.assisted).length;
  const episode = !lab ? serials[world].episodes[result.session.number - 1] : undefined;
  const weakest = answers.find((a) => !a.right) ?? answers.find((a) => a.assisted);
  const title = lab
    ? result.passed
      ? practice
        ? 'Reto superado'
        : 'Sello ' + result.stage + ' de 4'
      : 'Inténtalo otra vez'
    : answers.length === 1
      ? right
        ? 'Respuesta correcta'
        : 'Por repasar'
      : right + ' de ' + answers.length + ' aciertos';
  const recovered =
    review && coachHints !== false
      ? answers.filter((a) => {
          const prior = current.stories[result.session.number]?.answers[a.index]?.previous?.last;
          return a.index !== 3 && a.right && !a.assisted && prior && prior !== 'solo';
        }).length
      : 0;
  const note = lab
    ? result.passed
      ? practice
        ? 'Has vuelto a resolver el caso.'
        : result.stage === 4
          ? 'Con tus cuatro sellos has dibujado «' +
            landscape(world, 0, journal).entries[3].title +
            '». Busca la constelación en Paisaje.'
          : limited
            ? 'Has ganado el sello de este tramo. Puedes seguir practicando en otro mundo.'
            : 'Has abierto el siguiente tramo. Sigue con «' +
              serials[world].episodes[result.stage * 2].title +
              '».'
      : world <= 2
        ? 'Busca el hecho que tiene que ocurrir antes de todos los demás.'
        : world <= 4
          ? 'Enlaza cada pareja con una imagen que te resulte fácil recordar.'
          : 'Comprueba qué registros demuestran el hecho y cuáles solo lo sugieren.'
    : recovered
      ? recovered === 1
        ? 'Esta vez recordaste sin mirar una respuesta que antes te costó.'
        : 'Esta vez recordaste sin mirar ' + recovered + ' respuestas que antes te costaron.'
      : weakest && episode
        ? cues[episode.tasks[weakest.index].skill]
        : 'Prueba a contar la historia en voz alta. ¿Qué cambió al final?';
  const story = (number: number, indices = [0, 1, 2, 3], mode: Reading['mode'] = 'story') =>
    onLaunch({ kind: 'reading', session: { number, indices, mode, world, seed: Date.now() } });
  const retry = lab && !result.passed;
  const run = retry
    ? () => onLaunch({ kind: 'lab', world, stage: result.stage })
    : review && due
      ? () => story(due.number, due.indices, 'review')
      : limited
        ? undefined
        : nextLab
          ? () => onLaunch({ kind: 'lab', world, stage: nextLab })
          : next
            ? () => story(next)
            : undefined;
  const action = retry
    ? 'Volver a intentarlo'
    : review && due
      ? 'Seguir repasando'
      : nextLab
        ? 'Reto de dominio ' + nextLab
        : 'Leer episodio ' + next;
  return (
    <ScrollView
      contentContainerStyle={{
        width: '100%',
        maxWidth: 550,
        alignSelf: 'center',
        paddingHorizontal: 21,
        paddingVertical: 20,
        flexGrow: 1,
        justifyContent: 'center',
      }}
    >
      <Reveal reduced={reduced} style={{ gap: 15 }}>
        <View style={u.row}>
          <Guide
            size={56}
            name={guides[world]}
            mood={lab ? (result.passed ? 'success' : 'retry') : weakest ? 'think' : 'success'}
            still={reduced}
          />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={u.label}>
              {practice
                ? 'Práctica libre'
                : lab
                  ? 'Dominio'
                  : review
                    ? 'Repaso'
                    : 'Episodio ' + result.session.number}
            </Text>
            <Text style={[u.h1, { fontSize: 29, lineHeight: 34 }]} accessibilityRole="header">
              {title}
            </Text>
          </View>
          {lab && result.passed && <Ionicons name="ribbon" color="#AA6418" size={48} />}
        </View>
        <Text style={u.body}>
          {lab &&
            result.passed &&
            retried &&
            coachHints !== false &&
            'Volviste a intentarlo y esta vez ganaste el sello. '}
          {note}
        </Text>
        {!lab && episode && (
          <View style={[u.card, { gap: 12 }]}>
            <Text style={[u.note, { fontFamily: font.bodyBold, color: ink }]}>
              {right - hints} sin ayuda · {hints} tras releer · {answers.length - right} por
              corregir
            </Text>
            {answers.map((a) => {
              const due = current.stories[result.session.number]?.answers[a.index]?.due;
              const label =
                a.index === 3 ? 'Aplicación' : skillLabels[episode.tasks[a.index].skill];
              return (
                <View key={a.index} style={u.row}>
                  <Ionicons
                    name={
                      a.right
                        ? a.assisted
                          ? 'book-outline'
                          : 'checkmark-circle'
                        : 'refresh-circle-outline'
                    }
                    size={21}
                    color={a.right ? accent : '#984117'}
                  />
                  <Text style={[u.note, { flex: 1, color: ink }]}>{label}</Text>
                  {!practice && (
                    <Text style={u.note}>
                      {due == null ? 'Repasos completos' : reviewLabel(due, day)}
                    </Text>
                  )}
                </View>
              );
            })}
            <Text style={u.note}>
              {practice
                ? 'Practicar por tu cuenta conserva las fechas de repaso.'
                : 'Las fechas indican cuándo volver a intentarlo. Los errores se repasan antes.'}
            </Text>
          </View>
        )}
        {error && (
          <Text accessibilityRole="alert" style={u.note}>
            No se pudo guardar en este dispositivo.
          </Text>
        )}
        {run && <Button label={action} run={run} />}
        {!run ? (
          <Button label="Volver a la serie" run={onClose} />
        ) : (
          <View
            style={{
              alignSelf: 'center',
              backgroundColor: tint,
              borderRadius: 18,
              paddingHorizontal: 9,
            }}
          >
            <Link icon="arrow-back" label="Volver a la serie" run={onClose} />
          </View>
        )}
      </Reveal>
    </ScrollView>
  );
}
