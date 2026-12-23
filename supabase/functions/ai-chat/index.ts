import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { AIError, chat, configured } from "../_shared/ai.ts";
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

    if (!configured()) return fail(503, 'Tutor no disponible.');

    // Una sola cuota antes de contactar al proveedor. Si falla el contador,
    // conservar la guía local en lugar de consumir peticiones sin límite.
    const { data: access, error } = await auth.supabase.rpc('lectorlab_tutor_access');
    if (!error && access === 'denied') return fail(402, 'El tutor requiere Premium.');
    if (!error && access === 'hour') return fail(429, 'Límite horario de consultas alcanzado.');
    if (!error && access === 'day') return fail(429, 'Límite diario de consultas alcanzado.');
    if (!error && access === 'reader') return fail(429, 'Has usado tu cupo de IA de hoy.');
    if (!error && access === 'global') return fail(429, 'El cupo común de IA de hoy se ha agotado.');
    if (error || access !== 'ok') return fail(503, 'No se pudo verificar el cupo.');

    const text = tutorReply(await chat(body, 700));
    if (!text) return fail(502, 'No se obtuvo una pista completa.');
    return jsonResponse({ text }, 200, origin);
  } catch (error) {
    if (error instanceof AIError) return fail(error.status, 'Tutor no disponible.');
    return fail(503, 'No se pudo completar la consulta.');
  }
});
