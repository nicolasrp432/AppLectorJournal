/** Browser speech is optional. No speech engine or DOM dependency on native. */
type Results = ArrayLike<ArrayLike<{ transcript: string }>>;
export interface SpeechEngine {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: { results: Results }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type EngineConstructor = new () => SpeechEngine;
export function getSpeechEngine(): EngineConstructor | undefined {
  if (typeof window === 'undefined' || !window.isSecureContext) return;
  const host = window as unknown as {
    SpeechRecognition?: EngineConstructor;
    webkitSpeechRecognition?: EngineConstructor;
  };
  return host.SpeechRecognition ?? host.webkitSpeechRecognition;
}

export function appendSpeech(base: string, addition: string) {
  const part = addition.trim();
  const space = base && part && !/\s$/.test(base) && !/^[,.;:!?]/.test(part);
  return base + (space ? ' ' : '') + part;
}

const messages: Record<string, string> = {
  'audio-capture': 'Comprueba que el micrófono esté disponible y vuelve a intentarlo.',
  'not-allowed': 'Activa el permiso del micrófono para esta página en el navegador.',
  'service-not-allowed': 'El navegador ha bloqueado el servicio de dictado.',
  'language-not-supported': 'Este navegador no tiene dictado en español.',
  'no-speech': 'No se detectó voz. Acércate al micrófono y vuelve a intentarlo.',
  network: 'No se pudo conectar al servicio de dictado. Comprueba tu conexión.',
  aborted: 'El dictado se interrumpió.',
};

export type DictationPhase = 'idle' | 'starting' | 'listening' | 'stopping';
type Update = (phase: DictationPhase, text: string, notice?: string) => void;

/** Stage the transcript until the user accepts. stop() still permits a final
 * result, whereas cancel() invalidates even already queued callbacks. */
export function speechSession(engine: SpeechEngine, update: Update) {
  let phase: DictationPhase = 'idle';
  let closed = false;
  let transcript = '';
  let timer: ReturnType<typeof setTimeout>;
  function close(abort = false) {
    closed = true;
    clearTimeout(timer);
    engine.onstart = engine.onend = engine.onresult = engine.onerror = null;
    if (abort) {
      try { engine.abort(); } catch { /* Already closed by the browser. */ }
    }
  }
  function finish(error?: string) {
    if (closed) return;
    close(!!error);
    const reason = error || (!transcript ? 'no-speech' : '');
    update('idle', transcript, reason ? messages[reason] ?? 'No se pudo completar el dictado.' : undefined);
  }
  function stop() {
    if (closed || phase !== 'listening') return;
    phase = 'stopping';
    update(phase, transcript);
    clearTimeout(timer);
    timer = setTimeout(() => finish('aborted'), 6000);
    try { engine.stop(); } catch { finish('aborted'); }
  }
  function start() {
    if (closed || phase !== 'idle') return;
    phase = 'starting';
    update(phase, '');
    const lang = typeof navigator === 'undefined' ? '' : navigator.language;
    engine.lang = /^es(-|$)/i.test(lang) ? lang : 'es-ES';
    engine.continuous = true;
    engine.interimResults = true;
    engine.onstart = () => {
      if (closed || phase !== 'starting') return;
      phase = 'listening';
      update(phase, transcript);
      clearTimeout(timer);
      timer = setTimeout(stop, 90000);
    };
    engine.onresult = ({ results }) => {
      if (closed) return;
      // The list includes previous final segments and revised hypotheses.
      transcript = Array.from(results, r => r[0]?.transcript ?? '').reduce(appendSpeech, '');
      update(phase, transcript);
    };
    engine.onerror = e => finish(e.error);
    engine.onend = () => finish();
    timer = setTimeout(() => finish('aborted'), 30000);
    try { engine.start(); } catch { finish('aborted'); }
  }
  return { start, stop, cancel: () => { if (!closed) close(true); } };
}
