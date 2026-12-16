import { appendSpeech, speechSession, type DictationPhase, type SpeechEngine } from '../dictation';

function setup() {
  const calls: string[] = [];
  const updates: { phase: DictationPhase; text: string; error?: string }[] = [];
  const engine: SpeechEngine = {
    lang: '', continuous: false, interimResults: false,
    onstart: null, onresult: null, onerror: null, onend: null,
    start() { calls.push('start'); },
    stop() { calls.push('stop'); },
    abort() { calls.push('abort'); },
  };
  const session = speechSession(engine, (phase, text, error) => updates.push({ phase, text, error }));
  const result = (...words: string[]) => engine.onresult?.({ results: words.map(transcript => [{transcript}]) });
  return { calls, engine, session, updates, result, latest: () => updates[updates.length - 1] };
}

describe('Dictado', () => {
  it('mantiene el texto escrito y los saltos de línea', () => {
    expect(appendSpeech('El barco', '  zarpó. ')).toBe('El barco zarpó.');
    expect(appendSpeech('Mar\n', ' sol')).toBe('Mar\nsol');
    expect(appendSpeech('Texto  ', '   ')).toBe('Texto  ');
    expect(appendSpeech('Hoy', ', temprano')).toBe('Hoy, temprano');
  });

  it('requiere inicio explícito y no duplica segmentos al corregir una hipótesis', () => {
    const { engine, calls, session, result, latest } = setup();
    expect(calls).toEqual([]);
    session.start();
    session.start();
    engine.onstart?.();
    result('El audio', 'se envía');
    result('El audio', 'se envió');
    expect(latest().text).toBe('El audio se envió');
    session.stop();
    session.stop();
    expect(latest().phase).toBe('stopping');
    result('El audio', 'se envió tarde.');
    engine.onend?.();
    expect(latest().text).toBe('El audio se envió tarde.');
    expect(latest().phase).toBe('idle');
    expect(calls).toEqual(['start', 'stop']);
  });

  it('ignora callbacks tardíos después de cancelar y cerrar', () => {
    const { engine, calls, session, updates } = setup();
    session.start();
    const queued = engine.onresult;
    const end = engine.onend;
    session.cancel();
    session.cancel();
    queued?.({ results: [[{ transcript: 'No añadir' }]] });
    end?.();
    expect(updates.length).toBe(1);
    expect(calls).toEqual(['start', 'abort']);
  });

  it('da orientación sobre permisos y mantiene el resultado parcial si falla la red', () => {
    const a = setup();
    a.session.start();
    a.engine.onerror?.({error: 'not-allowed'});
    a.engine.onend?.();
    expect(a.latest().error?.includes('permiso')).toBe(true);
    const b = setup();
    b.session.start();
    b.engine.onstart?.();
    b.result('El mensaje');
    b.engine.onerror?.({ error: 'network' });
    expect(b.latest().phase).toBe('idle');
    expect(b.latest().text).toBe('El mensaje');
    expect(b.latest().error?.includes('conexión')).toBe(true);
  });

  it('recupera el control si el servicio se cierra sin palabras o el inicio falla', () => {
    const a = setup();
    a.session.start();
    a.engine.onend?.();
    expect(a.latest().error?.includes('voz')).toBe(true);
    const b = setup();
    b.engine.start = () => { throw new Error('inaccessible'); };
    b.session.start();
    expect(b.latest().phase).toBe('idle');
    expect(b.calls).toEqual(['abort']);
  });
});
