import { cargo, coastRound, describeSignal, levels, toggleChoice, isCorrect } from '../coastGames';

describe.each([1, 2, 3])('Costa · nivel %i', (level) => {
  const config = levels[level - 1];
  test('La bandeja ofrece únicamente un objeto visto entre las alternativas', () => {
    for (const n of [0, 0.16, 0.29, 0.45, 0.6, 0.81, 0.94, 0.999]) {
      const r = coastRound('tray', level, () => n);
      expect(new Set(r.model).size).toBe(config.objects);
      expect(new Set(r.choices).size).toBe(config.options);
      expect(r.choices.filter((item) => r.model.includes(item))).toEqual([r.choices[r.answers[0]]]);
      expect(r.choices.every((item) => cargo[item])).toBe(true);
      expect(toggleChoice(r, [1], 2)).toEqual([2]);
    }
  });
  test('Las coincidencias del radar son idénticas a lo que se representa y siempre hay distractores cercanos', () => {
    for (let i = 0; i < 16; i++) {
      const r = coastRound('radar', level, () => i / 16);
      const target = r.model[0];
      const name = (v: number) => describeSignal(v, level).name;
      expect(r.choices).toHaveLength(config.signals);
      expect(r.choices.filter((v) => name(v) === name(target))).toHaveLength(config.targets);
      for (let bit = 0; bit <= level; bit++) expect(r.choices).toContain(target ^ (1 << bit));
      expect(isCorrect(r, [...r.answers].reverse())).toBe(true);
      const miss = r.choices.findIndex((v) => v !== target);
      expect(isCorrect(r, [miss, ...r.answers.slice(1)])).toBe(false);
      expect(isCorrect(r, r.answers.slice(1))).toBe(false);
      expect(toggleChoice(r, r.answers, r.answers[0])).toEqual(r.answers.slice(1));
      if (level > 1) expect(toggleChoice(r, r.answers, miss)).toEqual(r.answers);
    }
  });
});
