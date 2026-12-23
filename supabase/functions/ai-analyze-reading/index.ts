import { AIError, reserve, runTask } from "../_shared/ai.ts";
import { serveAI } from "../_shared/serve.ts";
import { analysisTask } from "../_shared/tasks.ts";

serveAI(async ({ text }, supabase) => {
  if (typeof text !== 'string' || !text.trim()) throw new AIError(400, 'Falta el texto.');
  await reserve(supabase, 'ai-analyze-reading');
  return runTask(analysisTask(text));
});
