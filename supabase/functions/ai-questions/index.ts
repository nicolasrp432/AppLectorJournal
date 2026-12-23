import { AIError, reserve, runTask } from "../_shared/ai.ts";
import { serveAI } from "../_shared/serve.ts";
import { questionsTask } from "../_shared/tasks.ts";

serveAI(async ({ text, count = 3 }, supabase) => {
  if (typeof text !== 'string' || !text.trim() || !Number.isInteger(count) || Number(count) < 1 || Number(count) > 10) {
    throw new AIError(400, 'Texto o cantidad no válidos');
  }
  await reserve(supabase, 'ai-questions');
  return runTask(questionsTask(text, Number(count)));
});
