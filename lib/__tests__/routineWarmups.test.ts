import { scenes } from '../../constants/routineStory';
import { calendarDay } from '../activity';
import { guideSteps, stepDelay } from '../guide';
import {
  compare,
  exposures,
  flashNext,
  flashSet,
  flashStart,
  huntRung,
  huntSet,
  huntSizes,
  warmupOn,
  type Warm,
} from '../routineWarmups';

const log = (...marks: Warm[]) => marks.map((warmup) => ({ warmup }));

it('repeats the same plan every week and never the same warm-up two days running', () => {
  const monday = calendarDay(new Date(2027, 0, 4, 12).getTime());
  const days = Array.from({ length: 21 }, (_, i) => warmupOn(monday + i));
  expect(days.slice(0, 7)).toEqual(['grid', 'flash', 'hunt', 'grid', 'flash', 'hunt', 'flash']);
  expect(days.slice(7, 14)).toEqual(days.slice(0, 7));
  days.slice(1).forEach((id, i) => expect(id).not.toBe(days[i]));
});
it('compares a mark only with the same exercise at the same level', () => {
  const past = log(
    { id: 'grid', rung: 0, mark: 20 },
    { id: 'hunt', rung: 0, mark: 5 },
    { id: 'grid', rung: 0, mark: 24 },
  );
  expect(compare(past, { id: 'grid', rung: 0, mark: 19 })).toEqual({
    last: 24,
    best: 20,
    record: true,
  });
  expect(compare(past, { id: 'grid', rung: 0, mark: 20 })?.record).toBe(false);
  expect(compare(past, { id: 'grid', rung: 1, mark: 19 })).toBeUndefined();
});
it('shortens the glance after two hits and starts near the last mark', () => {
  let s = flashStart([]);
  expect(exposures[s.level]).toBe(400);
  s = flashNext(flashNext(s, true), true);
  expect(exposures[s.level]).toBe(320);
  expect(exposures[flashNext(s, false).level]).toBe(400);
  for (const e of exposures) {
    const next = flashStart(log({ id: 'flash', rung: 0, mark: e / 1000 }));
    expect(exposures[next.level]).toBeGreaterThanOrEqual(e);
  }
});
it('builds boards without repeated words', () => {
  for (let i = 0; i < 40; i++) {
    for (const { target, options } of flashSet()) {
      expect(new Set(options).size).toBe(3);
      expect(options).toContain(target);
    }
    huntSizes.forEach((size, rung) => {
      for (const { target, words } of huntSet(rung)) {
        expect(new Set(words).size).toBe(size);
        expect(words).toContain(target);
      }
    });
  }
  const hunts = (n: number) => log(...Array<Warm>(n).fill({ id: 'hunt', rung: 0, mark: 9 }));
  expect([0, 2, 3, 6, 30].map((n) => huntRung(hunts(n)))).toEqual([0, 0, 1, 2, 2]);
});
it('moves the guide through every word at the speed it announces', () => {
  for (const { text } of scenes) {
    const steps = guideSteps(text);
    expect(steps.map((s) => s.words).join(' ')).toBe(text.split(/\s+/).join(' '));
    const words = text.split(/\s+/).length;
    const time = steps.reduce((sum, s) => sum + stepDelay(s, 200), 0);
    expect(time).toBeCloseTo((words / 200) * 60000, 3);
  }
});
