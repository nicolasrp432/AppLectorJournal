import { QUESTS } from '../../constants/quests';
import { advance, DAY, freshTrail, type Entry } from '../trail';
import { valleyLayout, valleySelection } from '../valleyMap';

const record = (at: number): Entry => ({
  at,
  started: at - 60000,
  answer: 'Respuesta',
  checks: [0],
  skipped: false,
  reviews: [],
});

describe('El valle de las pistas', () => {
  it.each([280, 320, 375, 690, 760])(
    'conserva los puntos en ambas orillas con ancho %i',
    (width) => {
      const { points, total, curves } = valleyLayout(width);
      expect(points).toHaveLength(QUESTS.length);
      points.forEach(({ x, y }, i) => {
        expect(Math.min(x, width - x)).toBeGreaterThanOrEqual(Math.min(width * 0.23, 79));
        expect(Math.min(y, total - y)).toBeGreaterThanOrEqual(70);
        for (const other of points.slice(i + 1)) {
          expect(Math.hypot(x - other.x, y - other.y)).toBeGreaterThan(120);
        }
      });
      const connected = new Set([0]);
      for (const { from, to, d } of curves) {
        expect(connected.has(from)).toBe(true);
        expect(d.startsWith('M' + points[from].x + ' ' + points[from].y + ' C')).toBe(true);
        expect(d.endsWith(' ' + points[to].x + ' ' + points[to].y)).toBe(true);
        connected.add(to);
      }
      expect(connected.size).toBe(QUESTS.length);
      expect(curves.filter((c) => c.from === 0)).toHaveLength(2);
      expect(curves.filter((c) => c.from === 3)).toHaveLength(2);
    },
  );

  it('admite cualquier destino sin tener que completar los anteriores', () => {
    for (const q of QUESTS) {
      const selection = valleySelection(freshTrail(), 0, q.id);
      expect(selection.quest).toBe(q);
      expect(selection.status.filter((s) => s.active)).toHaveLength(1);
      expect(selection.status.some((s) => s.disabled)).toBe(false);
    }
  });

  it('sugiere el repaso más antiguo pero permite practicar en otra orilla', () => {
    const trail = { records: { audio: record(DAY), maleta: record(1) } };
    expect(valleySelection(trail, DAY).review).toBe(false);
    const selection = valleySelection(trail, 2 * DAY);
    expect(selection.quest.id).toBe('maleta');
    expect(selection.review).toBe(true);
    expect(selection.status.filter((s) => s.pending)).toHaveLength(2);
    expect(valleySelection(trail, 2 * DAY, 'butacas').review).toBe(false);
  });

  it('mantiene el modo del borrador aunque venza un repaso durante la partida', () => {
    const trail = advance(
      { records: { maleta: record(1) } },
      { type: 'start', id: 'maleta', order: [0, 1, 2], now: DAY },
    );
    const selection = valleySelection(trail, 2 * DAY, 'audio');
    expect(selection.quest.id).toBe('maleta');
    expect(selection.review).toBe(false);
    expect(selection.status.every((s) => s.disabled !== s.active)).toBe(true);
    expect(valleySelection(advance(trail, { type: 'discard' }), 2 * DAY).review).toBe(true);
  });

  it('deja la práctica abierta tras los dos repasos de cada historia', () => {
    const trail = freshTrail();
    for (const q of QUESTS) {
      trail.records[q.id] = { ...record(0), reviews: [record(DAY), record(7 * DAY)] };
    }
    const selection = valleySelection(trail, 8 * DAY, 'tazas');
    expect(selection.suggested).toBeUndefined();
    expect(selection.quest.id).toBe('tazas');
    expect(selection.status.every((s) => s.done && !s.pending && !s.disabled)).toBe(true);
  });
});
