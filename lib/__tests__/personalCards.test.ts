import { pendingCards, personalCard, withMemory, readCards } from '../personalCards';

import { migrateMemory, schedule } from '../cardScheduler';

describe('Tarjetas personales locales', () => {
  it('no restaura ejemplos eliminados ni sobrescribe datos dañados', () => {
    expect(readCards(null)).toHaveLength(2);
    expect(readCards('[]')).toEqual([]);
    expect(() => readCards('[{}]')).toThrow();
  });
  it('ordena por fecha, preserva el original y aplaza el repaso', () => {
    const c = personalCard('a', ' Pregunta ', ' Respuesta ');
    const now = Date.now();
    const memory = schedule(migrateMemory(c, now), 4, now);
    const ok = withMemory(c, memory);
    expect(c.front).toBe('Pregunta');
    expect(c.due).toBe(0);
    expect(pendingCards([ok, c], Date.now())).toEqual([c]);
    expect(pendingCards([ok, c], ok.due)).toEqual([c, ok]);
    expect(schedule(memory, 4, ok.due).scheduledDays).toBeGreaterThan(ok.interval);
    expect(schedule(memory, 1, ok.due).state).toBe(3);
    expect(readCards(JSON.stringify([ok]))).toEqual([ok]);
  });
});
