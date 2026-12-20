import { useTrail } from '../useTrail';
import { guestCardKey, readCards } from '../../lib/personalCards';
import { saveReadingCards } from '../../lib/saveReadingCards';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFlashcardStore } from '../useFlashcardStore';
import { useProfileStore } from '../useProfileStore';
import { answerCard } from '../../lib/cardSession';
import { readReviews } from '../../lib/cardHistory';
import { pendingMutationCount, flushMutations } from '../../lib/taskQueue';
import { supabase } from '../../lib/supabase';
import { disconnected } from '../../lib/offline';
import type { Deck, Flashcard } from '../../types/db';
jest.mock('../useTrail', () => ({ useTrail: { getState: jest.fn(() => ({ owner: 'reader' })) } }));
jest.mock('expo-modules-core', () => ({
  uuid: { namespace: { url: 'url' }, v5: (name: string, ns: string) => ns + '/' + name },
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../lib/offline', () => ({ disconnected: jest.fn() }));
jest.mock('../../lib/supabase', () => ({
  supabase: { auth: { getSession: jest.fn() }, from: jest.fn() },
}));
jest.mock('../useProfileStore', () => ({ useProfileStore: { getState: jest.fn() } }));
jest.mock('../useDailyMissionStore', () => ({
  useDailyMissionStore: { getState: () => ({ incrementProgress: jest.fn() }) },
}));
const state = useFlashcardStore.getState;
const at = Date.parse('2026-12-20T12:00:00Z');
const due = '2026-12-19T10:00:00.123456Z';
const owner = 'reader';
const row = {
  id: '123',
  deck_id: 'd',
  front: 'pregunta',
  back: 'respuesta',
  hint: '',
  interval: 6,
  repetitions: 2,
  ease_factor: 2.5,
  next_due: due,
} as Flashcard;
const deck = { id: 'd', user_id: owner, name: 'mapa' } as Deck;
const xp = jest.fn();
beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  (disconnected as jest.Mock).mockReturnValue(true);
  (useProfileStore.getState as jest.Mock).mockReturnValue({ profile: { id: owner }, addXP: xp });
  state().reset();
  useFlashcardStore.setState({ decks: [deck], flashcards: { d: [row] } });
  state().bindReader(owner);
  await state().fetchCards('d');
});
it('migra sin tocar la fecha de origen, permite editar y recupera el calendario sin conexión', async () => {
  const original = state().flashcards.d[0];
  expect(original.next_due).toBe(due);
  expect(original.memory?.reps).toBe(2);
  expect(await readReviews(owner, row.id)).toEqual([]);
  const event = answerCard({ ...original, memory: original.memory! }, 'd', 1, false, at);
  await state().updateFlashcardReview(owner, event);
  await state().editFlashcard('d', original.id, 'corregida', 'otra respuesta', '');
  expect(state().flashcards.d[0]).toMatchObject({
    front: 'corregida',
    id: original.id,
    memory: event.after,
  });
  expect(await state().finishSession(owner, 'd', [event])).toBe(5);
  expect(xp).toHaveBeenCalledWith(5);
  expect(await pendingMutationCount(owner)).toBe(3);
  expect(await pendingMutationCount('another')).toBe(0);
  useFlashcardStore.setState({ flashcards: { d: [row] } });
  await state().fetchCards('d');
  expect(state().flashcards.d[0].memory).toEqual(event.after);
  expect(await readReviews(owner, row.id)).toHaveLength(1);
  await expect(state().updateFlashcardReview(owner, event)).rejects.toThrow();
});
it('protege el vencimiento remoto de otra revisión y separa propietarios', async () => {
  const c = state().flashcards.d[0];
  const event = answerCard({ ...c, memory: c.memory! }, 'd', 3, false, at);
  await state().updateFlashcardReview(owner, event);
  (disconnected as jest.Mock).mockReturnValue(false);
  const query = { eq: jest.fn().mockReturnThis(), update: jest.fn().mockReturnThis() };
  (supabase.from as jest.Mock).mockReturnValue(query);
  const session = (id: string) => ({ data: { session: { user: { id } } } });
  (supabase.auth.getSession as jest.Mock).mockResolvedValue(session('another'));
  await flushMutations();
  expect(query.update).not.toHaveBeenCalled();
  (supabase.auth.getSession as jest.Mock).mockResolvedValue(session(owner));
  await flushMutations();
  expect(query.eq).toHaveBeenCalledWith('next_due', due);
  expect(query.update).toHaveBeenCalledTimes(1);
  expect(await pendingMutationCount(owner)).toBe(0);
  state().bindReader('another');
  expect(state().flashcards.d).toBeUndefined();
  expect(await readReviews('another', row.id)).toEqual([]);
});

it('crea tarjetas del libro sin red, conserva fechas y reintenta sin mezclar lectores', async () => {
  const origin = { bookId: 'biblioteca-1', startWord: 10, endWord: 110 };
  const pairs = [{ front: '¿Qué ocurrió?', back: 'Se abrió otra caja.' }];
  const save = () => saveReadingCards(owner, 'El sábado', origin, pairs);
  expect(await save()).toBe(1);
  expect(await save()).toBe(0);
  const added = state().decks.find((d) => d.description === 'Lectura · biblioteca-1')!;
  const card = state().flashcards[added.id][0];
  expect(card.origin).toEqual({ ...origin, title: 'El sábado' });
  expect(card.memory?.reps).toBe(0);
  expect(await pendingMutationCount(owner)).toBe(1);
  const upsert = jest.fn().mockResolvedValue({ error: null });
  const from = supabase.from as jest.Mock;
  from.mockReturnValue({ upsert });
  const login = (id: string) =>
    (supabase.auth.getSession as jest.Mock).mockResolvedValue({
      data: { session: { user: { id } } },
    });
  login('otro');
  (disconnected as jest.Mock).mockReturnValue(false);
  await flushMutations();
  expect(upsert).not.toHaveBeenCalled();
  login(owner);
  upsert.mockResolvedValueOnce({ error: null }).mockRejectedValueOnce(Error('red'));
  await flushMutations();
  expect(await pendingMutationCount(owner)).toBe(1);
  await flushMutations();
  expect(await pendingMutationCount(owner)).toBe(0);
  expect(from.mock.calls.map(([table]) => table)).toEqual([
    'decks',
    'flashcards',
    'decks',
    'flashcards',
  ]);
  expect(upsert.mock.calls[1]).toEqual(upsert.mock.calls[3]);
  const [batch, config] = upsert.mock.calls[3];
  expect(config.ignoreDuplicates).toBe(true);
  expect(batch[0]).toMatchObject({ id: card.id, next_due: card.next_due, deck_id: added.id });
  expect(batch[0]).not.toHaveProperty('origin');
  expect(batch[0]).not.toHaveProperty('memory');
  expect(xp).not.toHaveBeenCalled();
});
it('no escribe las tarjetas del lector anterior tras cambiar de usuario', async () => {
  (useProfileStore.getState as jest.Mock).mockReturnValue({ profile: { id: 'otra' } });
  await expect(
    saveReadingCards(owner, 'Libro', { bookId: 'libro', startWord: 0, endWord: 50 }, [
      { front: 'a', back: 'b' },
    ]),
  ).rejects.toThrow();
  expect(await pendingMutationCount()).toBe(0);
});
it('conserva el título, la edición y la fecha de repaso de invitado sin subir nada', async () => {
  (useTrail.getState as jest.Mock).mockReturnValue({ owner: 'guest' });
  const origin = { bookId: 'texto', startWord: 0, endWord: 96 };
  const pair = { front: '¿Qué ocurrió?', back: 'Una segunda caja.' };
  const save = () => saveReadingCards('guest', 'El sábado', origin, [pair, pair]);
  expect(await save()).toBe(1);
  const first = readCards(await AsyncStorage.getItem(guestCardKey));
  expect(first[0].origin?.title).toBe('El sábado');
  first[0].due = at;
  await AsyncStorage.setItem(guestCardKey, JSON.stringify(first));
  expect(await save()).toBe(0);
  expect(readCards(await AsyncStorage.getItem(guestCardKey))[0]).toMatchObject({
    ...pair,
    due: at,
  });
  expect(await pendingMutationCount()).toBe(0);
  expect(supabase.from).not.toHaveBeenCalled();
});

it('restaura en un segundo dispositivo el calendario exacto, el reto y la posición sin enviar el fragmento', async () => {
  const source = { bookId: 'book', startWord: 7, endWord: 55, textHash: 'h_123' };
  const c = {
    ...state().flashcards.d[0],
    origin: { ...source, title: 'Nombre privado', excerpt: 'Texto privado' },
  };
  useFlashcardStore.setState({ flashcards: { d: [c] } });
  const step = answerCard({ ...c, memory: c.memory! }, 'd', 3, false, at);
  await state().updateFlashcardReview(owner, step);
  const event = {
    ...answerCard(
      { ...c, memory: step.after },
      'd',
      2,
      false,
      Math.max(step.after.due, at + 4 * 86400000),
    ),
    check: 'missed' as const,
  };
  await state().updateFlashcardReview(owner, event);
  (disconnected as jest.Mock).mockReturnValue(false);
  (supabase.auth.getSession as jest.Mock).mockResolvedValue({
    data: { session: { user: { id: owner } } },
  });
  const query = {
    eq: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    limit: jest.fn(),
  };
  (supabase.from as jest.Mock).mockReturnValue(query);
  await flushMutations();
  const updates = query.update.mock.calls;
  expect(updates).toHaveLength(2);
  const payload = updates[1][0];
  expect(payload.memo_history).toHaveLength(2);
  expect(payload.memo_origin).toEqual(source);
  expect(JSON.stringify(payload)).not.toMatch(/Texto privado|Nombre privado|pregunta|respuesta/);
  // New device with only the deck. No local review records.
  await AsyncStorage.clear();
  useFlashcardStore.setState({ flashcards: { d: [] } });
  query.limit.mockResolvedValue({ data: [{ ...row, ...payload }], error: null });
  await state().fetchCards('d');
  await state().fetchCards('d');
  const restored = state().flashcards.d[0];
  expect(restored.memory).toEqual(event.after);
  expect(restored.origin).toMatchObject(source);
  expect(restored).not.toHaveProperty('memo_history');
  expect(await readReviews(owner, c.id)).toEqual([step, event]);
  expect(await readReviews('otro', c.id)).toEqual([]);
});
