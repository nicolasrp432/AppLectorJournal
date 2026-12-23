// Serves the films from R2. Only GET and HEAD, and only names written by subir.cjs, so
// a stray address never costs a read of the bucket.
const name = /^\/([a-z0-9-]+-[0-9a-f]{10}\.mp4)$/;

export default {
  async fetch(request, env) {
    if (request.method !== 'GET' && request.method !== 'HEAD')
      return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
    const key = new URL(request.url).pathname.match(name)?.[1];
    if (!key) return new Response('Not Found', { status: 404 });

    // With Workers Cache on, Cloudflare removes Range, keeps the whole film and cuts the
    // pieces itself. The range is handled here too because Safari needs it to play at all.
    const ranged = request.headers.has('Range') && !request.headers.has('If-Range');
    let film;
    try {
      film =
        request.method === 'HEAD'
          ? await env.FILMS.head(key)
          : await env.FILMS.get(key, ranged ? { range: request.headers } : undefined);
    } catch (error) {
      if (!String(error?.message).endsWith('(10039)')) throw error;
      const whole = await env.FILMS.head(key);
      return new Response('Range Not Satisfiable', {
        status: 416,
        headers: { 'Content-Range': 'bytes */' + (whole?.size ?? 0) },
      });
    }
    if (!film) return new Response('Not Found', { status: 404 });

    const headers = new Headers({
      'Content-Type': 'video/mp4',
      // The name changes whenever the film does.
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Accept-Ranges': 'bytes',
      'Access-Control-Allow-Origin': '*',
      ETag: film.httpEtag,
    });
    const { offset = 0, length = film.size } = (ranged && film.range) || {};
    const part = length < film.size;
    headers.set('Content-Length', String(part ? length : film.size));
    if (part) headers.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${film.size}`);
    return new Response(request.method === 'HEAD' ? null : film.body, {
      status: part ? 206 : 200,
      headers,
    });
  },
};
