import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { edit, editionKey, restoreArchive, type Archive, type Move } from '../../lib/edition';
import { useTrail } from '../../store/useTrail';

// Encolar también al salir y volver a abrir el modal mientras se guarda.
let pending = Promise.resolve();
export function useEdition() {
  const owner = useTrail((s) => s.owner);
  const key = editionKey(owner ?? 'guest');
  const [data, set] = useState<Archive>();
  const [temporary, warn] = useState(false);
  const latest = useRef<Archive | undefined>(undefined);
  useEffect(() => {
    let live = true;
    latest.current = undefined;
    set(undefined);
    warn(false);
    pending
      .then(() => AsyncStorage.getItem(key))
      .catch(() => {
        if (live) warn(true);
        return null;
      })
      .then((raw) => {
        if (live) {
          latest.current = restoreArchive(raw);
          set(latest.current);
        }
      });
    return () => {
      live = false;
    };
  }, [key]);
  function send(action: Move) {
    if (!latest.current) return;
    const next = edit(latest.current, action);
    if (next === latest.current) return;
    latest.current = next;
    set(next);
    if (!temporary)
      pending = pending
        .then(() => AsyncStorage.setItem(key, JSON.stringify(next)))
        .catch(() => warn(true));
  }
  return { data, send, temporary };
}
