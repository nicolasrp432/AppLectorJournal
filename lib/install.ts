import { Platform } from 'react-native';
import { create } from 'zustand';

type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export function deviceFor(agent: string, touches: number) {
  if (/iPad|iPhone|iPod/i.test(agent) || (/Macintosh/i.test(agent) && touches > 1)) return 'ios';
  if (/Android/i.test(agent)) return 'android';
  return 'desktop';
}

const browser = Platform.OS === 'web' && typeof window !== 'undefined';
export const device = browser
  ? deviceFor(navigator.userAgent, navigator.maxTouchPoints)
  : 'desktop';
export const inApp =
  browser && /FBAN|FBAV|Instagram|; wv\)|GSA\/|TikTok/i.test(navigator.userAgent);
const standalone =
  browser &&
  (window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true);

type InstallState = {
  status: 'manual' | 'ready' | 'prompting' | 'accepted' | 'installed';
  offer: (event: InstallPrompt) => void;
  installed: () => void;
  request: () => Promise<void>;
};
export const useInstall = create<InstallState>((set, get) => {
  let pending: InstallPrompt | undefined;
  return {
    status: !browser || standalone ? 'installed' : 'manual',
    offer(event) {
      if (get().status === 'installed' || get().status === 'prompting') return;
      event.preventDefault();
      pending = event;
      set({ status: 'ready' });
    },
    installed() {
      pending = undefined;
      set({ status: 'installed' });
    },
    async request() {
      if (!pending) return;
      const event = pending;
      pending = undefined;
      set({ status: 'prompting' });
      try {
        await event.prompt();
        const { outcome } = await event.userChoice;
        if (get().status === 'prompting')
          set({ status: outcome === 'accepted' ? 'accepted' : 'manual' });
      } catch {
        if (get().status === 'prompting') set({ status: 'manual' });
      }
    },
  };
});

// The browser can offer installation before the reader opens the profile.
if (browser && !standalone) {
  window.addEventListener('beforeinstallprompt', (event) =>
    useInstall.getState().offer(event as InstallPrompt),
  );
  window.addEventListener('appinstalled', () => useInstall.getState().installed());
}
