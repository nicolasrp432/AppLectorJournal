import { coastChapters, coastChoices, coastReview } from '../coastChallenges';

describe('El despertar · historias del faro', () => {
  it('reserva el repaso para recuperar la primera historia sin mostrar el texto ni repetir preguntas', () => {
    expect(coastChapters[11]?.passage).toBeUndefined();
    const first = coastChapters[9]!;
    for (const q of coastChapters[11]!.questions)
      expect(first.questions.map((v) => v.prompt)).not.toContain(q.prompt);
    expect(coastChapters[8]).toBeUndefined();
  });
  it.each([9, 10, 11, 12])(
    'permite resolver el paso %i con todas las opciones disponibles y en cualquier disposición',
    (step) => {
      const chapter = coastChapters[step]!;
      const solved = chapter.questions.map((q) => q.solution);
      if (step !== 11) expect(chapter.passage?.length).toBeGreaterThan(200);
      expect(coastReview(chapter, solved)).toEqual({
        passed: true,
        hits: 3,
        correct: [true, true, true],
      });
      for (const n of [0, 0.25, 0.5, 0.75, 0.99]) {
        const order = coastChoices(chapter, () => n);
        chapter.questions.forEach((q, i) => {
          expect(new Set(q.choices).size).toBe(3);
          expect(new Set(order[i])).toEqual(new Set([0, 1, 2]));
          expect(q.solution.every((option) => order[i].includes(option))).toBe(true);
          if (q.solution.length > 1) expect(order[i]).not.toEqual(q.solution);
        });
      }
    },
  );
  it.each([9, 10, 11, 12])('aplica el umbral del paso %i solo con respuestas completas', (step) => {
    const chapter = coastChapters[step]!;
    const answers: number[][] = chapter.questions.map((q) => q.solution);
    expect(coastReview(chapter, answers.slice(0, 2)).passed).toBe(false);
    answers[2] = [4];
    expect(coastReview(chapter, answers).passed).toBe(false);
    answers[2] = [(chapter.questions[2].solution[0] + 1) % 3];
    expect(coastReview(chapter, answers).passed).toBe(step !== 12);
    answers[1] = [(chapter.questions[1].solution[0] + 1) % 3];
    expect(coastReview(chapter, answers).passed).toBe(false);
  });
  it('distingue entre una secuencia válida desordenada y una secuencia con pasos repetidos', () => {
    const chapter = coastChapters[9]!;
    const answers: number[][] = chapter.questions.map((q) => q.solution);
    answers[0] = [0, 1, 2];
    expect(coastReview(chapter, answers)).toEqual({
      hits: 2,
      correct: [false, true, true],
      passed: true,
    });
    answers[0] = [1, 1, 0];
    expect(coastReview(chapter, answers).passed).toBe(false);
  });
});
