import { cameraY, harborLayout, trace } from '../harbor';
import { coastSteps } from '../../components/quests/coastSteps';
describe.each([
  [320, 267],
  [390, 564],
  [425, 423],
  [747, 610],
  [690, 950],
  [304, 166],
])('Mapa %i × %i', (width, height) => {
  const { points, curves, total, extras } = harborLayout(width, height);
  it('respects the saved step order and keeps each destination reachable', () => {
    expect(points).toHaveLength(coastSteps.length);
    expect(curves.length).toBe(points.length - 1);
    points.forEach(({ x, y }, i) => {
      const top = cameraY(y, height, total);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(top + height).toBeLessThanOrEqual(total + 0.001);
      expect(y - top).toBeGreaterThan(38);
      expect(y - top).toBeLessThan(height - 38);
      expect(Math.min(x, width - x)).toBeGreaterThan(38);
      if (i) expect(y - points[i - 1].y).toBeGreaterThan(75);
    });
    for (const b of extras) {
      expect(b.y).toBeGreaterThan(points[b.from].y);
      expect(b.y).toBeLessThan(points[b.from + 1].y);
      for (const p of points) expect(Math.hypot(p.x - b.x, p.y - b.y)).toBeGreaterThan(72);
    }
  });
  it('draws the line to the exact guide position without backtracking', () => {
    curves.forEach((c, i) => {
      expect(trace(c, 0).tip).toEqual(points[i]);
      const dest = trace(c, 1).tip;
      expect(dest.x).toBeCloseTo(points[i + 1].x);
      expect(dest.y).toBeCloseTo(points[i + 1].y);
      let prior = points[i].y;
      for (let j = 1; j <= 20; j++) {
        const { tip, d } = trace(c, j / 20);
        expect(tip.y).toBeGreaterThan(prior);
        expect(d.endsWith(tip.x + ' ' + tip.y)).toBe(true);
        prior = tip.y;
      }
    });
  });
});
