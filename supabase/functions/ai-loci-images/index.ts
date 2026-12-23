import { AIError, draw, reserve } from "../_shared/ai.ts";
import { serveAI } from "../_shared/serve.ts";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const WEEK = 7 * 24 * 3600;

// Dibuja la escena de un lugar y la guarda en la carpeta privada del lector.
serveAI(async ({ memoryId }, supabase) => {
  if (typeof memoryId !== 'string' || !UUID.test(memoryId)) throw new AIError(400, 'Falta el lugar del palacio.');
  // RLS: solo devuelve la fila si es del lector que llama.
  const { data: memory } = await supabase.from('loci_memories')
    .select('user_id, room, item, story').eq('id', memoryId).maybeSingle();
  if (!memory) throw new AIError(404, 'No se encontró ese lugar en tus palacios.');

  const room = String(memory.room ?? '').trim().slice(0, 80).toLowerCase();
  const item = String(memory.item ?? '').trim().slice(0, 200);
  const scene = String(memory.story ?? '').trim().slice(0, 1200) || `${item} gigante que flota por todo el lugar`;
  await reserve(supabase, 'ai-loci-images');
  const image = await draw(
    `A vibrant, detailed digital art illustration depicting a whimsical and surreal scene in a ${room}, featuring ${item}: ${scene}. High quality, colorful, playful 3D render feel, clean design, no text.`,
  );
  if (!image) throw new AIError(502, 'La IA no devolvió una imagen.');

  const path = `${memory.user_id}/${memoryId}.jpg`;
  const bucket = supabase.storage.from('loci');
  const bytes = Uint8Array.from(atob(image), (c) => c.charCodeAt(0));
  const { error: upload } = await bucket.upload(path, bytes, { contentType: 'image/jpeg', upsert: true });
  if (upload) throw new AIError(500, 'No se pudo guardar la imagen.');
  const { data: saved } = await supabase.from('loci_memories')
    .update({ image_url: path }).eq('id', memoryId).select('id');
  const { data: signed } = await bucket.createSignedUrl(path, WEEK);
  if (!saved?.length || !signed) throw new AIError(500, 'No se pudo guardar la imagen.');
  return { url: signed.signedUrl };
});
