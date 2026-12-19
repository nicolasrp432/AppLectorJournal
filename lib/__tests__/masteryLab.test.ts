import { labPick, labPuzzle, labResult } from '../masteryLab';
import { serialWorlds, stages } from '../serials';

describe.each(serialWorlds)('Dominio del mundo %i', (world) => {
  it('sube la carga y conserva la solución al mezclar las pistas', () => {
    let previous = 0;
    for (const stage of stages) {
      const base = labPuzzle(world, stage, () => 0.999);
      expect(base.tiles.length).toBeGreaterThan(previous);
      previous = base.tiles.length;
      const canonical = base.solution.map((t, i) => [base.cues[i], base.tiles[t]]);
      for (const seed of [0, 0.16, 0.68, 0.999]) {
        const game = labPuzzle(world, stage, () => seed);
        expect(new Set(game.tiles).size).toBe(game.tiles.length);
        expect(new Set(game.cues).size).toBe(game.cues.length);
        expect(game.solution.map((t, i) => [game.cues[i], game.tiles[t]])).toEqual(
          game.kind === 'pair' ? expect.arrayContaining(canonical) : canonical,
        );
        const picks = game.solution.reduce((prev, i) => labPick(game, prev, i), [] as number[]);
        expect(labResult(game, picks)).toEqual({ passed: true, correct: picks.length });
        expect(labResult(game, picks.slice(1)).passed).toBe(false);
        expect(
          labResult(
            game,
            picks.map((_, i) => i),
          ).passed,
        ).toBe(false);
        expect(labResult(game, [...picks].reverse()).passed).toBe(game.kind === 'evidence');
        expect(labResult(game, [...picks, picks[0]]).passed).toBe(false);
        expect(labPick(game, picks, -1)).toEqual(picks);
        expect(labPick(game, picks, picks[0])).toEqual(
          game.kind === 'pair' ? picks : picks.slice(1),
        );
      }
    }
  });
});
it('incluye 24 casos sin repetir con tres dinámicas', () => {
  const games = serialWorlds.flatMap((w) => stages.map((s) => labPuzzle(w, s)));
  expect(new Set(games.map((g) => g.title)).size).toBe(24);
  expect(new Set(games.map((g) => g.clue)).size).toBe(24);
  for (const kind of ['pair', 'order', 'evidence'])
    expect(games.filter((g) => g.kind === kind)).toHaveLength(8);
});
