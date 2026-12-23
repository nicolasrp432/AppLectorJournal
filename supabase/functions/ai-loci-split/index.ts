import { AIError, reserve, runTask } from "../_shared/ai.ts";
import { serveAI } from "../_shared/serve.ts";
import { lociTask } from "../_shared/tasks.ts";

serveAI(async ({ topic, theme, rooms }, supabase) => {
  if (typeof topic !== 'string' || !topic.trim() || topic.length > 1000 ||
      !Array.isArray(rooms) || !rooms.length || rooms.length > 12 ||
      !rooms.every((room) => typeof room === 'string' && room.trim() && room.length <= 80)) {
    throw new AIError(400, 'Revisa el tema y las habitaciones.');
  }
  await reserve(supabase, 'ai-loci-split');
  return runTask(lociTask(topic.trim(), typeof theme === 'string' ? theme.slice(0, 80) : '', rooms));
});
