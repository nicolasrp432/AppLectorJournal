import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon as Ionicons } from '../ui/Icon';
import { simpleHash } from '../../lib/text';
import { router } from 'expo-router';
import { COLORS } from '../../constants/colors';
import { useDevice } from '../../lib/offline';
import { ensureQuizForText } from '../../lib/quiz';
import {
  additionalQuestions,
  reflect,
  type Passage,
  type Proposal,
} from '../../lib/readingReflection';
import { saveReadingCards } from '../../lib/saveReadingCards';
import { Guide } from '../quests/Guide';
import { Button, Link, Reveal, font, ink, sub, teal, u, useReduced } from '../quests/ui';
import { useAppearance } from '../quests/useAppearance';
import { Dictation } from '../ui/Dictation';

function Field({
  draftField,
  label,
  value,
  onChange,
  placeholder,
  tall = false,
}: {
  label: string;
  draftField: string;
  value: string;
  onChange: (s: string) => void;
  placeholder: string;
  tall?: boolean;
}) {
  const [focused, focus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <View style={[u.between, { flexWrap: 'wrap' }]}>
        <Text style={[u.note, { fontFamily: font.bodyBold, color: ink }]}>{label}</Text>
        <Dictation draftField={draftField} value={value} onChangeText={onChange} maxLength={1200} />
      </View>
      <TextInput
        multiline
        accessibilityLabel={label}
        value={value}
        placeholder={placeholder}
        placeholderTextColor={sub}
        maxLength={1200}
        onFocus={() => focus(true)}
        onBlur={() => focus(false)}
        onChangeText={onChange}
        style={[
          u.body,
          {
            borderRadius: 15,
            padding: 14,
            backgroundColor: '#FFFEFA',
            textAlignVertical: 'top',
            borderColor: focused ? teal : '#CFD4CA',
            borderWidth: 1.5,
            minHeight: tall ? 126 : 90,
          },
        ]}
      />
    </View>
  );
}

