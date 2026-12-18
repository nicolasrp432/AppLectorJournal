import { board, finishBoard, initialSchulte, paceStep, readings } from '../practice';
import { games, matches, practiceGame } from '../warmups';
import { frame, wordList } from '../readingModes';
describe('Práctica independiente', () => {
  it.each([1, 2, 3])('recorre exactamente el tablero del nivel %i en ambos sentidos', (level) => {
    for (const reverse of [true, false]) {
      const b = board(level, reverse);
      expect(b.total).toBe((level + 2) ** 2);
      const sequence = Array.from({ length: b.total }, (_, i) => b.target(i));
      expect(new Set(sequence).size).toBe(b.total);
      expect(sequence[0]).toBe(reverse ? b.total : 1);
      expect(sequence[b.total - 1]).toBe(reverse ? 1 : b.total);
    }
  });
  it('separa marcas por tamaño y sentido, y excluye intentos con errores', () => {
    const a = finishBoard(initialSchulte, 20, 0);
    expect(a.suggestion).toBe(2);
    const b = finishBoard(a.history, 10, 1);
    expect(b.record).toBe(false);
    const c = finishBoard({ ...b.history, reverse: true }, 19, 0);
    const d = finishBoard({ ...c.history, level: 2 }, 32, 0);
    expect(d.history.best).toEqual({ '3asc': 20, '3desc': 19, '4desc': 32 });
    expect(finishBoard(d.history, 22, 3).suggestion).toBe(1);
    expect(d.history.rounds).toBe(4);
  });
  it('mantiene cada reto resoluble al aumentar la dificultad', () => {
    for (const id of Object.keys(games))
      for (const level of [0, 1, 2])
        for (const alt of [false, true]) {
          const game = practiceGame(id, level, alt);
          for (const d of game.drills) {
            if (d.kind === 'build') {
              expect(d.correct.every((i) => !!d.tiles[i])).toBe(true);
              expect(matches(d, d.correct)).toBe(true);
              if (id === 'boss' && !d.unordered) {
                const series = game.drills[1];
                expect(series.kind === 'series' && series.cards).toEqual(
                  d.correct.map((i) => d.tiles[i]),
                );
              }
            }
          }
        }
  });
  it('limita el ritmo y muestra todo el texto a ambos extremos', () => {
    expect(paceStep(80, -20)).toBe(80);
    expect(paceStep(400, 20)).toBe(400);
    for (const r of readings) {
      expect(r.choices[r.correct]).toBeTruthy();
      const words = wordList(r.text);
      for (const mode of ['guide', 'chunk', 'rsvp', 'page'] as const)
        for (const pace of [80, 400]) {
          let pos = 0;
          while (pos < words.length) {
            const f = frame(words, pos, mode, pace);
            expect(f.next).toBeGreaterThan(pos);
            expect(f.delay).toBeGreaterThan(0);
            pos = f.next;
          }
          expect(pos).toBe(words.length);
        }
    }
  });
});

it('mantiene la posición de la guía al adaptar las líneas en móvil', () => {
  const words = wordList(readings[0].text);
  for (const length of [5, 11, 18]) {
    for (let i = 0; i < words.length; i++) {
      const f = frame(words, i, 'guide', 180, length);
      expect(f.start <= i && i < f.end).toBe(true);
      expect(f.next).toBe(i + 1);
    }
  }
});
