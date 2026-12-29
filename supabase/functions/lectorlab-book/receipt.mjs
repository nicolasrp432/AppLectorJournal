// The shop can only notify receipts. It never receives a Supabase admin key,
// account ID or session. The mode is independently configured on both servers.
// The term depends on the signed product, never on a number sent by the shop.
const terms = { 'despues-de-leer-128': 30, 'leer-con-criterio-completo': 365 };
export async function receiveBook(req, { secret, mode, record }) {
  const end = (status) => new Response(null, { status, headers: { 'cache-control': 'no-store' } });
  if (req.method !== 'POST') return end(405);
  if (!secret || secret.length < 32 || !['test', 'live'].includes(mode)) return end(503);
  const ts = req.headers.get('x-lectorlab-time');
  const sig = req.headers.get('x-lectorlab-signature');
  if (
    !/^\d{10}$/.test(ts) ||
    Math.abs(Date.now() / 1000 - Number(ts)) > 300 ||
    !/^[a-f0-9]{64}$/.test(sig)
  )
    return end(401);
  if (Number(req.headers.get('content-length')) > 512) return end(413);
  const reader = req.body?.getReader();
  if (!reader) return end(400);
  const buf = new Uint8Array(512);
  let length = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (length + value.length > buf.length) {
      await reader.cancel();
      return end(413);
    }
    buf.set(value, length);
    length += value.length;
  }
  const raw = new TextDecoder().decode(buf.subarray(0, length));
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  if (
    !(await crypto.subtle.verify(
      'HMAC',
      key,
      Uint8Array.from(sig.match(/../g), (v) => parseInt(v, 16)),
      enc.encode(ts + '.' + raw),
    ))
  )
    return end(401);
  let msg;
  try {
    msg = JSON.parse(raw);
  } catch {
    return end(400);
  }
  const ref = (x) => typeof x === 'string' && /^[a-f0-9]{64}$/.test(x);
  if (
    msg?.mode !== mode ||
    !Object.hasOwn(terms, msg.product) ||
    !ref(msg.charge) ||
    typeof msg.revoked !== 'boolean' ||
    (msg.revoked ? msg.buyer !== null : !ref(msg.buyer))
  )
    return end(400);
  try {
    const days = terms[msg.product];
    await record({
      p_charge: msg.charge,
      p_buyer: msg.buyer,
      p_revoked: msg.revoked,
      ...(days === 30 ? {} : { p_days: days }),
    });
    return end(204);
  } catch {
    return end(503);
  }
}
