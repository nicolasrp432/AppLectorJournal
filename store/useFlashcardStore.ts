import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import { migrateMemory, toLegacy, type Origin } from '../lib/cardScheduler';
import { sourceCoordinates } from '../lib/readingCards';
import {
  latestReviews,
  recordReview,
  removeReviews,
  restoreWindow,
  reviewWindow,
  type ReviewEvent,
} from '../lib/cardHistory';
import { reviewXP } from '../lib/cardSession';
import { disconnected } from '../lib/offline';
import { enqueueMutation, flushMutations, pendingMutationTables } from '../lib/taskQueue';
import { useProfileStore } from './useProfileStore';
import { useDailyMissionStore } from './useDailyMissionStore';
import type { Deck, Flashcard } from '../types/db';

interface FlashcardState {
  decks: Deck[];
  flashcards: Record<string, Flashcard[]>; // deck_id -> Flashcard[]
  isLoading: boolean;

  fetchDecks: () => Promise<void>;
  fetchCards: (deckId: string) => Promise<void>;

  createDeck: (
    name: string,
    description: string,
    color: string,
    isAIGenerated?: boolean,
  ) => Promise<Deck | null>;
  deleteDeck: (deckId: string) => Promise<void>;

  createFlashcard: (
    deckId: string,
    front: string,
    back: string,
    hint?: string,
    origin?: Origin,
  ) => Promise<Flashcard | null>;
  deleteFlashcard: (deckId: string, cardId: string) => Promise<void>;

  editFlashcard: (
    deckId: string,
    cardId: string,
    front: string,
    back: string,
    hint: string,
  ) => Promise<void>;
  updateFlashcardReview: (owner: string, event: ReviewEvent) => Promise<void>;
  finishSession: (owner: string, deckId: string, events: ReviewEvent[]) => Promise<number>;
  readerId?: string;
  bindReader: (owner: string) => void;

  reset: () => void;
}

const STARTER_DECKS: Deck[] = [
  {
    id: 'deck-starter-reading',
    user_id: 'local',
    name: '📚 Técnicas de Lectura Rápida',
    description: 'Aprende los fundamentos del neuro-aprendizaje y técnicas RSVP.',
    color: '#3B82F6',
    is_ai_generated: false,
    created_at: new Date().toISOString(),
  },
  {
    id: 'deck-starter-memory',
    user_id: 'local',
    name: '🧠 Palacio de Memoria',
    description: 'Domina los casilleros de loci, asociaciones visuales absurdas y más.',
    color: '#8B5CF6',
    is_ai_generated: false,
    created_at: new Date().toISOString(),
  },
  {
    id: 'deck-starter-focus',
    user_id: 'local',
    name: '💡 Enfoque y Productividad',
    description: 'Domina el Trabajo Profundo, la técnica Pomodoro y bloquea distracciones.',
    color: '#10B981',
    is_ai_generated: false,
    created_at: new Date().toISOString(),
  },
  {
    id: 'deck-starter-learning',
    user_id: 'local',
    name: '🌱 Neurociencia del Aprendizaje',
    description: 'Aprende cómo consolidar memoria, plasticidad y optimizar tus hábitos.',
    color: '#F59E0B',
    is_ai_generated: false,
    created_at: new Date().toISOString(),
  },
];

