import { goal, limit, textSet, explain, unchanged, type Trial } from '../textGames';

it('rechaza un nivel inexistente', () => {
  expect(() => textSet('intruder', 0)).toThrow(RangeError);
  expect(() => textSet('switch', 7)).toThrow(RangeError);
});

for (const level of [1, 2, 3, 4, 5]) {
  it(
    'El intruso · solo cambia una frase por historia, con evidencia y reintentos nuevos en nivel ' +
      level,
    () => {
      let last: Trial[] = [];
      for (const sample of [0, 0.16, 0.29, 0.45, 0.6, 0.77, 0.88, 0.999]) {
        const batch = textSet('intruder', level, () => sample, last);
        expect(batch).toHaveLength(goal('intruder', level).total);
        const titles = new Set<string>();
        for (const round of [...last, ...batch]) {
          if (round.game !== 'intruder') throw Error('Juego equivocado');
          const { choices, passage, key } = round;
          expect(titles.has(passage.title)).toBe(false);
          titles.add(passage.title);
          expect(new Set(choices).size).toBe(level + 2);
          expect(choices.filter((c) => !passage.text.includes(c))).toEqual([choices[key]]);
          expect(passage.text).toContain(passage.original);
          expect(explain(round, (key + 1) % choices.length)).toContain(
            passage.original.slice(0, -1),
          );
        }
        last = batch;
      }
    },
  );
}
for (const level of [1, 2, 3, 4, 5]) {
  it(
    'Cambio de regla · combina interferencias y repeticiones, con una respuesta por señal en nivel ' +
      level,
    () => {
      for (const sample of [0, 0.16, 0.4, 0.59, 0.78, 0.999]) {
        const batch = textSet('switch', level, () => sample);
        const rules: number[] = [];
        const answers: number[] = [];
        expect(batch.length).toBe(goal('switch', level).total);
        batch.forEach((round, i) => {
          if (round.game !== 'switch') throw Error('Juego equivocado');
          const { choices, signal, key } = round;
          const { rule, values } = signal;
          answers.push(key);
          rules.push(rule);
          expect(choices.length).toBe(Math.min(6, level + 1));
          expect(new Set(choices.map((c) => c[0])).size).toBe(choices.length);
          expect(values[rule]).toBe(key);
          expect(new Set(values).size).toBe(level === 1 && i === 0 ? 1 : level >= 3 ? 3 : 2);
          expect(explain(round, (key + 1) % choices.length).toLowerCase()).toContain(
            choices[key].toLowerCase(),
          );
        });
        expect(new Set(rules).size).toBe(level >= 3 ? 3 : 2);
        expect(new Set(answers).size).toBe(Math.min(6, level + 1));
        expect(rules.some((rule, i) => i > 0 && rules[i - 1] === rule)).toBe(true);
      }
    },
  );
}

it('El intruso · en el nivel 6 una historia puede volver intacta y siempre se puede decir', () => {
  const [round] = textSet('intruder', 6, () => 0.1);
  if (round.game !== 'intruder') throw Error('Juego equivocado');
  expect(round.choices).toHaveLength(8);
  expect(round.choices[round.key]).toBe(unchanged);
  expect(round.choices.slice(0, 7).every((c) => round.passage.text.includes(c))).toBe(true);
  expect(explain(round, round.key)).toContain('no había cambiado');
  expect(explain(round, 0)).toContain('Esa frase sí estaba');

  const [changed] = textSet('intruder', 6, () => 0.8);
  expect(changed.choices.at(-1)).toBe(unchanged);
  expect(changed.key).toBeLessThan(7);
  expect(explain(changed, 7)).toContain('Sí había un cambio');
});

it('Cambio de regla · en el nivel 6 la cuarta regla pide la pista que se repite', () => {
  for (const sample of [0, 0.2, 0.5, 0.7, 0.999]) {
    const batch = textSet('switch', 6, () => sample);
    expect(batch).toHaveLength(goal('switch', 6).total);
    const rules = new Set<number>();
    for (const round of batch) {
      if (round.game !== 'switch') throw Error('Juego equivocado');
      const { rule, values } = round.signal;
      rules.add(rule);
      if (rule === 3) {
        expect(values.filter((v) => v === round.key)).toHaveLength(2);
        const odd = values.find((v) => v !== round.key)!;
        expect(explain(round, odd)).toContain('una sola vez');
      } else expect(values[rule]).toBe(round.key);
    }
    expect(rules.size).toBe(4);
  }
});

it('el reloj llega solo en los dos últimos niveles y deja tiempo para una lectura', () => {
  for (const level of [1, 2, 3, 4])
    for (const game of ['intruder', 'switch'] as const)
      expect(limit(textSet(game, level)[0], level)).toBe(0);
  const story = textSet('intruder', 5)[0];
  if (story.game !== 'intruder') throw Error('Juego equivocado');
  const pace = (story.passage.text.split(' ').length / limit(story, 5)) * 60;
  expect(pace).toBeLessThan(190);
  expect(limit(textSet('switch', 6)[0], 6)).toBeLessThan(limit(textSet('switch', 5)[0], 5));
});
