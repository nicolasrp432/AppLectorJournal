import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { guard, corsHeaders as buildCors } from "../_shared/guard.ts";

serve(async (req) => {
  const origin = req.headers.get('Origin');
  const corsHeaders = buildCors(origin);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const auth = await guard(req, { fn: 'ai-questions', limit: 30, windowSec: 3600 });
  if (auth instanceof Response) return auth;

  try {
    const { text, count = 3 } = await req.json();
    if (typeof text !== 'string' || !text.trim() || !Number.isInteger(count) || count < 1 || count > 10) {
      return new Response(JSON.stringify({ error: 'Texto o cantidad no válidos' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
    const apiKey = (Deno.env.get('GEMINI_API_KEY') || Deno.env.get('EXPO_PUBLIC_GEMINI_API_KEY'))?.trim().replace(/^["']|["']$/g, "");

    if (!apiKey) {
      return new Response(JSON.stringify({ error: "GEMINI_API_KEY is not set." }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Eres un experto en comprensión lectora. Dado el siguiente texto en español, genera exactamente ${count} preguntas de comprensión.
Cada pregunta debe tener 4 opciones diferentes sin letras ni números de posición y una única respuesta correcta (índice 0-3).
Formula preguntas que se puedan resolver con el texto, incluyendo una sobre la idea central y otra que requiera inferir. No inventes datos.
Responde estrictamente con un JSON válido en el formato requerido.

Texto: ${JSON.stringify(text)}`
            }]
          }],
          systemInstruction: {
            parts: [{ text: "Eres un asistente experto que responde única y exclusivamente con un JSON válido. No uses bloques de markdown con ```json." }]
          },
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                questions: {
                  type: "ARRAY",
                  items: {
                    type: "OBJECT",
                    properties: {
                      q: { type: "STRING" },
                      opts: {
                        type: "ARRAY",
                        items: { type: "STRING" }
                      },
                      correct: { type: "INTEGER" }
                    },
                    required: ["q", "opts", "correct"]
                  }
                }
              },
              required: ["questions"]
            }
          }
        })
      }
    );

    const result = await response.json();
    if (!response.ok) {
      return new Response(JSON.stringify({ error: result }), {
        status: response.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Validate Gemini response — handle empty/blocked candidates
    const candidate = result.candidates?.[0];
    // Ningún resultado de relleno debe poder convertirse en una nota.
    const unavailable = () => new Response(JSON.stringify({ error: 'No se pudieron validar las preguntas.' }), {
      status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
    if (!candidate?.content?.parts?.[0]?.text || candidate.finishReason === 'SAFETY') return unavailable();
    let parsed;
    try {
      parsed = JSON.parse(candidate.content.parts[0].text);
    } catch {
      return unavailable();
    }
    const items = parsed?.questions;
    if (!Array.isArray(items) || items.length !== count) return unavailable();
    const seen = new Set<string>();
    for (const item of items) {
      if (!item || typeof item.q !== 'string' || !item.q.trim() ||
          !Array.isArray(item.opts) || item.opts.length !== 4 ||
          !Number.isInteger(item.correct) || item.correct < 0 || item.correct > 3) return unavailable();
      const key = item.q.trim().toLowerCase();
      const opts = item.opts.map((v: unknown) => typeof v === 'string' ? v.trim().toLowerCase() : '');
      if (seen.has(key) || opts.includes('') || new Set(opts).size !== 4 ||
          opts.every((s: string) => /^idea [a-d]$/.test(s))) return unavailable();
      seen.add(key);
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Error interno' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
