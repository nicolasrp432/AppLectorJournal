import { AIError, reserve, runTask } from "../_shared/ai.ts";
import { serveAI } from "../_shared/serve.ts";
import { cardsTask, MAX_TEXT } from "../_shared/tasks.ts";

serveAI(async ({ text }, supabase) => {
  if (typeof text !== 'string' || !text.trim()) throw new AIError(400, 'Falta el texto.');
  // Recortar en silencio dejaría sin tarjetas una parte que el lector espera.
  if (text.trim().length > MAX_TEXT) throw new AIError(413, `El texto supera los ${MAX_TEXT} caracteres.`);
  await reserve(supabase, 'ai-flashcards');
  return runTask(cardsTask(text));
});
