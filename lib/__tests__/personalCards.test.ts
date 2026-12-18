import { pendingCards, personalCard, rateCard, readCards } from '../personalCards';

describe('Tarjetas personales locales', () => {
  it('no restaura ejemplos eliminados ni sobrescribe datos dañados', () => {
    expect(readCards(null)).toHaveLength(2);
    expect(readCards('[]')).toEqual([]);
    expect(() => readCards('[{}]')).toThrow();
  });
  it('ordena por fecha, preserva el original y aplaza el repaso', () => {
    const c = personalCard('a', ' Pregunta ', ' Respuesta ');
    const ok = rateCard(c, 5);
    expect(c.front).toBe('Pregunta');
    expect(c.due).toBe(0);
    expect(pendingCards([ok, c], Date.now())).toEqual([c]);
    expect(pendingCards([ok, c], ok.due)).toEqual([c, ok]);
    expect(rateCard(ok, 5).interval).toBe(6);
    expect(rateCard(ok, 1).repetitions).toBe(0);
    expect(readCards(JSON.stringify([ok]))).toEqual([ok]);
  });
});
