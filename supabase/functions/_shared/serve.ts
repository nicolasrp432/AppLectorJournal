// Esqueleto común de las funciones de IA: sesión, lectura del cuerpo y errores.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";
import { AIError } from "./ai.ts";
import { corsHeaders, guard, jsonResponse } from "./guard.ts";

export function serveAI(run: (body: Record<string, unknown>, supabase: SupabaseClient) => Promise<unknown>) {
  serve(async (req) => {
    const origin = req.headers.get('Origin');
    const fail = (status: number, error: string) => jsonResponse({ error }, status, origin);
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(origin) });
    if (req.method !== 'POST') return fail(405, 'Se requiere POST.');
    try {
      const auth = await guard(req);
      if (auth instanceof Response) return auth;
      const body = await req.json().catch(() => null);
      if (!body || typeof body !== 'object') return fail(400, 'Formato inválido.');
      return jsonResponse(await run(body, auth.supabase), 200, origin);
    } catch (error) {
      if (error instanceof AIError) return fail(error.status, error.message);
      return fail(500, 'No se pudo completar la petición.');
    }
  });
}
