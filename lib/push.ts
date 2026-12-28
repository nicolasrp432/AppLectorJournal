import { Platform } from 'react-native';
import { supabase } from './supabase';

// The daily reminder of the web app. Native apps schedule theirs in notifications.ts.
export type PushSupport = 'none' | 'install' | 'blocked' | 'ready';
const notes = 'lectorapp-aviso';

export function pushSupport(): PushSupport {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return 'none';
  if ('PushManager' in window && 'Notification' in window && navigator.serviceWorker)
    return Notification.permission === 'denied' ? 'blocked' : 'ready';
  // Safari on iPhone and iPad only offers notices to installed apps.
  const apple =
    /iPhone|iPad/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return apple ? 'install' : 'none';
}

async function subscription() {
  const registration = await navigator.serviceWorker.getRegistration();
  return registration?.pushManager.getSubscription();
}

// The hour set in this browser for the signed-in account, or null.
export async function reminderHour(): Promise<number | null> {
  if (pushSupport() !== 'ready') return null;
  const current = await subscription();
  if (!current) return null;
  const { data, error } = await supabase
    .from('push_reminders')
    .select('hour')
    .eq('endpoint', current.endpoint)
    .maybeSingle();
  if (error) throw error;
  return data?.hour ?? null;
}

const same = (buffer: ArrayBuffer | null | undefined, key: Uint8Array) =>
  !!buffer && new Uint8Array(buffer).every((b, i) => b === key[i]);

// Call it from a press: browsers only ask for permission right after one.
export async function setReminder(hour: number): Promise<'on' | 'refused'> {
  if ((await Notification.requestPermission()) !== 'granted') return 'refused';
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) throw Error('No worker');
  const { data, error } = await supabase.rpc('push_public_key');
  if (error || typeof data !== 'string') throw error ?? Error('No key');
  const text = atob(data.replace(/-/g, '+').replace(/_/g, '/'));
  const key = Uint8Array.from(text, (c) => c.charCodeAt(0));
  let current = await registration.pushManager.getSubscription();
  if (current && !same(current.options.applicationServerKey, key)) {
    await current.unsubscribe();
    current = null;
  }
  current ??= await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: key,
  });
  const saved = await supabase.rpc('save_push_reminder', {
    p_endpoint: current.endpoint,
    p_hour: hour,
    p_zone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Madrid',
  });
  if (saved.error) throw saved.error;
  return 'on';
}

export async function removeReminder() {
  if (Platform.OS !== 'web' || pushSupport() === 'none' || pushSupport() === 'install') return;
  const current = await subscription();
  if (current) {
    // Forgotten by the browser first: even if the server cannot be reached, no
    // more notices arrive, and it drops the address on its next try.
    const { endpoint } = current;
    await current.unsubscribe();
    await supabase.from('push_reminders').delete().eq('endpoint', endpoint);
  }
  await caches.delete(notes);
}

// The question the next session answers, for the notice to show. It stays in this
// browser: the server only says that it is time.
export function noteForReminder(text: string) {
  if (pushSupport() !== 'ready' || Notification.permission !== 'granted') return;
  void caches
    .open(notes)
    .then((cache) => cache.put('/aviso', new Response(text)))
    .catch(() => {});
}
