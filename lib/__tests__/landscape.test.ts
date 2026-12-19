import { harborLayout } from '../harbor';
import { valleyLayout } from '../valleyMap';
import { landmarkY, landscape } from '../landscape';
import { serialWorlds, type Journal } from '../serials';
describe.each(serialWorlds)('world %i', (world) => {
  const finish = world === 5 ? 7 : 12;
  const halfway = world === 5 ? 4 : 6;
  it('reveals only earned artwork and preserves the journey independently of seals', () => {
    for (let i = 0; i <= finish; i++) {
      expect(landscape(world, i).entries.map((s) => s.unlocked)).toEqual([
        i >= 1,
        i >= halfway,
        i === finish,
        false,
      ]);
    }
    const journal: Journal = { [world]: { seals: 4, retries: 0, stories: {} } };
    expect(landscape(world, 0, journal).entries.map((s) => s.unlocked)).toEqual([
      false,
      false,
      false,
      true,
    ]);
    expect(landscape(world, finish, journal).count).toBe(4);
    expect(landscape(world === 1 ? 2 : 1, 0, journal).count).toBe(0);
    expect(landscape(world, finish, { [world]: { seals: 3, retries: 2, stories: {} } }).count).toBe(
      3,
    );
  });
  it('keeps the focal point clear of route buttons and detours across responsive layouts', () => {
    for (const [width, height] of [
      [304, 166],
      [320, 270],
      [390, 564],
      [425, 423],
      [747, 610],
      [690, 950],
    ]) {
      const map = world === 5 ? valleyLayout(width) : harborLayout(width, height, world);
      const pins = 'extras' in map ? [...map.points, ...map.extras] : map.points;
      for (const entry of landscape(world, 0).entries) {
        for (const pin of pins) {
          const clearance =
            Math.hypot(entry.x * width - pin.x, entry.y * map.total - pin.y) -
            (width > 500 ? 38 : 33);
          expect(clearance / width).toBeGreaterThan(entry.motif === 'aurora' ? 0.065 : 0.135);
        }
      }
    }
  });
  it('keeps the landmark on screen at both extremes of a map', () => {
    for (const scene of landscape(world, 0).entries) {
      expect(scene.x).toBeGreaterThan(0);
      expect(scene.x).toBeLessThan(1);
      for (const [total, height] of [
        [2250, 610],
        [980, 360],
        [980, 1200],
      ]) {
        const y = landmarkY(scene, total, height);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(scene.y * total - y).toBeGreaterThan(0);
        expect(scene.y * total - y).toBeLessThan(height);
        expect(y).toBeLessThanOrEqual(Math.max(0, total - height));
      }
    }
  });
});
it('has 24 distinct entries and stays read-only when previewing every scene', () => {
  const journal: Journal = Object.freeze({});
  const catalog = serialWorlds.flatMap((w) => landscape(w, 0, journal).entries);
  expect(new Set(catalog.map((e) => e.title)).size).toBe(24);
  expect(new Set(catalog.map((e) => e.story)).size).toBe(24);
  expect(catalog.some((e) => e.unlocked)).toBe(false);
});
