import { supabase } from './supabase';

export const LOCI_BUCKET = 'loci';
const WEEK = 7 * 24 * 3600;

/** `image_url` guarda una ruta de Storage. Los palacios antiguos tienen una URL completa. */
export const isStoredPath = (value?: string | null): value is string =>
  !!value && !/^(https?:|data:)/i.test(value);

/** Enlaces temporales para las rutas privadas. Si uno falla, ese lugar queda sin imagen. */
export async function signImages(values: (string | null | undefined)[]): Promise<Map<string, string>> {
  const paths = [...new Set(values.filter(isStoredPath))];
  const urls = new Map<string, string>();
  if (!paths.length) return urls;
  const { data } = await supabase.storage.from(LOCI_BUCKET).createSignedUrls(paths, WEEK);
  data?.forEach((entry) => {
    if (entry.path && entry.signedUrl) urls.set(entry.path, entry.signedUrl);
  });
  return urls;
}

/** Los avisos de cupo (429) ya vienen escritos para el lector. El resto, no. */
export function imageError(message: string): string {
  const quota = message.match(/estado 429: (.+)/s)?.[1];
  return quota
    ? `${quota.trim()} Tu escena escrita sigue sirviendo para practicar.`
    : 'No se pudo crear la imagen. Inténtalo de nuevo más tarde.';
}
