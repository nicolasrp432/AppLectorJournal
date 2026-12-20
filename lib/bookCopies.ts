// Keep large private texts out of localStorage and the public service-worker cache.
import { Platform } from 'react-native';
import { create } from 'zustand';

export const webBooks = Platform.OS === 'web' && typeof window !== 'undefined';
export const bookKey = (owner: string, id: string) => owner + '/' + id;
export const useCopies = create<{ saved: Set<string> }>(() => ({ saved: new Set() }));
let opening: Promise<IDBDatabase> | undefined;
function database() {
  if (!opening) {
    opening = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('lectorapp-books', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('texts');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
    opening.catch(() => {
      opening = undefined;
    });
  }
  return opening;
}
async function run<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
) {
  const db = await database();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction('texts', mode);
    const req = operation(tx.objectStore('texts'));
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
  });
}
if (webBooks)
  void run('readonly', (s) => s.getAllKeys())
    .then((keys) => {
      useCopies.setState({ saved: new Set(keys.map(String)) });
    })
    .catch(() => {});
export async function readCopy(key: string): Promise<string | null> {
  if (!webBooks) return null;
  return run('readonly', (s) => s.get(key)).catch(() => null);
}
export async function writeCopy(key: string, text: string | null) {
  if (!webBooks) return true;
  try {
    await run('readwrite', (s) =>
      text === null ? (s.delete(key) as IDBRequest<any>) : s.put(text, key),
    );
    const saved = new Set(useCopies.getState().saved);
    if (text === null) saved.delete(key);
    else saved.add(key);
    useCopies.setState({ saved });
    return true;
  } catch {
    return false;
  }
}

export async function clearCopies() {
  if (!webBooks) return;
  try {
    await run('readwrite', (s) => s.clear());
    useCopies.setState({ saved: new Set() });
  } catch {
    // Metadata and access are still removed, even if the browser blocks storage.
  }
}
