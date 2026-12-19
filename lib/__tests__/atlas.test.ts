import { extraWorlds } from '../worlds';
import { cameraY, chapters, harborLayout, isDetour, trace } from '../harbor';

describe.each(extraWorlds)('Atlas · mundo %i', (world) => {
  it.each([
    [304, 166],
    [320, 280],
    [390, 512],
    [768, 640],
    [690, 960],
  ])('keeps main and optional stops reachable at %i × %i', (width, height) => {
    const { points, curves, extras, total } = harborLayout(width, height, world);
    expect(points).toHaveLength(12);
    expect(curves).toHaveLength(11);
    expect(chapters[world]).toHaveLength(3);
    expect(new Set(extras.map((b) => b.game)).size).toBe(2);
    for (const b of extras) {
      expect(isDetour(b.game)).toBe(true);
      expect(Math.min(b.x, width - b.x)).toBeGreaterThanOrEqual(Math.min(width * 0.19, 69));
      for (const p of points) {
        expect(Math.hypot(p.x - b.x, p.y - b.y)).toBeGreaterThan(76);
      }
    }
    for (const p of points) {
      const offset = p.y - cameraY(p.y, height, total);
      expect(Math.min(offset, height - offset)).toBeGreaterThan(38);
    }
    curves.forEach((c, i) => {
      let prior = points[i].y;
      for (let j = 0; j <= 32; j++) {
        const { tip, d } = trace(c, j / 32, world);
        expect(tip.y).toBeGreaterThanOrEqual(prior - 1e-6);
        expect(Math.min(tip.x, width - tip.x)).toBeGreaterThan(23);
        expect(d.endsWith(tip.x + ' ' + tip.y)).toBe(true);
        prior = tip.y;
      }
      const { tip } = trace(c, 1, world);
      expect(tip.x).toBeCloseTo(points[i + 1].x);
      expect(tip.y).toBeCloseTo(points[i + 1].y);
    });
  });
});
it('keeps each itinerary distinct and stable across visits', () => {
  const routes = ([1, ...extraWorlds] as const).map((w) => {
    const route = harborLayout(390, 500, w);
    expect(route).toEqual(harborLayout(390, 500, w));
    return JSON.stringify(route.points);
  });
  expect(new Set(routes).size).toBe(5);
});
