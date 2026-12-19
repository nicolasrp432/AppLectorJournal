import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import { enqueueMutation } from '../lib/taskQueue';
import type { LibraryItem } from '../types/db';

// Columnas "ligeras" para listar la biblioteca SIN traer `content` (que puede ser
// un libro entero). El contenido se carga bajo demanda al abrir el lector.
const LIST_COLUMNS =
  'id,user_id,kind,title,author,words,progress,last_read_at,cover_color,cover_url,source,created_at';
// Sin `cover_url`, para entornos donde aún no se aplicó la migración 008 (la
// columna no existe). Evita que el listado falle con 400 en bucle.
const LIST_COLUMNS_BASE =
  'id,user_id,kind,title,author,words,progress,last_read_at,cover_color,source,created_at';

// Ejecuta el SELECT con cover_url y, si la columna no existe todavía, reintenta
// sin ella. Devuelve las filas o null.
async function selectLibraryPage(
  build: (cols: string) => PromiseLike<{ data: any; error: any }>,
): Promise<LibraryItem[] | null> {
  let res = await build(LIST_COLUMNS);
  if (res.error && /cover_url/i.test(res.error.message || '')) {
    res = await build(LIST_COLUMNS_BASE);
  }
  return (res.data as LibraryItem[]) ?? null;
}

// Primera página de la biblioteca; el resto se trae con fetchMore ("Cargar más").
const PAGE_SIZE = 50;

const DEFAULT_LIBRARY: LibraryItem[] = [
  { id: 'l1', user_id: 'local', kind: 'book',  title: 'El cerebro lector',          author: 'S. Dehaene',  content: null, words: 95000,  progress: 0.34, last_read_at: null, cover_color: '#3B82F6', cover_url: null, source: 'catalog', created_at: '' },
  { id: 'l2', user_id: 'local', kind: 'book',  title: 'Atomic Habits',              author: 'J. Clear',    content: null, words: 70000,  progress: 0.78, last_read_at: null, cover_color: '#22C55E', cover_url: null, source: 'catalog', created_at: '' },
  { id: 'l3', user_id: 'local', kind: 'book',  title: 'Sapiens',                    author: 'Y. N. Harari', content: null, words: 130000, progress: 0.12, last_read_at: null, cover_color: '#F97316', cover_url: null, source: 'catalog', created_at: '' },
  { id: 'l4', user_id: 'local', kind: 'text',  title: 'Ensayo: Atención sostenida', author: 'Investigación 2024', content: null, words: 850, progress: 0, last_read_at: null, cover_color: '#8B5CF6', cover_url: null, source: 'custom', created_at: '' },
];

interface LibraryState {
  items: LibraryItem[];
  hasMore: boolean;
  isLoadingMore: boolean;
  list: () => LibraryItem[];
  get: (id: string) => LibraryItem | undefined;
  insert: (item: Omit<LibraryItem, 'id' | 'user_id' | 'created_at'>) => Promise<LibraryItem>;
  update: (id: string, patch: Partial<LibraryItem>) => Promise<void>;
  remove: (id: string) => Promise<void>;
  fetchAll: (userId: string, active?: () => boolean) => Promise<boolean>;
  fetchMore: (userId: string) => Promise<void>;
  ensureContent: (id: string) => Promise<string | null>;
  reset: () => void;
}

export const useLibraryStore = create<LibraryState>()(
  persist(
    (set, get) => ({
      items: DEFAULT_LIBRARY,
      hasMore: true,
      isLoadingMore: false,
      reset: () => set({ items: DEFAULT_LIBRARY, hasMore: true, isLoadingMore: false }),

      list: () => get().items,

      get: (id: string) => get().items.find(b => b.id === id),

      insert: async (item) => {
        const user=(await supabase.auth.getSession()).data.session?.user;
        if(!user) throw Error('Inicia sesión para guardar el texto.');
        const row:LibraryItem={...item,id:'l_'+Date.now()+'_'+Math.random().toString(36).slice(2),user_id:user.id,created_at:new Date().toISOString()};
        const {error}=await supabase.from('library_items').insert(row).select('id').single();
        if(error || (await supabase.auth.getSession()).data.session?.user.id!==user.id) throw Error('No se pudo guardar el texto.');
        set(s=>({items:[row,...s.items.filter(x=>x.id!==row.id)]}));
        return row;
      },

      update: async (id: string, patch: Partial<LibraryItem>) => {
        set(s => ({ items: s.items.map(b => b.id === id ? { ...b, ...patch } : b) }));
        const { data: session } = await supabase.auth.getSession();
        if (session.session) {
          await enqueueMutation({
            table: 'library_items',
            type: 'update',
            payload: patch,
            match: { id },
          });
        }
      },

      remove: async (id: string) => {
        set(s => ({ items: s.items.filter(b => b.id !== id) }));
        const { data: session } = await supabase.auth.getSession();
        if (session.session) {
          await enqueueMutation({
            table: 'library_items',
            type: 'delete',
            match: { id },
          });
        }
      },

      fetchAll: async (userId, active = () => true) => {
        const before = get().items;
        const previous = before.filter(b => b.user_id === userId);
        // Keep already loaded pages when returning from another window.
        const limit = Math.max(PAGE_SIZE, Math.ceil(previous.length / PAGE_SIZE) * PAGE_SIZE);
        // Lista ligera (sin `content`), más recientes primero.
        // Preservamos el `content` que ya tengamos en memoria/AsyncStorage para no
        // perder la lectura offline ni re-descargar libros.
        const data = await selectLibraryPage((cols) =>
          supabase
            .from('library_items')
            .select(cols)
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .range(0, limit - 1),
        );
        if (!data || !active() || get().items !== before) return false;
        if (data.some(row => row.user_id !== userId)) return false;
        const prev = new Map(previous.map(b => [b.id, b]));
        set({
          items: data.map(row => ({
            ...row,
            content: prev.get(row.id)?.content ?? null,
          })),
          hasMore: data.length === limit,
        });
        return true;
      },

      fetchMore: async (userId: string) => {
        if (get().isLoadingMore || !get().hasMore) return;
        const dated = get().items.filter(b => b.created_at);
        if (dated.length === 0) return;
        const oldest = dated.reduce(
          (min, b) => (b.created_at < min ? b.created_at : min),
          dated[0].created_at,
        );

        set({ isLoadingMore: true });
        try {
          const data = await selectLibraryPage((cols) =>
            supabase
              .from('library_items')
              .select(cols)
              .eq('user_id', userId)
              .order('created_at', { ascending: false })
              .lt('created_at', oldest)
              .range(0, PAGE_SIZE - 1),
          );
          if (data && (await supabase.auth.getSession()).data.session?.user.id === userId) {
            const existingIds = new Set(get().items.map(b => b.id));
            const fresh = (data as LibraryItem[])
              .filter(row => !existingIds.has(row.id))
              .map(row => ({ ...row, content: null }));
            set({
              items: [...get().items, ...fresh],
              hasMore: data.length === PAGE_SIZE,
            });
          }
        } finally {
          set({ isLoadingMore: false });
        }
      },

      ensureContent: async (id: string) => {
        const item = get().items.find(b => b.id === id);
        if (item && item.content != null) return item.content;
        const { data } = await supabase
          .from('library_items')
          .select('content')
          .eq('id', id)
          .maybeSingle();
        const content = (data as { content: string | null } | null)?.content ?? null;
        if (content != null) {
          set(s => ({ items: s.items.map(b => b.id === id ? { ...b, content } : b) }));
        }
        return content;
      },
    }),
    { name: 'lectorapp-library', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
