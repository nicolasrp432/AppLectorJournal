// Sends empty web pushes signed with VAPID (RFC 8292). With no payload there is
// nothing to encrypt and nothing about the reader leaves the server.
const curve = { name: 'ECDSA', namedCurve: 'P-256' };
const encode = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
const json = (value) => encode(new TextEncoder().encode(JSON.stringify(value)));

export async function createKeys() {
  const pair = await crypto.subtle.generateKey(curve, true, ['sign', 'verify']);
  return {
    public: encode(await crypto.subtle.exportKey('raw', pair.publicKey)),
    private: await crypto.subtle.exportKey('jwk', pair.privateKey),
  };
}

export async function signer(keys, now) {
  const { kty, crv, x, y, d } = keys.private;
  const key = await crypto.subtle.importKey('jwk', { kty, crv, x, y, d }, curve, false, ['sign']);
  const ready = new Map();
  return async (endpoint) => {
    const aud = new URL(endpoint).origin;
    if (!ready.has(aud)) {
      const body =
        json({ typ: 'JWT', alg: 'ES256' }) +
        '.' +
        json({ aud, exp: Math.floor(now / 1000) + 3600, sub: 'https://lectorapp.space' });
      const signature = await crypto.subtle.sign(
        { name: 'ECDSA', hash: 'SHA-256' },
        key,
        new TextEncoder().encode(body),
      );
      ready.set(aud, `vapid t=${body}.${encode(signature)}, k=${keys.public}`);
    }
    return ready.get(aud);
  };
}

export async function remind(req, { rpc, send, now }) {
  const reply = (status, body) => Response.json(body, { status });
  if (req.method !== 'POST') return reply(405, { error: 'POST' });
  const key = req.headers.get('x-push-key') ?? '';
  if (!/^[0-9a-f]{64}$/.test(key)) return reply(401, { error: 'key' });
  const total = { sent: 0, gone: 0, failed: 0 };
  // At most 5,000 devices an hour. More than that needs a queue.
  for (let round = 0; round < 10; round++) {
    let batch = await rpc('push_batch', { p_key: key });
    if (!batch) return reply(401, { error: 'key' });
    if (!batch.vapid) batch = await rpc('push_batch', { p_key: key, p_new: await createKeys() });
    const { vapid, endpoints } = batch;
    if (!endpoints.length) break;
    const authorize = await signer(vapid, now());
    const gone = [];
    const queue = [...endpoints];
    await Promise.all(
      Array.from({ length: 20 }, async () => {
        while (queue.length) {
          const endpoint = queue.pop();
          try {
            const response = await send(endpoint, {
              method: 'POST',
              redirect: 'manual',
              // Three hours: a reminder that arrives the next morning is noise.
              headers: {
                Authorization: await authorize(endpoint),
                TTL: '10800',
                Urgency: 'normal',
                'Content-Length': '0',
              },
              signal: AbortSignal.timeout(10000),
            });
            await response.body?.cancel();
            if (response.status === 404 || response.status === 410) gone.push(endpoint);
            else if (response.ok) total.sent++;
            else total.failed++;
          } catch {
            total.failed++;
          }
        }
      }),
    );
    if (gone.length) await rpc('push_drop', { p_key: key, p_endpoints: gone });
    total.gone += gone.length;
    if (endpoints.length < 500) break;
  }
  return reply(200, total);
}