const STARTER_CARDS: Record<string, Flashcard[]> = {
  'deck-starter-reading': [
    {
      id: 'card-r1',
      deck_id: 'deck-starter-reading',
      front: '¿Qué es la regresión en lectura?',
      back: 'Volver a una palabra o frase anterior. Puede ser útil para aclarar una idea difícil.',
      hint: 'Hábito visual común',
      interval: 0,
      repetitions: 0,
      ease_factor: 2.5,
      next_due: new Date().toISOString(),
      created_at: new Date().toISOString(),
    },
    {
      id: 'card-r2',
      deck_id: 'deck-starter-reading',
      front: '¿Qué significa RSVP?',
      back: 'Rapid Serial Visual Presentation. Mostrar palabras individualmente en una pantalla a alta velocidad.',
      hint: 'Lectura Focalizada',
      interval: 0,
      repetitions: 0,
      ease_factor: 2.5,
      next_due: new Date().toISOString(),
      created_at: new Date().toISOString(),
    },
    {
      id: 'card-r3',
      deck_id: 'deck-starter-reading',
      front: '¿Cómo ayuda el Schulte Grid?',
      back: 'Permite practicar la búsqueda visual ordenada de números. La mejora en lectura se mide por separado.',
      hint: 'Entrenamiento ocular',
      interval: 0,
      repetitions: 0,
      ease_factor: 2.5,
      next_due: new Date().toISOString(),
      created_at: new Date().toISOString(),
    },
  ],
  'deck-starter-memory': [
    {
      id: 'card-m1',
      deck_id: 'deck-starter-memory',
      front: '¿Qué es un Locus?',
      back: 'Un lugar o punto geográfico específico dentro de tu palacio mental donde anclas un recuerdo.',
      hint: 'Unidad de almacenamiento',
      interval: 0,
      repetitions: 0,
      ease_factor: 2.5,
      next_due: new Date().toISOString(),
      created_at: new Date().toISOString(),
    },
    {
      id: 'card-m2',
      deck_id: 'deck-starter-memory',
      front: '¿Qué es la Ley del Efecto Absurdo?',
      back: 'Los recuerdos son mucho más fáciles de retener si las imágenes mentales creadas son cómicas, gigantes o físicamente imposibles.',
      hint: 'Creatividad mnemónica',
      interval: 0,
      repetitions: 0,
      ease_factor: 2.5,
      next_due: new Date().toISOString(),
      created_at: new Date().toISOString(),
    },
  ],
  'deck-starter-focus': [
    {
      id: 'card-f1',
      deck_id: 'deck-starter-focus',
      front: '¿Qué es el "Trabajo Profundo"?',
      back: 'Actividades profesionales realizadas en un estado de concentración libre de distracciones que llevan las capacidades cognitivas al límite.',
      hint: 'Cal Newport',
      interval: 0,
      repetitions: 0,
      ease_factor: 2.5,
      next_due: new Date().toISOString(),
      created_at: new Date().toISOString(),
    },
    {
      id: 'card-f2',
      deck_id: 'deck-starter-focus',
      front: '¿Qué es el "Residuo de Atención"?',
      back: 'La pérdida de rendimiento mental que ocurre cuando cambias rápidamente de una tarea a otra, dejando tu atención dividida.',
      hint: 'Efecto de la multitarea',
      interval: 0,
      repetitions: 0,
      ease_factor: 2.5,
      next_due: new Date().toISOString(),
      created_at: new Date().toISOString(),
    },
    {
      id: 'card-f3',
      deck_id: 'deck-starter-focus',
      front: '¿En qué consiste la técnica Pomodoro?',
      back: 'Dividir el tiempo de trabajo en bloques hiper-enfocados de 25 minutos separados por descansos de 5 minutos.',
      hint: 'Gestión del tiempo',
      interval: 0,
      repetitions: 0,
      ease_factor: 2.5,
      next_due: new Date().toISOString(),
      created_at: new Date().toISOString(),
    },
  ],
  'deck-starter-learning': [
    {
      id: 'card-l1',
      deck_id: 'deck-starter-learning',
      front: '¿Qué es la Neuroplasticidad?',
      back: 'La capacidad biológica del cerebro de reconfigurar sus conexiones sinápticas y crear nuevas rutas en respuesta al aprendizaje.',
      hint: 'Moldeabilidad cerebral',
      interval: 0,
      repetitions: 0,
      ease_factor: 2.5,
      next_due: new Date().toISOString(),
      created_at: new Date().toISOString(),
    },
    {
      id: 'card-l2',
      deck_id: 'deck-starter-learning',
      front: '¿Cómo consolida el cerebro los aprendizajes?',
      back: 'Principalmente durante las fases de sueño profundo (ondas lentas), podando conexiones innecesarias y fortaleciendo las relevantes.',
      hint: 'Consolidación de memoria',
      interval: 0,
      repetitions: 0,
      ease_factor: 2.5,
      next_due: new Date().toISOString(),
      created_at: new Date().toISOString(),
    },
    {
      id: 'card-l3',
      deck_id: 'deck-starter-learning',
      front: '¿Qué es la Potenciación a Largo Plazo (LTP)?',
      back: 'El fortalecimiento persistente de las sinapsis debido a patrones repetidos de actividad, base molecular de la memoria.',
      hint: 'Mecanismo sináptico',
      interval: 0,
      repetitions: 0,
      ease_factor: 2.5,
      next_due: new Date().toISOString(),
      created_at: new Date().toISOString(),
    },
  ],
};

