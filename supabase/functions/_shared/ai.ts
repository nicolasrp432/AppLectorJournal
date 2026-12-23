// Cloudflare Workers AI. Es el único proveedor que recibe contenido de los
// lectores: si cambia, actualizar public/privacidad y components/ui/AIChatbot.tsx.
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";
import { JSON_ONLY, parseJson, type Task } from "./tasks.ts";

export interface Message { role: 'system' | 'user' | 'assistant'; content: string }

export class AIError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const secret = (name: string) => Deno.env.get(name)?.trim().replace(/^["']|["']$/g, '') ?? '';

// Cloudflare retira modelos con semanas de aviso. Se pueden cambiar con un
// secreto, sin desplegar código. Solo se admiten modelos alojados por Cloudflare.
function settings() {
  const account = secret('CLOUDFLARE_ACCOUNT_ID');
  const token = secret('CLOUDFLARE_AI_TOKEN');
  const text = secret('AI_TEXT_MODEL') || '@cf/google/gemma-4-26b-a4b-it';
  const image = secret('AI_IMAGE_MODEL') || '@cf/black-forest-labs/flux-1-schnell';
  const model = /^@cf\/[a-z0-9.-]+\/[a-z0-9.-]+$/i;
  if (!/^[a-f0-9]{32}$/i.test(account) || !token || !model.test(text) || !model.test(image)) return null;
  return { url: `https://api.cloudflare.com/client/v4/accounts/${account}/ai`, token, text, image };
}

export const configured = () => settings() !== null;

// No transmitir al cliente ni a los logs el cuerpo de error del proveedor.
async function call(path: string, token: string, body: unknown, timeout: number) {
  let response: Response;
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    });
  } catch {
    throw new AIError(503, 'La IA no está disponible.');
  }
  if (!response.ok) {
    console.warn('Workers AI respondió', response.status);
    throw new AIError(503, 'La IA no está disponible.');
  }
  return response.json();
}

function ready() {
  const config = settings();
  if (!config) throw new AIError(503, 'La IA no está configurada.');
  return config;
}

/** Texto completo del modelo, o null si quedó cortado o vacío. */
export async function chat(messages: Message[], maxTokens: number, schema?: unknown, timeout = 22000): Promise<string | null> {
  const { url, token, text } = ready();
  const result = await call(`${url}/v1/chat/completions`, token, {
    model: text,
    messages,
    max_completion_tokens: maxTokens,
    // Sin esto, Gemma 4 gasta la respuesta en razonamiento interno.
    chat_template_kwargs: { enable_thinking: false },
    ...(schema ? { response_format: { type: 'json_schema', json_schema: { name: 'respuesta', schema } } } : {}),
  }, timeout);
  const choice = result?.choices?.[0];
  const content = choice?.message?.content;
  return choice?.finish_reason === 'stop' && typeof content === 'string' && content.trim() ? content.trim() : null;
}

export async function runTask<T>(task: Task<T>): Promise<T> {
  const text = await chat(
    [{ role: 'system', content: JSON_ONLY }, { role: 'user', content: task.prompt }],
    task.maxTokens, task.schema, 45000,
  );
  const value = text === null ? null : task.read(parseJson(text));
  if (value === null) throw new AIError(502, 'La IA no dio una respuesta válida.');
  return value;
}

export async function draw(prompt: string): Promise<string | null> {
  const { url, token, image } = ready();
  const result = await call(`${url}/run/${image}`, token, { prompt: prompt.slice(0, 2048), steps: 4 }, 45000);
  const data = result?.result?.image;
  return typeof data === 'string' && data ? data : null;
}

/** Reserva cupo antes de llamar. Si el contador falla, no se llama a la IA. */
export async function reserve(supabase: SupabaseClient, fn: string) {
  if (!configured()) throw new AIError(503, 'La IA no está configurada.');
  const { data, error } = await supabase.rpc('lectorapp_ai_access', { p_fn: fn });
  if (!error && data === 'ok') return;
  if (!error && data === 'hour') throw new AIError(429, 'Has alcanzado el límite de esta hora.');
  if (!error && data === 'reader') throw new AIError(429, 'Has usado tu cupo de IA de hoy.');
  if (!error && data === 'global') throw new AIError(429, 'El cupo común de IA de hoy se ha agotado.');
  throw new AIError(503, 'No se pudo verificar el cupo.');
}
