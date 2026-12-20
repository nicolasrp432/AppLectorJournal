import { Platform } from 'react-native';
import { create } from 'zustand';

const browser = Platform.OS === 'web' && typeof window !== 'undefined';
export const disconnected = () => browser && navigator.onLine === false;

type Device = { online: boolean; shell: 'preparing' | 'ready' | 'unavailable' };
export const useDevice = create<Device>(() => ({
  online: !disconnected(),
  shell: browser ? 'preparing' : 'ready',
}));

async function prepare() {
  const worker = navigator.serviceWorker;
  try {
    if (!worker || !window.isSecureContext || __DEV__) throw Error();
    const registration = await worker.register('/sw.js', { updateViaCache: 'none' });
    const check = () => {
      if (registration.active?.state === 'activated') useDevice.setState({ shell: 'ready' });
      else if (!registration.installing && !registration.waiting && !registration.active)
        useDevice.setState({ shell: 'unavailable' });
    };
    registration.installing?.addEventListener('statechange', check);
    check();
    await worker.ready;
    useDevice.setState({ shell: 'ready' });
  } catch {
    // Registration can fail offline even though an existing worker served this page.
    useDevice.setState({ shell: worker?.controller ? 'ready' : 'unavailable' });
  }
}

if (browser) {
  void prepare();
  window.addEventListener('online', () => {
    useDevice.setState({ online: true });
    void prepare();
  });
  window.addEventListener('offline', () => useDevice.setState({ online: false }));
}

// Read only the identity of a still persisted session. This selects local data,
// never substitutes for Supabase auth, authorizes a request or grants Premium.
export function localReader() {
  if (!browser) return null;
  try {
    const host = new URL(process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').hostname.split('.')[0];
    const raw = window.localStorage.getItem('sb-' + host + '-auth-token');
    const session = raw && JSON.parse(raw);
    return session?.refresh_token && session.access_token && typeof session.user?.id === 'string'
      ? (session.user.id as string)
      : null;
  } catch {
    return null;
  }
}