const activeOwner = () => useProfileStore.getState().profile?.id;
const localCard = (id: string) => id.startsWith('card-');
const localDeck = (id: string) => id.startsWith('deck-');

async function restore(owner: string, cards: Flashcard[], local: boolean) {
  const logs = await latestReviews(
    owner,
    cards.map((c) => c.id),
  );
  const now = Date.now();
  return cards.map((c) => {
    const log = logs[c.id];
    const due = Date.parse(c.next_due);
    const memory =
      log && (local || log.after.due === due)
        ? log.after
        : c.memory?.due === due
          ? c.memory
          : migrateMemory(c, now);
    // Preserve fractional seconds from Postgres for the guarded first write.
    return {
      ...c,
      memory,
      next_due: due === memory.due ? c.next_due : new Date(memory.due).toISOString(),
    };
  });
}

export const useFlashcardStore = create<FlashcardState>()(
  persist(
    (set, get) => ({
      decks: STARTER_DECKS,
      flashcards: STARTER_CARDS,
      isLoading: false,

      bindReader: (owner) => {
        const state = get();
        if (state.readerId === owner) return;
        // Pre-FSRS installations have no readerId. Retain the reader's existing
        // decks on the first opening, never another reader's private cards.
        if (state.readerId || state.decks.some((d) => d.user_id !== 'local' && d.user_id !== owner))
          state.reset();
        set({ readerId: owner });
      },

      fetchDecks: async () => {
        const owner = activeOwner();
        if (!owner || owner === 'local') return;
        get().bindReader(owner);
        const active = () => activeOwner() === owner && get().readerId === owner;
        set({ isLoading: true });
        try {
          const source = get().flashcards;
          const starters = Object.fromEntries(
            await Promise.all(
              STARTER_DECKS.map(
                async (d) => [d.id, await restore(owner, source[d.id] ?? [], true)] as const,
              ),
            ),
          );
          if (!active()) return;
          if (get().flashcards === source) set({ flashcards: { ...source, ...starters } });
          if (disconnected()) return;
          await flushMutations();
          if ((await pendingMutationTables(owner)).has('flashcards') || !active()) return;
          const before = get().decks;
          const { data, error } = await supabase
            .from('decks')
            .select('*')
            .eq('user_id', owner)
            .order('created_at', { ascending: false })
            .limit(200);
          if (error || !data || !active() || get().decks !== before) return;
          set({
            decks: [
              ...before.filter((d) => localDeck(d.id)),
              ...data.filter((d) => d.user_id === owner),
            ],
          });
        } finally {
          if (active()) set({ isLoading: false });
        }
      },

      fetchCards: async (deckId) => {
        const owner = activeOwner();
        if (!owner || owner === 'local') return;
        get().bindReader(owner);
        const active = () =>
          activeOwner() === owner &&
          get().readerId === owner &&
          get().decks.some(
            (d) => d.id === deckId && (d.user_id === owner || d.id.startsWith('deck-starter-')),
          );
        if (!active()) return;
        const before = get().flashcards[deckId];
        const unchanged = () => active() && get().flashcards[deckId] === before;
        const local = before ?? [];
        set({ isLoading: true });
        try {
          let source = local;
          if (!localDeck(deckId) && !disconnected()) {
            await flushMutations();
            if (!unchanged()) return;
            if (!(await pendingMutationTables(owner)).has('flashcards')) {
              const { data, error } = await supabase
                .from('flashcards')
                .select('*')
                .eq('deck_id', deckId)
                .order('created_at', { ascending: true })
                .limit(1000);
              if (data && !error) {
                const prior = new Map(local.map((c) => [c.id, c]));
                const title = get().decks.find((d) => d.id === deckId)?.name;
                const remote: Flashcard[] = [];
                if (!unchanged()) return;
                for (const row of data) {
                  if (row.deck_id !== deckId) continue;
                  const { memo_history, memo_origin, ...fields } = row;
                  const coordinates = sourceCoordinates(memo_origin);
                  const origin = coordinates
                    ? { ...coordinates, title }
                    : prior.get(row.id)?.origin;
                  if (memo_history) {
                    await restoreWindow(
                      owner,
                      row.id,
                      deckId,
                      Date.parse(row.next_due),
                      memo_history,
                      unchanged,
                    );
                    if (!unchanged()) return;
                  }
                  remote.push({ ...fields, origin });
                }
                source = [...remote, ...local.filter((c) => localCard(c.id))];
              }
            }
          }
          if (!unchanged()) return;
          const cards = await restore(owner, source, source === local);
          if (unchanged()) set((s) => ({ flashcards: { ...s.flashcards, [deckId]: cards } }));
        } finally {
          if (active()) set({ isLoading: false });
        }
      },

      createDeck: async (name, description, color, isAIGenerated = false) => {
        const profile = useProfileStore.getState().profile;
        const localId = 'deck-local-' + Math.random().toString(36).substring(2, 9);
        const newDeck: Deck = {
          id: localId,
          user_id: profile?.id ?? 'local',
          name,
          description,
          color,
          is_ai_generated: isAIGenerated,
          created_at: new Date().toISOString(),
        };

        // Add to local state
        set((state) => ({
          decks: [newDeck, ...state.decks],
          flashcards: { ...state.flashcards, [localId]: [] },
        }));

        if (profile && profile.id !== 'local') {
          // Push to Supabase
          const { data, error } = await supabase
            .from('decks')
            .insert({
              name,
              description,
              color,
              is_ai_generated: isAIGenerated,
              user_id: profile.id,
            })
            .select()
            .single();

          if (activeOwner() !== profile.id) return null;
          if (!error && data) {
            // Replace local ID with DB ID
            const dbDeck: Deck = {
              id: data.id,
              user_id: data.user_id,
              name: data.name,
              description: data.description,
              color: data.color,
              is_ai_generated: data.is_ai_generated,
              created_at: data.created_at,
            };

            set((state) => ({
              decks: state.decks.map((d) => (d.id === localId ? dbDeck : d)),
              flashcards: {
                ...state.flashcards,
                [data.id]: state.flashcards[localId] || [],
              },
            }));

            // Delete temp key
            const updatedFC = { ...get().flashcards };
            delete updatedFC[localId];
            set({ flashcards: updatedFC });

            return dbDeck;
          }
        }

        return newDeck;
      },

      deleteDeck: async (deckId: string) => {
        const owner = get().readerId;
        const flashcards = { ...get().flashcards };
        const removed = flashcards[deckId] ?? [];
        delete flashcards[deckId];
        set((state) => ({ flashcards, decks: state.decks.filter((d) => d.id !== deckId) }));
        if (owner) await Promise.all(removed.map((c) => removeReviews(owner, c.id)));

        const profile = useProfileStore.getState().profile;
        if (profile && profile.id !== 'local' && !deckId.startsWith('deck-starter-')) {
          await supabase.from('decks').delete().eq('id', deckId);
        }
      },

      createFlashcard: async (deckId, front, back, hint = '', origin) => {
        if (
          !get().decks.some(
            (d) =>
              d.id === deckId && (d.user_id === activeOwner() || d.id.startsWith('deck-starter-')),
          )
        )
          throw Error('Reader changed');
        const localId = 'card-local-' + Math.random().toString(36).substring(2, 9);
        const newCard: Flashcard = {
          id: localId,
          origin,
          deck_id: deckId,
          front,
          back,
          hint,
          interval: 0,
          repetitions: 0,
          ease_factor: 2.5,
          next_due: new Date().toISOString(),
          created_at: new Date().toISOString(),
        };

        set((state) => ({
          flashcards: {
            ...state.flashcards,
            [deckId]: [...(state.flashcards[deckId] || []), newCard],
          },
        }));

        const profile = useProfileStore.getState().profile;
        if (profile && profile.id !== 'local' && !deckId.startsWith('deck-starter-')) {
          if (localDeck(deckId)) return newCard;
          const { data, error } = await supabase
            .from('flashcards')
            .insert({
              deck_id: deckId,
              front,
              back,
              hint,
              memo_origin: sourceCoordinates(origin),
            })
            .select()
            .single();

          if (activeOwner() !== profile.id || !get().decks.some((d) => d.id === deckId))
            return null;
          if (!error && data) {
            const dbCard: Flashcard = {
              id: data.id,
              origin,
              deck_id: data.deck_id,
              front: data.front,
              back: data.back,
              hint: data.hint,
              interval: data.interval,
              repetitions: data.repetitions,
              ease_factor: data.ease_factor,
              next_due: data.next_due,
              created_at: data.created_at,
            };

            set((state) => ({
              flashcards: {
                ...state.flashcards,
                [deckId]: (state.flashcards[deckId] || []).map((c) =>
                  c.id === localId ? dbCard : c,
                ),
              },
            }));

            return dbCard;
          }
        }

        return newCard;
      },

      deleteFlashcard: async (deckId: string, cardId: string) => {
        const owner = get().readerId;
        if (owner) await removeReviews(owner, cardId);
        if (owner !== get().readerId) return;
        set((state) => ({
          flashcards: {
            ...state.flashcards,
            [deckId]: (state.flashcards[deckId] || []).filter((c) => c.id !== cardId),
          },
        }));

        if (
          deckId.startsWith('deck-starter-') ||
          cardId.startsWith('card-') ||
          cardId.startsWith('card-local-')
        ) {
          return; // Operación estrictamente local, no invocar Supabase
        }

        const profile = useProfileStore.getState().profile;
        if (profile && profile.id !== 'local') {
          await supabase.from('flashcards').delete().eq('id', cardId);
        }
      },

      editFlashcard: async (deckId, cardId, front, back, hint) => {
        const owner = activeOwner();
        if (!owner || owner !== get().readerId) throw Error('Reader changed');
        const patch = { front: front.trim(), back: back.trim(), hint: hint.trim() };
        if (!localCard(cardId))
          await enqueueMutation({
            table: 'flashcards',
            type: 'update',
            cardOwner: owner,
            match: { id: cardId, deck_id: deckId },
            payload: patch,
          });
        if (owner !== get().readerId) return;
        set((s) => ({
          flashcards: {
            ...s.flashcards,
            [deckId]: s.flashcards[deckId].map((c) => (c.id === cardId ? { ...c, ...patch } : c)),
          },
        }));
      },

      updateFlashcardReview: async (owner, event) => {
        const { deckId, cardId } = event;
        const active = () => activeOwner() === owner && owner === get().readerId;
        const card = get().flashcards[deckId]?.find((c) => c.id === cardId);
        if (!active() || !card || event.before.due !== Date.parse(card.next_due))
          throw Error('Card changed');
        await recordReview(owner, event);
        if (!active()) return;
        const patch = toLegacy(event.after);
        if (!localCard(cardId) && !localDeck(deckId)) {
          await enqueueMutation({
            table: 'flashcards',
            type: 'update',
            cardOwner: owner,
            payload: {
              ...patch,
              memo_history: await reviewWindow(owner, event),
              memo_origin: sourceCoordinates(card.origin),
            },
            match: { id: cardId, deck_id: deckId, next_due: card.next_due },
          });
        }
        if (!active()) return;
        set((s) => ({
          flashcards: {
            ...s.flashcards,
            [deckId]: s.flashcards[deckId].map((c) =>
              c.id === cardId ? { ...c, ...patch, memory: event.after } : c,
            ),
          },
        }));
      },

      finishSession: async (owner, deckId, events) => {
        if (!events.length || owner !== activeOwner() || get().readerId !== owner) return 0;
        const xp = reviewXP(events);
        if (xp) await useProfileStore.getState().addXP(xp);
        if (!localDeck(deckId))
          await enqueueMutation({
            table: 'flashcard_sessions',
            type: 'insert',
            payload: {
              user_id: owner,
              deck_id: deckId,
              cards_reviewed: events.length,
              xp_earned: xp,
              finished_at: new Date().toISOString(),
            },
          });
        if (owner === activeOwner())
          useDailyMissionStore
            .getState()
            .incrementProgress('flashcards_review', { exerciseId: 'flashcards' });
        return xp;
      },

      reset: () =>
        set({
          readerId: undefined,
          decks: STARTER_DECKS,
          flashcards: STARTER_CARDS,
          isLoading: false,
        }),
    }),
    {
      name: 'lectorapp-flashcards',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
