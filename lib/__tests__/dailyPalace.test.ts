import { dailyPalace } from '../dailyPalace';

it('varía los recorridos y conserva la asociación al cambiar el orden y el nivel', () => {
  for (const level of [0, 1, 2]) {
    const routes = new Set();
    for (let round = 0; round < 30; round++) {
      const {
        drills: [scene, answer],
      } = dailyPalace(round, level);
      if (scene.kind !== 'series' || answer.kind !== 'build') throw Error('missing scene');
      routes.add(scene.cards.join('/'));
      expect(answer.correct).toHaveLength(3 + level);
      expect(new Set(answer.tiles).size).toBe(3 + level * 2);
      answer.correct.forEach((value, i) => {
        expect(i).not.toBe(value);
        expect(scene.cards[value]).toContain(answer.places?.[i]);
        expect(scene.cards[value].toLowerCase()).toContain(answer.tiles[value].toLowerCase());
      });
    }
    expect(routes.size).toBe(30);
  }
});
