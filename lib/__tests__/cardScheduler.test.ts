import { createEmptyCard, fsrs, State } from 'ts-fsrs';
import { dueLabel, migrateMemory, preview, schedule, toLegacy } from '../cardScheduler';

const now = Date.parse('2026-12-20T08:13:00Z');
const minute = 60_000;
const day = 1440 * minute;
const fresh = () => migrateMemory({ interval: 0, repetitions: 0, due: now }, now);
const mature = () =>
  migrateMemory(
    { interval: 15, repetitions: 3, ease_factor: 2.5, next_due: new Date(now).toISOString() },
    now,
  );

describe('FSRS · calendario de las tarjetas', () => {
  it('conserva los vencimientos de invitados y cuentas sin crear un historial ficticio', () => {
    const guest = migrateMemory(
      { interval: 15, repetitions: 3, ease: 2.5, due: now },
      now + 4 * day,
    );
    expect(guest).toEqual(mature());
    expect(guest).toMatchObject({ state: State.Review, stability: 15, reps: 3, due: now });
    expect(guest.lastReview).toBeUndefined();
    expect(toLegacy(guest)).toEqual({
      interval: 15,
      repetitions: 3,
      ease_factor: 2.5,
      next_due: new Date(now).toISOString(),
    });
    const hard = migrateMemory({ ...toLegacy(guest), ease_factor: 1.3 }, now);
    expect(hard.difficulty).toBeGreaterThan(guest.difficulty);
    expect(hard.difficulty).toBeLessThanOrEqual(10);
  });

  it('distingue una tarjeta nueva de un fallo antiguo y repara fechas inválidas', () => {
    expect(migrateMemory({ interval: 0, repetitions: 0, due: 0 }, now)).toMatchObject({
      state: State.New,
      due: 0,
    });
    const missed = migrateMemory({ interval: 1, repetitions: 0, next_due: 'inválida' }, now);
    expect(missed).toMatchObject({ state: State.Relearning, due: now, lapses: 0 });
    expect(schedule(missed, 3, now).due).toBeGreaterThan(now);
  });

  it('aplica los pasos de aprendizaje y de reaprendizaje en minutos', () => {
    expect(schedule(fresh(), 1, now)).toMatchObject({ state: State.Learning, due: now + minute });
    const step = schedule(fresh(), 3, now);
    expect(step).toMatchObject({ state: State.Learning, due: now + 10 * minute });
    expect(schedule(step, 3, step.due).state).toBe(State.Review);
    const missed = schedule(mature(), 1, now);
    expect(missed).toMatchObject({ state: State.Relearning, lapses: 1, due: now + 10 * minute });
    expect(schedule(mature(), 2, now)).toMatchObject({ state: State.Review, lapses: 0 });
  });

  it('las cuatro previsiones coinciden con la respuesta aplicada y no cambian el original', () => {
    for (const card of [fresh(), mature(), schedule(fresh(), 3, now), schedule(mature(), 1, now)]) {
      const original = JSON.stringify(card);
      const at = card.due;
      const due = preview(Object.freeze(card), at);
      for (const grade of [1, 2, 3, 4] as const) {
        const result = schedule(card, grade, at);
        expect(result).toMatchObject({ due: due[grade], lastReview: at, reps: card.reps + 1 });
        expect(result.due).toBeGreaterThan(at);
        expect(JSON.parse(JSON.stringify(result))).toEqual(result);
      }
      expect(JSON.stringify(card)).toEqual(original);
    }
  });

  it('reproduce FSRS al 90 % incluso tras reinicios y repasos con retraso', () => {
    const reference = fsrs({
      request_retention: 0.9,
      enable_fuzz: false,
      enable_short_term: true,
      learning_steps: ['1m', '10m'],
      relearning_steps: ['10m'],
    });
    let memory = fresh();
    let expected = createEmptyCard(new Date(now));
    for (const grade of [3, 3, 2, 1, 3, 4, 3] as const) {
      const at = memory.due + (memory.state === State.Review ? 2 * day : 0);
      expected = reference.next(expected, new Date(at), grade).card;
      memory = schedule(JSON.parse(JSON.stringify(memory)), grade, at);
      expect(memory).toMatchObject({
        due: expected.due.getTime(),
        stability: expected.stability,
        difficulty: expected.difficulty,
        state: expected.state,
      });
    }
  });

  it('muestra intervalos cortos en español', () => {
    expect(
      [0, minute, 10 * minute, 60 * minute, day, 4 * day].map((t) => dueLabel(now + t, now)),
    ).toEqual(['Ahora', '1 min', '10 min', '1 h', '1 día', '4 días']);
  });
});
