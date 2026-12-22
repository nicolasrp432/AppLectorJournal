// Reads a lesson with a voice the device already has. No request leaves the device for
// local voices, and the control stays hidden when there is no Spanish voice.
const speech = () =>
  typeof window === 'undefined' || !('speechSynthesis' in window)
    ? undefined
    : window.speechSynthesis;

export function pickVoice<T extends { lang: string; localService: boolean; name: string }>(
  voices: readonly T[],
) {
  const score = (v: T) =>
    (/^es[-_]ES/i.test(v.lang) ? 4 : 2) +
    (v.localService ? 3 : 0) +
    (/natural|premium|enhanced|mejorada|siri/i.test(v.name) ? 2 : 0);
  return voices.filter((v) => /^es([-_]|$)/i.test(v.lang)).sort((a, b) => score(b) - score(a))[0];
}
export const spanishVoice = () => pickVoice(speech()?.getVoices() ?? []);
export function onVoices(listener: () => void) {
  const s = speech();
  s?.addEventListener?.('voiceschanged', listener);
  return () => s?.removeEventListener?.('voiceschanged', listener);
}
let pending: ReturnType<typeof setTimeout> | undefined;
export function hush() {
  clearTimeout(pending);
  speech()?.cancel();
}
export function say(text: string, speed: number) {
  const s = speech(),
    voice = spanishVoice();
  if (!s || !voice) return;
  hush();
  // Chrome drops a line queued in the same tick as cancel().
  pending = setTimeout(() => {
    const line = new SpeechSynthesisUtterance(text);
    line.voice = voice;
    line.lang = voice.lang;
    line.rate = Math.min(2, 1.04 * speed);
    s.speak(line);
  }, 40);
}
