import { goal, textSet, explain, type Trial } from '../textGames';

it('rechaza un nivel inexistente', () => {
  expect(() => textSet('intruder', 0)).toThrow(RangeError);
  expect(() => textSet('switch', 4)).toThrow(RangeError);
});

for (const level of [1, 2, 3]) {
  it(
    'El intruso · solo cambia una frase por historia, con evidencia y reintentos nuevos en nivel ' +
      level,
    () => {
      let last: Trial[] = [];
      for (const sample of [0, 0.16, 0.29, 0.45, 0.6, 0.77, 0.88, 0.999]) {
        const batch = textSet('intruder', level, () => sample, last);
        expect(batch).toHaveLength(3);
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
          expect(choices.length).toBe(level + 1);
          expect(new Set(choices.map((c) => c[0])).size).toBe(choices.length);
          expect(values[rule]).toBe(key);
          expect(new Set(values).size).toBe(level === 1 && i === 0 ? 1 : level === 3 ? 3 : 2);
          expect(explain(round, (key + 1) % choices.length).toLowerCase()).toContain(
            choices[key].toLowerCase(),
          );
        });
        expect(new Set(rules).size).toBe(level === 3 ? 3 : 2);
        expect(new Set(answers).size).toBe(level + 1);
        expect(rules.some((rule, i) => i > 0 && rules[i - 1] === rule)).toBe(true);
      }
    },
  );
}
