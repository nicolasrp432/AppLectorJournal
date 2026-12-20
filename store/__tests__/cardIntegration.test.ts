import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFlashcardStore } from '../useFlashcardStore';
import { useProfileStore } from '../useProfileStore';
import { answerCard } from '../../lib/cardSession';
import { readReviews } from '../../lib/cardHistory';
import { pendingMutationCount, flushMutations } from '../../lib/taskQueue';
import { supabase } from '../../lib/supabase';
import { disconnected } from '../../lib/offline';
import type { Deck, Flashcard } from '../../types/db';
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
