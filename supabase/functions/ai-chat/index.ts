import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { guard, corsHeaders, jsonResponse } from "../_shared/guard.ts";
import { parseTutorPayload, tutorReply } from "./tutor.ts";

serve(async (req) => {
  const origin = req.headers.get('Origin');
  const fail = (status: number, error: string) => jsonResponse({ error }, status, origin);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(origin) });
  if (req.method !== 'POST') return fail(405, 'Se requiere POST.');

  try {
    const auth = await guard(req);
    if (auth instanceof Response) return auth;

    const limit = 32768;
    if (Number(req.headers.get('Content-Length')) > limit) return fail(413, 'Consulta demasiado larga.');
    const bytes = await req.arrayBuffer();
    if (bytes.byteLength > limit) return fail(413, 'Consulta demasiado larga.');
    let body;
    try {
      body = parseTutorPayload(JSON.parse(new TextDecoder().decode(bytes)));
    } catch {
      return fail(400, 'Formato inválido.');
    }
    if (!body) return fail(400, 'Revisa la consulta y el historial.');

    const key = Deno.env.get('GEMINI_API_KEY')?.trim().replace(/^["']|["']$/g, '');
    const model = Deno.env.get('GEMINI_TUTOR_MODEL')?.trim() || 'gemini-3.5-flash-lite';
    if (!key || !/^gemini-[a-z0-9.-]+$/.test(model)) return fail(503, 'Tutor no disponible.');

    // Una sola cuota antes de contactar al proveedor. Si falla el contador,
    // conservar la guía local en lugar de consumir peticiones sin límite.
    const { data: access, error } = await auth.supabase.rpc('lectorlab_tutor_access');
    if (!error && access === 'denied') return fail(402, 'El tutor requiere Premium.');
    if (!error && access === 'hour') return fail(429, 'Límite horario de consultas alcanzado.');
    if (!error && access === 'day') return fail(429, 'Límite diario de consultas alcanzado.');
    if (error || access !== 'ok') return fail(503, 'No se pudo verificar el cupo.');

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(22000),
      },
    );
    // No transmitir mensajes internos del proveedor, preguntas ni secretos a los logs.
    if (!response.ok) return fail(503, 'Tutor no disponible.');
    const text = tutorReply(await response.json());
    if (!text) return fail(502, 'No se obtuvo una pista completa.');
    return jsonResponse({ text }, 200, origin);
  } catch {
    return fail(503, 'No se pudo completar la consulta.');
  }
});
