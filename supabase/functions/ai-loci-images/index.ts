import { AIError, draw, reserve } from "../_shared/ai.ts";
import { serveAI } from "../_shared/serve.ts";

serveAI(async ({ room, items, hook }, supabase) => {
  const item = Array.isArray(items) && typeof items[0] === 'string' ? items[0].trim().slice(0, 200) : '';
  const scene = typeof hook === 'string' ? hook.trim().slice(0, 1200) : '';
  if (typeof room !== 'string' || !room.trim() || room.length > 80 || (!item && !scene)) {
    throw new AIError(400, 'Faltan la habitación o la escena.');
  }
  // Sin escena escrita se usa una plantilla: así cada imagen cuesta una llamada.
  const description = scene || `Un(a) ${item.toUpperCase()} gigante levita y flota de manera misteriosa por toda la ${room.toLowerCase()}.`;
  await reserve(supabase, 'ai-loci-images');
  const imageBase64 = await draw(
    `A vibrant, detailed digital art illustration depicting a whimsical and surreal scene in a ${room.toLowerCase()}: ${description}. High quality, colorful, playful 3D render feel, clean design, no text.`,
  );
  return { description, imageBase64, mimeType: 'image/jpeg', descriptions: [{ item, description }] };
});