export function ReadingReflection({
  owner,
  title,
  passage,
  close,
  exitLabel = 'Volver a Biblioteca',
}: {
  owner: string;
  title: string;
  passage: Passage;
  close: () => void;
  exitLabel?: string;
}) {
  const { paper, tint, accent } = useAppearance();
  const reduced = useReduced();
  const wide = useWindowDimensions().width >= 900;
  const online = useDevice((s) => s.online);
  const [answer, write] = useState('');
  const [review, setReview] = useState<ReturnType<typeof reflect>>();
  const [editing, edit] = useState<number>();
  const [source, showSource] = useState(false);
  const [saved, report] = useState<number>();
  const [busy, work] = useState<'save' | 'questions'>();
  const lock = useRef(false);
  const [message, warn] = useState('');

  const drafts = review?.drafts ?? [];
  const chosen = drafts.filter((c) => c.selected);
  const incomplete = chosen.some(
    (c) =>
      !c.front.trim() ||
      !c.back.trim() ||
      c.front.trim().toLowerCase() === c.back.trim().toLowerCase(),
  );
  const done = saved !== undefined;
  const step = done ? 'saved' : review ? 'cards' : 'recall';
  const { bookId, startWord, endWord } = passage.origin;
  const voiceKey = JSON.stringify(['reflection',bookId,startWord,endWord,simpleHash(passage.text)]);
  function propose() {
    const result = reflect(passage, title, answer);
    setReview(result);
    edit(result.drafts[0]?.kind === 'Personal' ? 0 : undefined);
    warn('');
  }
  function change(index: number, patch: Partial<Proposal>) {
    if (!review || lock.current) return;
    setReview({ ...review, drafts: drafts.map((d, i) => (i === index ? { ...d, ...patch } : d)) });
    warn('');
  }
  async function run(task: 'questions' | 'save') {
    if (!review || lock.current) return;
    lock.current = true;
    work(task);
    warn('');
    try {
      if (task === 'save') {
        const count = await saveReadingCards(
          owner,
          title,
          {
            ...passage.origin,
            textHash: simpleHash(passage.text),
          },
          chosen,
        );
        write('');
        report(count);
      } else {
        const more = additionalQuestions(await ensureQuizForText(bookId, passage.text, 3), drafts);
        if (more.length) setReview({ ...review, drafts: [...drafts, ...more] });
        else warn('No hay más preguntas para este fragmento.');
      }
    } catch {
      warn(
        task === 'save'
          ? 'No se pudieron guardar. Conservamos tus cambios aquí para que puedas reintentarlo.'
          : 'La IA no está disponible ahora. Puedes guardar las tarjetas que ya tienes.',
      );
    } finally {
      lock.current = false;
      work(undefined);
    }
  }
  const action =
    busy === 'save'
      ? 'Guardando…'
      : chosen.length === 0
        ? 'Elige una tarjeta'
        : chosen.length === 1
          ? 'Guardar 1 tarjeta'
          : 'Guardar ' + chosen.length + ' tarjetas';
  const hero = done
    ? saved === 0
      ? 'Ya estaban en tu colección'
      : saved === 1
        ? 'Una idea para repasar'
        : saved + ' tarjetas nuevas'
    : review
      ? 'Elige qué recordar'
      : '¿Qué te llevas de esta lectura?';
  const lead = done
    ? saved === 0
      ? 'He conservado las fechas de repaso de tus tarjetas.'
      : 'Ya puedes hacer tu primer repaso. Después ajustaré la próxima fecha según lo que recuerdes.'
    : review
      ? 'Compara tu recuerdo con el texto. Puedes cambiar cada pregunta y su respuesta.'
      : 'Sin mirar el texto, cuéntame la idea con tus palabras. También puedes pensarlo en silencio.';
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          key={step}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            width: '100%',
            maxWidth: wide ? 1050 : 640,
            alignSelf: 'center',
            paddingHorizontal: wide ? 36 : 18,
            paddingTop: 12,
            paddingBottom: 36,
            gap: 16,
          }}
        >
          <View style={u.between}>
            <Text numberOfLines={1} style={[u.note, { flex: 1 }]}>
              {title}
            </Text>
            {!busy && <Link label={done ? 'Cerrar' : 'Omitir'} run={close} icon="close" />}
          </View>
          <Reveal
            reduced={reduced}
            style={{
              flexDirection: wide ? 'row' : 'column',
              alignItems: 'flex-start',
              gap: wide ? 32 : 18,
            }}
          >
            <View style={{ gap: 16, width: wide ? '40%' : '100%' }}>
              <View
                style={{
                  backgroundColor: teal,
                  borderRadius: 24,
                  padding: wide ? 28 : 20,
                  paddingTop: 12,
                  gap: 12,
                }}
              >
                <View style={u.between}>
                  <View style={[u.row, { flex: 1 }]}>
                    <Ionicons name="bookmark" size={17} color={COLORS.readerLime} />
                    <Text style={[u.label, { color: '#F4F4E9', flexShrink: 1 }]}>
                      {done ? 'Memo · Colección' : review ? 'Memo · 2 de 2' : 'Memo · 1 de 2'}
                    </Text>
                  </View>
                  <Guide name="memo" size={wide ? 94 : 68} interactive />
                </View>
                <Text accessibilityRole="header" style={[wide ? u.h1 : u.h2, { color: '#FFFEFA' }]}>
                  {hero}
                </Text>
                <Text style={[u.body, { color: '#E2EFE7' }]}>{lead}</Text>
              </View>
              {review && !done && (
                <View style={{ gap: 8 }}>
                  {answer.trim() !== '' && (
                    <>
                      <Text style={u.label}>Tu recuerdo</Text>
                      <Text style={u.body}>{answer.trim()}</Text>
                    </>
                  )}
                  <Text style={u.label}>En el texto</Text>
                  <Text
                    style={[
                      u.body,
                      { borderLeftWidth: 3, borderLeftColor: accent, paddingLeft: 14 },
                    ]}
                  >
                    {source ? passage.text : review.evidence}
                  </Text>
                  {passage.text !== review.evidence && (
                    <Link
                      icon="book-outline"
                      label={
                        source
                          ? 'Ocultar fragmento'
                          : 'Ver fragmento · palabras ' + (startWord + 1) + '–' + endWord
                      }
                      run={() => showSource(!source)}
                    />
                  )}
                </View>
              )}
            </View>
            <View style={{ flex: 1, width: '100%', gap: 15 }}>
              {done ? (
                <View style={[u.card, { gap: 16 }]}>
                  <Ionicons name="checkmark-circle" size={38} color={accent} />
                  <Text style={u.h2}>{title}</Text>
                  {saved > 0 && saved < chosen.length && (
                    <Text style={u.note}>
                      Las preguntas repetidas conservan su respuesta y su fecha de repaso.
                    </Text>
                  )}
                  <Text style={u.note}>
                    {owner === 'guest'
                      ? 'Tus tarjetas de invitado se guardan en este dispositivo.'
                      : online
                        ? 'Las tarjetas se guardan en tu colección del libro.'
                        : 'Guardado en este dispositivo. Se sincronizará cuando vuelvas a tener conexión.'}
                  </Text>
                  <Button
                    label="Ver mis tarjetas"
                    icon="albums-outline"
                    run={() => router.push('/flashcards')}
                  />
                  <Button secondary label={exitLabel} icon="arrow-back" run={close} />
                </View>
              ) : !review ? (
                <>
                  <Field draftField={voiceKey + ":recall"}
                    label="Tu recuerdo · opcional"
                    tall
                    value={answer}
                    onChange={write}
                    placeholder="Lo que más me llamó la atención fue…"
                  />
                  <Text style={u.note}>
                    Tu respuesta solo sirve para buscar una pista en la lectura. No se guarda al
                    salir.
                  </Text>
                  <Button
                    label={answer.trim() ? 'Comparar con el texto' : 'Ya lo pensé · Ver tarjetas'}
                    run={propose}
                  />
                </>
              ) : (
                <>
                  {drafts.map((d, i) => {
                    const open = editing === i;
                    return (
                      <View
                        key={i}
                        style={[u.card, { borderColor: d.selected ? accent : '#DEDFD5', gap: 10 }]}
                      >
                        <View style={u.between}>
                          <Pressable
                            accessibilityRole="checkbox"
                            accessibilityLabel={d.kind + ' ' + (i + 1)}
                            accessibilityState={{ checked: d.selected }}
                            disabled={!!busy}
                            onPress={() => {
                              change(i, { selected: !d.selected });
                              if (!d.selected && !d.back) edit(i);
                            }}
                            style={[u.row, { minHeight: 44, flex: 1 }]}
                          >
                            <Ionicons
                              name={d.selected ? 'checkbox' : 'square-outline'}
                              size={25}
                              color={d.selected ? accent : sub}
                            />
                            <Text
                              style={[
                                u.note,
                                { fontFamily: font.bodyBold, color: ink, flexShrink: 1 },
                              ]}
                            >
                              {d.kind}
                            </Text>
                          </Pressable>
                          {!busy && (
                            <Link
                              label={open ? 'Listo' : 'Editar'}
                              icon={open ? 'checkmark' : 'pencil-outline'}
                              run={() => edit(open ? undefined : i)}
                            />
                          )}
                        </View>
                        {open && !busy ? (
                          <React.Fragment>
                            <Field draftField={voiceKey + ":question:" + i}
                              label="Pregunta"
                              value={d.front}
                              onChange={(front) => change(i, { front, selected: true })}
                              placeholder="¿Qué quieres recordar?"
                            />
                            <Field draftField={voiceKey + ":answer:" + i}
                              label="Respuesta"
                              value={d.back}
                              onChange={(back) => change(i, { back, selected: true })}
                              placeholder={
                                d.kind === 'Aplicación'
                                  ? 'Un ejemplo de mi vida sería…'
                                  : 'Escribe una respuesta breve…'
                              }
                            />
                          </React.Fragment>
                        ) : (
                          <>
                            <Text style={[u.body, { fontFamily: font.bodyBold }]}>
                              {d.front || 'Escribe una pregunta sobre la lectura.'}
                            </Text>
                            {d.back ? (
                              <Text
                                style={[
                                  u.body,
                                  { backgroundColor: tint, padding: 12, borderRadius: 12 },
                                ]}
                              >
                                {d.back}
                              </Text>
                            ) : (
                              <Link
                                label={
                                  d.kind === 'Aplicación' ? 'Añadir mi ejemplo' : 'Crear mi tarjeta'
                                }
                                icon="add-circle-outline"
                                run={() => edit(i)}
                              />
                            )}
                          </>
                        )}
                      </View>
                    );
                  })}
                  {owner !== 'guest' &&
                    online &&
                    endWord - startWord >= 40 &&
                    drafts.length < 5 &&
                    !drafts.some((d) => d.kind === 'Pregunta con IA') && (
                      <>
                        <Button
                          secondary
                          disabled={!!busy}
                          icon="sparkles-outline"
                          label={
                            busy === 'questions' ? 'Preparando preguntas…' : 'Sugerir más con IA'
                          }
                          run={() => run('questions')}
                        />
                        <Text style={u.note}>
                          Si lo eliges, se enviará solo el fragmento leído. Revisa las respuestas
                          antes de guardarlas.
                        </Text>
                      </>
                    )}
                </>
              )}
            </View>
          </Reveal>
        </ScrollView>
        {review && !done && (
          <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center', padding: 14, gap: 8 }}>
            {!!(message || incomplete) && (
              <Text accessibilityRole="alert" style={u.note}>
                {message ||
                  'Completa la pregunta y una respuesta diferente o desmarca esa tarjeta.'}
              </Text>
            )}
            <Button
              label={action}
              icon="albums-outline"
              disabled={!chosen.length || incomplete || !!busy}
              run={() => run('save')}
            />
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
