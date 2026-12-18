import { editions } from '../../constants/editions';
import { QUESTS } from '../../constants/quests';
import {
  edit,
  editionKey,
  freshArchive,
  ready,
  restoreArchive,
  recallOptions,
  solution,
  type Archive,
} from '../edition';
import { buildClue, chain, matches } from '../warmups';

const start = () => edit(freshArchive(), { type: 'start' });
const pick = (a: Archive, value: number, pos = 0) => edit(a, { type: 'pick', value, pos });
const solve = (a: Archive) => {
  const checked = edit(solution(a.current!).reduce(pick, a), { type: 'check' });
  expect(checked.current?.checked).toBe(true);
  expect(restoreArchive(JSON.stringify(checked))).toEqual(checked);
  return edit(checked, { type: 'next' });
};

describe('La última edición', () => {
  it('ofrece siete noticias con pruebas, alternativas y explicaciones inequívocas', () => {
    expect(editions.map((item) => item.id)).toEqual(QUESTS.map((q) => q.id));
    for (const item of editions) {
      expect(item.memory).toHaveLength(3);
      expect(item.evidence.every((n) => !!item.lines[n])).toBe(true);
      expect(new Set(item.evidence).size).toBe(item.evidence.length);
      expect(item.headlines[item.publish]).toBeDefined();
      for (const row of item.memory) expect(new Set(row.slice(1)).size).toBe(3);
      for (const [text, feedback] of item.headlines)
        expect(text.length > 0 && feedback.length > 20).toBe(true);
    }
  });
  it('admite dos vueltas con posiciones distintas, sin duplicar portadas', () => {
    let a = freshArchive();
    for (let i = 0; i < 14; i++) {
      a = edit(a, { type: 'start' });
      expect(a.current?.index).toBe(i % 7);
      a = solve(a);
      expect(a.current?.stage).toBe(1);
      const opts = [0, 1, 2].map((n) => recallOptions(a.current!, n));
      expect(opts.every((row) => row.length === 3 && row.includes(0))).toBe(true);
      expect(new Set(opts.map((row) => row.indexOf(0))).size).toBe(3);
      a = solve(solve(a));
      expect(a.issues[i % 7]).toEqual(['first', 'first', 'first']);
      expect(restoreArchive(JSON.stringify(a))).toEqual(a);
    }
    expect(a.lap).toBe(2);
    expect(a.issues).toHaveLength(7);
  });
  it('conserva los errores al reabrir, permite corregir y reduce opciones', () => {
    let a = edit(pick(pick(start(), 0), 3), { type: 'check' });
    expect(a.current?.attempts).toBe(1);
    expect(edit(a, { type: 'check' })).toBe(a);
    expect(edit(a, { type: 'next' })).toBe(a);
    a = restoreArchive(JSON.stringify(a));
    a = edit(pick(pick(a, 0), 2), { type: 'check' });
    expect(a.current?.results).toEqual(['retry']);
    expect(pick(a, 2)).toBe(a);
    a = edit(a, { type: 'next' });
    expect(recallOptions(a.current!, 0)).toHaveLength(2);
    expect(pick(a, 99)).toBe(a);
    a = solve(edit(a, { type: 'hint' }));
    expect(a.current?.results).toEqual(['retry', 'help']);
    a = edit(edit(pick(a, 0), { type: 'check' }), { type: 'show' });
    expect(a.current?.results).toEqual(['retry', 'help', 'shown']);
    expect(edit(a, { type: 'next' }).level).toBe(0);
  });
  it('no desvela la nota al abrir el tutor, y registra el apoyo', () => {
    const a = edit(start(), { type: 'assist' });
    expect(a.current?.hint).toBe(false);
    expect(solve(a).current?.results).toEqual(['help']);
  });
  it('limita selecciones e impide saltar pasos o consultar antes de responder', () => {
    const a = pick(start(), 1);
    expect(ready(a.current!)).toBe(false);
    for (const type of ['show', 'next', 'check', 'start'] as const)
      expect(edit(a, { type })).toBe(a);
    expect(pick(a, -1)).toBe(a);
    const b = pick(a, 2);
    expect(pick(b, 3)).toBe(b);
    expect(pick(a, 1)).toEqual(start());
  });
  it('aísla perfiles y recupera archivos corruptos', () => {
    expect(editionKey('guest')).not.toBe(editionKey('reader'));
    for (const raw of [
      null,
      '{',
      '{}',
      'null',
      JSON.stringify({ ...start(), next: 33 }),
      JSON.stringify({ ...start(), current: { ...start().current, picks: [44] } }),
    ])
      expect(restoreArchive(raw)).toEqual(freshArchive());
  });
  it('genera cadenas con una intrusa, pistas y entre tres y siete palabras', () => {
    for (let n = 2; n < 10; n++) {
      const [series, build] = chain(n, () => 0.3).drills;
      if (series.kind !== 'series' || build.kind !== 'build') throw Error('Cadena incompleta');
      expect(series.cards.length).toBe(Math.max(3, Math.min(7, n)));
      expect(new Set(build.tiles).size).toBe(series.cards.length + 1);
      expect(matches(build, build.correct)).toBe(true);
      expect(buildClue(build, build.correct)).toBe('');
      expect(buildClue(build, [0, 2, 1])).toContain(series.cards[0]);
    }
  });
});
