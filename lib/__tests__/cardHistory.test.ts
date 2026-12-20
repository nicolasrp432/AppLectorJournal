import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  latestReviews,
  reviewWindow,
  restoreWindow,
  reviewEvidence,
  readReviews,
  recordReview,
  removeReviews,
  type ReviewEvent,
} from '../cardHistory';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

function review(id: string, at: number, cardId = 'c'): ReviewEvent {
  const before = {
    state: 0 as const,
    stability: 0,
    difficulty: 0,
    reps: 0,
    lapses: 0,
    scheduledDays: 0,
    learningSteps: 0,
    due: 0,
  };
  return {
    id,
    cardId,
    deckId: 'd',
    at,
    grade: 3,
    usedHint: false,
    before,
    after: {
      ...before,
      state: 2,
      stability: 2.5,
      difficulty: 5,
      reps: 1,
      lastReview: at,
      scheduledDays: 3,
      due: at + 259200000,
    },
  };
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

it('serializa las revisiones, descarta el doble toque y ordena por fecha real', async () => {
  const first = review('a', 100),
    later = review('b', 200);
  const calls = [
    recordReview('reader', later),
    recordReview('reader', first),
    recordReview('reader', { ...first, at: 300, grade: 1, usedHint: true }),
  ];
  const pending = readReviews('reader', 'c');
  await Promise.all(calls);
  expect(await pending).toEqual([first, later]);
  expect(AsyncStorage.setItem).toHaveBeenCalledTimes(2);
  expect(await latestReviews('reader', ['c'])).toEqual({ c: later });
});

it('aísla las cuentas incluso con IDs que contienen separadores', async () => {
  const one = review('same', 100, 'b:c'),
    two = review('same', 100, 'c');
  await Promise.all([recordReview('a', one), recordReview('a:b', two), removeReviews('a', 'b:c')]);
  expect(await readReviews('a', 'b:c')).toEqual([]);
  expect(await readReviews('a:b', 'c')).toEqual([two]);
  expect(await readReviews('guest', 'c')).toEqual([]);
});

it('recupera solo el último evento de cada tarjeta en una consulta', async () => {
  const a = review('a', 100),
    b = review('b', 150, '__proto__');
  await recordReview('reader', a);
  await recordReview('reader', b);
  jest.clearAllMocks();
  const map = await latestReviews('reader', ['c', 'missing', 'c', '__proto__']);
  expect(map.c).toEqual(a);
  expect(map['__proto__']).toEqual(b);
  expect(map.missing).toBeUndefined();
  expect(await latestReviews('reader', [])).toEqual({});
  expect(AsyncStorage.multiGet).toHaveBeenCalledTimes(1);
  expect((AsyncStorage.multiGet as jest.Mock).mock.calls[0][0]).toHaveLength(3);
});

it('conserva los datos de memoria y pistas sin guardar textos de lectura', async () => {
  const event = { ...review('test', 100), usedHint: true };
  const extra = {
    ...event,
    front: 'contenido privado',
    before: { ...event.before, excerpt: 'contenido privado' },
  };
  await recordReview('reader', extra);
  const stored = (AsyncStorage.setItem as jest.Mock).mock.calls[0][1];
  expect(stored).not.toContain('contenido privado');
  expect(await readReviews('reader', 'c')).toEqual([event]);
});

it('una escritura fallida se puede reintentar sin perder el historial', async () => {
  await recordReview('reader', review('a', 100));
  (AsyncStorage.setItem as jest.Mock).mockRejectedValueOnce(Error('quota'));
  await expect(recordReview('reader', review('b', 200))).rejects.toThrow('quota');
  await recordReview('reader', review('b', 200));
  expect(await readReviews('reader', 'c')).toEqual([review('a', 100), review('b', 200)]);
});

it('no sobrescribe datos corruptos ni acepta estados inválidos', async () => {
  const event = review('a', 100);
  await expect(recordReview('', event)).rejects.toThrow();
  await expect(
    recordReview('reader', { ...event, after: { ...event.after, due: NaN } }),
  ).rejects.toThrow();
  (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce('[[null]]');
  await expect(recordReview('reader', event)).rejects.toThrow();
  expect(AsyncStorage.setItem).not.toHaveBeenCalled();
});

it('lee registros anteriores junto a retos nuevos sin incluir texto ni mezclar propietarios', async () => {
  const original = review('primero', 10);
  const extra = { ...review('nuevo', 20), check: 'missed' as const, answer: 'respuesta privada' };
  await recordReview('a', original);
  await recordReview('a', extra);
  await AsyncStorage.setItem('lectorapp:fsrs-history:v1:a:otra', 'bad data');
  const history = await reviewEvidence('a', ['c', 'otra']);
  expect(history.get('c')?.map((r) => r.check)).toEqual([undefined, 'missed']);
  expect(history.has('otra')).toBe(false);
  expect(JSON.stringify((AsyncStorage.setItem as jest.Mock).mock.calls)).not.toContain(
    'respuesta privada',
  );
  expect((await reviewEvidence('b', ['c'])).size).toBe(0);
});

it('reconcilia respuestas simultáneas con el historial aceptado, sin mezclar tarjetas o sesiones', async () => {
  const e = review('c:0:0', 100);
  await recordReview('a', e);
  const remote = await reviewWindow('a', e);
  const due = e.after.due;
  await removeReviews('a', 'c');
  await restoreWindow('a', 'c', 'd', due, remote, () => false);
  await restoreWindow('a', 'c', 'd', due + 1, remote, () => true);
  await restoreWindow('a', 'c', 'e', due, remote, () => true);
  await restoreWindow('a', 'c', 'd', due, [['malformed']], () => true);
  expect(await readReviews('a', 'c')).toEqual([]);
  await recordReview('a', { ...e, grade: 2, at: 101, after: { ...e.after, lastReview: 101 } });
  await restoreWindow('a', 'c', 'd', due, remote, () => true);
  expect(await readReviews('a', 'c')).toEqual([e]);
});
