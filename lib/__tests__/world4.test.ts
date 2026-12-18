import { archive, archiveCheck, archiveChoices } from '../world4';

describe('La biblioteca del puente', () => {
  it('reserva el cofre y usa un repaso sin texto antes del desenlace', () => {
    expect(Object.keys(archive).map(Number)).toEqual([1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12]);
    expect(archive[10]!.passage).toBeUndefined();
    expect(archive[12]!.tasks).toHaveLength(3);
  });
  it.each(Object.keys(archive).map(Number))(
    'retiene todas las opciones válidas sin revelar el orden en el paso %i',
    (step) => {
      const chapter = archive[step]!;
      expect(chapter.tasks.length).toBeGreaterThan(0);
      for (const task of chapter.tasks) {
        const size =
          task.kind === 'select'
            ? task.facts.length
            : task.kind === 'pair'
              ? task.pairs.length
              : task.items.length;
        const solution = Array.from({ length: size }, (_, i) => i);
        expect(archiveCheck(task, solution)).toBe(true);
        expect(archiveCheck(task, solution.slice(1))).toBe(false);
        expect(archiveCheck(task, [size, ...solution.slice(1)])).toBe(false);
        if (size > 1) {
          expect(
            archiveCheck(
              task,
              solution.map(() => 0),
            ),
          ).toBe(false);
          expect(archiveCheck(task, [...solution].reverse())).toBe(task.kind === 'select');
        }
        for (const r of [0, 0.28, 0.7, 0.9999]) {
          const choices = archiveChoices(task, () => r);
          expect(new Set(choices).size).toBe(
            size + (task.kind === 'select' ? task.distractors.length : 0),
          );
          expect(choices).toEqual(expect.arrayContaining(solution));
          if (task.kind !== 'select') expect(choices).not.toEqual(solution);
        }
      }
    },
  );
});
