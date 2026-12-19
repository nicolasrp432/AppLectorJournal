import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { SerialWorld, Stage } from '../../lib/serials';
import { labPick, labPuzzle, labResult } from '../../lib/masteryLab';
import { Coach } from './Coach';
import { Button, Link, Reveal, font, ink, u, useReduced } from './ui';
import { useAppearance } from './useAppearance';

type Props = {
  world: SerialWorld;
  stage: Stage;
  onClose: () => void;
  onFinish: (passed: boolean) => void;
};
const guides = { 1: 'joy', 2: 'swift', 3: 'focus', 4: 'memo', 5: 'loci', 6: 'boss' } as const;

export function MasteryLab(props: Props) {
  return <Challenge key={props.world + '-' + props.stage} {...props} />;
}

function Challenge({ world, stage, onClose, onFinish }: Props) {
  const [p] = useState(() => labPuzzle(world, stage));
  const [studying, study] = useState(p.kind === 'pair');
  const [picks, pick] = useState<number[]>([]);
  const [checked, check] = useState(false);
  const closed = useRef(false);
  const scroll = useRef<ScrollView>(null);
  const { accent, paper, tint } = useAppearance();
  const reduced = useReduced();
  const slots = p.solution.length;
  const full = picks.length === slots;
  const result = labResult(p, picks);
  const top = () => scroll.current?.scrollTo({ y: 0, animated: false });
  const evidence = p.kind === 'evidence';
  const pairing = p.kind === 'pair';
  const instruction = pairing
    ? 'Relaciona cada pista con su pareja.'
    : evidence
      ? 'Marca los ' + slots + ' registros válidos. Toca otra vez para quitar una marca.'
      : 'Toca los hechos del primero al último. Toca de nuevo para quitar un paso.';
  const label = pairing ? 'Asociaciones' : evidence ? 'Evidencias' : 'Secuencia';
  const cta = studying ? 'Ocultar parejas' : checked ? 'Ver resultado' : 'Comprobar';
  const submit = () => {
    if (closed.current) return;
    if (studying) study(false);
    else if (checked) {
      closed.current = true;
      onFinish(result.passed);
      return;
    } else if (full) check(true);
    top();
  };
  return (
    <View style={{ flex: 1, backgroundColor: paper }}>
      <View style={s.wrap}>
        <View style={u.between}>
          <Link label="Salir" icon="close" run={onClose} />
          <Text style={[u.label, { color: accent, flexShrink: 1 }]}>
            Dominio {stage}/4 · {label}
          </Text>
        </View>
        <ScrollView
          ref={scroll}
          contentContainerStyle={s.body}
          showsVerticalScrollIndicator={false}
        >
          <Text accessibilityRole="header" style={u.h2}>
            {p.title}
          </Text>
          <Reveal
            reduced={reduced}
            key={checked ? 'result' : studying ? 'study' : 'play'}
            style={{ gap: 12 }}
          >
            {checked ? (
              <>
                <Text
                  accessibilityLiveRegion="polite"
                  style={[s.lead, { color: result.passed ? accent : '#8E411B' }]}
                >
                  {result.passed ? '¡Lo has resuelto!' : 'Revisa las pistas'} · {result.correct} de{' '}
                  {slots}
                </Text>
                <Coach
                  name={guides[world]}
                  mood={result.passed ? 'success' : 'retry'}
                  message={p.why}
                />
                <Text style={u.label}>
                  {pairing ? 'Parejas originales' : evidence ? 'Pruebas válidas' : 'Orden correcto'}
                </Text>
                {p.solution.map((tile, i) => {
                  const right = evidence ? picks.includes(tile) : picks[i] === tile;
                  return (
                    <View key={i} style={[s.row, { backgroundColor: right ? tint : '#FFEEDF' }]}>
                      <Ionicons
                        name={right ? 'checkmark-circle' : 'alert-circle-outline'}
                        size={21}
                        color={right ? accent : '#8E411B'}
                      />
                      <View style={{ flex: 1, gap: 3 }}>
                        <Text style={s.item}>
                          {pairing ? p.cues[i] + ' → ' : evidence ? '' : i + 1 + '. '}
                          {p.tiles[tile]}
                        </Text>
                        {!right && (
                          <Text style={u.note}>
                            {evidence
                              ? 'Faltó esta prueba.'
                              : 'Elegiste «' + p.tiles[picks[i]] + '».'}
                          </Text>
                        )}
                      </View>
                    </View>
                  );
                })}
                {evidence && !result.passed && (
                  <>
                    <Text style={u.label}>Descarta estos registros</Text>
                    {picks
                      .filter((tile) => !p.solution.includes(tile))
                      .map((tile) => (
                        <Text key={tile} style={u.body}>
                          {p.tiles[tile]}
                        </Text>
                      ))}
                  </>
                )}
              </>
            ) : studying ? (
              <>
                <Text style={u.body}>{p.clue}</Text>
                <Text style={u.note}>
                  Cuando las ocultes, tendrás que unir las parejas de memoria.
                </Text>
                {p.tiles.map((tile, i) => (
                  <View key={i} style={[s.row, { backgroundColor: tint }]}>
                    <Text style={[s.item, { flex: 1 }]}>{p.cues[p.solution.indexOf(i)]}</Text>
                    <Ionicons name="arrow-forward" color={accent} size={19} />
                    <Text style={[s.item, { color: accent, flex: 1 }]}>{tile}</Text>
                  </View>
                ))}
              </>
            ) : (
              <>
                {!pairing && <Text style={u.body}>{p.clue}</Text>}
                <Text style={u.note}>{instruction}</Text>
                {pairing && (
                  <View style={[s.cue, { backgroundColor: tint }]}>
                    <Text accessibilityLiveRegion="polite" style={[s.lead, { color: accent }]}>
                      {full
                        ? 'Todas las parejas listas'
                        : picks.length + 1 + ' · ' + p.cues[picks.length]}
                    </Text>
                  </View>
                )}
                <View style={{ gap: 7 }}>
                  {p.tiles.map((tile, i) => {
                    const rank = picks.indexOf(i);
                    const selected = rank >= 0;
                    const disabled = (pairing && selected) || (full && !selected);
                    const value = selected
                      ? pairing
                        ? p.cues[rank]
                        : evidence
                          ? 'Marcado'
                          : 'Paso ' + (rank + 1)
                      : undefined;
                    return (
                      <Pressable
                        key={i}
                        accessibilityRole="button"
                        accessibilityState={{ selected, disabled }}
                        accessibilityLabel={value ? tile + ', ' + value : tile}
                        disabled={disabled}
                        onPress={() => {
                          pick((old) => labPick(p, old, i));
                          if (pairing) top();
                        }}
                        style={({ pressed }) => [
                          s.row,
                          {
                            borderColor: selected ? accent : '#D7DAD2',
                            backgroundColor: selected || pressed ? tint : '#FFFEFA',
                          },
                        ]}
                      >
                        <View style={[s.mark, { backgroundColor: selected ? accent : '#EBEEE8' }]}>
                          {selected && !evidence ? (
                            <Text style={[s.item, { color: 'white' }]}>{rank + 1}</Text>
                          ) : (
                            <Ionicons
                              name={selected ? 'checkmark' : evidence ? 'square-outline' : 'add'}
                              size={17}
                              color={selected ? 'white' : accent}
                            />
                          )}
                        </View>
                        <Text style={[s.item, { flex: 1 }]}>{tile}</Text>
                        {pairing && selected && (
                          <Text style={[u.note, { flexShrink: 1 }]}>{value}</Text>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}
          </Reveal>
        </ScrollView>
        <View style={{ paddingVertical: 8 }}>
          {!studying && !checked && (
            <View style={[u.between, { minHeight: 46 }]}>
              <Text style={u.note} accessibilityLiveRegion="polite">
                {picks.length} de {slots} {pairing ? 'parejas' : evidence ? 'marcas' : 'pasos'}
              </Text>
              {!!picks.length && (
                <Link
                  label="Deshacer"
                  icon="arrow-undo-outline"
                  run={() => pick((old) => old.slice(0, -1))}
                />
              )}
            </View>
          )}
          <Button
            label={cta}
            run={submit}
            disabled={!studying && !full}
            icon={studying ? 'eye-off-outline' : checked ? 'arrow-forward' : 'checkmark'}
          />
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, width: '100%', maxWidth: 670, alignSelf: 'center', paddingHorizontal: 17 },
  body: { paddingTop: 6, paddingBottom: 16, gap: 12 },
  cue: { padding: 12, borderRadius: 14 },
  row: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 50,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 15,
  },
  item: { fontFamily: font.headingBold, fontSize: 15, lineHeight: 21, color: ink },
  lead: { fontFamily: font.bodyBold, fontSize: 18, lineHeight: 24 },
  mark: { height: 28, width: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
});
