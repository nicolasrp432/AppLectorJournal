// Instrucciones, esquemas y validación de las tareas que devuelven JSON.
// Sin red ni Deno: scripts/compare-ai.cjs usa estas mismas tareas para medir
// la calidad de un modelo antes de cambiarlo.
export const MAX_TEXT = 8000;

export interface Task<T> {
  prompt: string;
  schema: Record<string, unknown>;
  maxTokens: number;
  /** Devuelve el resultado limpio, o null si no se puede usar. */
  read: (value: unknown) => T | null;
}

export const JSON_ONLY = 'Eres un asistente experto que responde única y exclusivamente con un JSON válido, sin bloques de markdown.';

const string = { type: 'string' };
const object = (properties: Record<string, unknown>) =>
  ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const list = (items: unknown) => ({ type: 'array', items });
const clean = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const field = (value: unknown, key: string) => (value as Record<string, unknown> | null)?.[key];

/** Corta en un espacio para no partir palabras. */
export function clip(text: string, max = MAX_TEXT) {
  const value = text.trim();
  if (value.length <= max) return value;
  const cut = value.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return cut.slice(0, space > max / 2 ? space : max);
}

export interface Question { q: string; opts: string[]; correct: number }

export function questionsTask(text: string, count: number): Task<{ questions: Question[] }> {
  return {
    prompt: `Eres un experto en comprensión lectora. Dado el siguiente texto en español, genera exactamente ${count} preguntas de comprensión.
Cada pregunta debe tener 4 opciones diferentes sin letras ni números de posición y una única respuesta correcta (índice 0-3).
Formula preguntas que se puedan resolver con el texto, incluyendo una sobre la idea central y otra que requiera inferir. No inventes datos.
Responde con un JSON con esta forma: {"questions":[{"q":"pregunta","opts":["a","b","c","d"],"correct":0}]}

Texto: ${JSON.stringify(clip(text))}`,
    schema: object({ questions: list(object({ q: string, opts: list(string), correct: { type: 'integer' } })) }),
    maxTokens: 2048,
    read(value) {
      const items = field(value, 'questions');
      if (!Array.isArray(items) || items.length !== count) return null;
      const seen = new Set<string>();
      for (const item of items) {
        if (!clean(item?.q) || !Array.isArray(item.opts) || item.opts.length !== 4 ||
            !Number.isInteger(item.correct) || item.correct < 0 || item.correct > 3) return null;
        const key = item.q.trim().toLowerCase();
        const opts = item.opts.map((v: unknown) => clean(v).toLowerCase());
        // Ningún resultado de relleno debe poder convertirse en una nota.
        if (seen.has(key) || opts.includes('') || new Set(opts).size !== 4 ||
            opts.every((s: string) => /^idea [a-d]$/.test(s))) return null;
        seen.add(key);
      }
      return { questions: items };
    },
  };
}

export interface Analysis { difficulty: string; explanation: string; suggestedWpm: number }

export function analysisTask(text: string): Task<Analysis> {
  return {
    prompt: `Analiza sintáctica y léxicamente el siguiente texto en español.
Determina su dificultad (valores posibles únicamente: "facil", "medio", "dificil"), explica por qué en una o dos frases y sugiere una velocidad RSVP inicial en palabras por minuto, entre 250 y 500, según la complejidad detectada.
Responde con un JSON con esta forma: {"difficulty":"medio","explanation":"motivo","suggestedWpm":300}

Texto: ${JSON.stringify(clip(text))}`,
    schema: object({
      difficulty: { type: 'string', enum: ['facil', 'medio', 'dificil'] },
      explanation: string,
      suggestedWpm: { type: 'integer' },
    }),
    maxTokens: 600,
    read(value) {
      const difficulty = clean(field(value, 'difficulty')).toLowerCase().replace('á', 'a').replace('í', 'i');
      const explanation = clean(field(value, 'explanation'));
      const wpm = field(value, 'suggestedWpm');
      if (!['facil', 'medio', 'dificil'].includes(difficulty) || !explanation || typeof wpm !== 'number' || !Number.isFinite(wpm)) return null;
      return { difficulty, explanation, suggestedWpm: Math.min(500, Math.max(150, Math.round(wpm))) };
    },
  };
}

export interface Card { front: string; back: string; hint: string }

export function cardsTask(text: string): Task<{ flashcards: Card[] }> {
  return {
    prompt: `Analiza el siguiente texto en español y extrae entre 5 y 10 conceptos o preguntas clave en forma de tarjetas educativas para memorizar.
Cada tarjeta tiene un "front" (pregunta o término corto), un "back" (respuesta explicativa corta) y un "hint" (pista o analogía mnemónica visual y extravagante).
Usa solo datos del texto. Responde con un JSON con esta forma: {"flashcards":[{"front":"","back":"","hint":""}]}

Texto: ${JSON.stringify(clip(text))}`,
    schema: object({ flashcards: list(object({ front: string, back: string, hint: string })) }),
    maxTokens: 2048,
    read(value) {
      const items = field(value, 'flashcards');
      if (!Array.isArray(items)) return null;
      const flashcards = items
        .map((item) => ({ front: clean(item?.front), back: clean(item?.back), hint: clean(item?.hint) }))
        .filter((card) => card.front && card.back)
        .slice(0, 10);
      return flashcards.length ? { flashcards } : null;
    },
  };
}

export interface Concept { room: string; concept: string; story: string }

export function lociTask(topic: string, theme: string, rooms: string[]): Task<{ concepts: Concept[] }> {
  return {
    prompt: `Eres un experto en mnemotecnia y en el Método de los Loci (Palacio de la Memoria).
Deseo memorizar este tema: ${JSON.stringify(topic)}.
Divide el tema exactamente en ${rooms.length} subconceptos ordenados y asocia cada uno con una habitación de mi palacio (tema: ${JSON.stringify(theme)}). Las habitaciones, en orden, son: ${JSON.stringify(rooms)}.
Para cada habitación inventa una escena de una o dos frases, absurda, cómica y muy visual, que ocurra allí y conecte el concepto con la habitación.
Responde con un JSON con esta forma: {"concepts":[{"room":"habitación","concept":"concepto breve","story":"escena"}]}`,
    schema: object({ concepts: list(object({ room: string, concept: string, story: string })) }),
    maxTokens: 2048,
    read(value) {
      const items = field(value, 'concepts');
      if (!Array.isArray(items) || items.length !== rooms.length) return null;
      // El nombre de la habitación es el del lector, no el que reescriba el modelo.
      const concepts = items.map((item, i) => ({ room: rooms[i], concept: clean(item?.concept), story: clean(item?.story) }));
      return concepts.every((c) => c.concept && c.story) ? { concepts } : null;
    },
  };
}

/** Acepta JSON puro, dentro de un bloque de código o rodeado de texto. */
export function parseJson(text: string): unknown {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(text.slice(start, end + 1)); } catch { return null; }
}
