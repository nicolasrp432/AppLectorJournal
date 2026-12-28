const { Buffer } = require('node:buffer');
const test = require('node:test');
const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');
globalThis.crypto ??= webcrypto;
const load = () => import('../supabase/functions/push-reminders/push.mjs');
const key = 'a'.repeat(64);
const post = (value = key) =>
  new Request('https://test.invalid', { method: 'POST', headers: { 'x-push-key': value } });
const bytes = (text) => Buffer.from(text, 'base64url');

function server(endpoints, status = () => 201) {
  const state = { vapid: null, pushes: [], dropped: [] };
  let pending = endpoints;
  state.deps = {
    now: () => 1798000000000,
    rpc: async (name, args) => {
      if (args.p_key !== key) return null;
      if (name === 'push_drop') return void state.dropped.push(...args.p_endpoints);
      state.vapid ??= args.p_new ?? null;
      if (!state.vapid) return { vapid: null, endpoints: [] };
      const batch = pending;
      pending = [];
      return { vapid: JSON.parse(JSON.stringify(state.vapid)), endpoints: batch };
    },
    send: async (url, init) => {
      state.pushes.push([url, init]);
      return new Response(null, { status: status(url) });
    },
  };
  return state;
}

test('firma cada servicio con una clave que el navegador puede comprobar', async () => {
  const { remind } = await load();
  const s = server(['https://web.push.apple.com/a', 'https://fcm.googleapis.com/fcm/send/b']);
  const response = await remind(post(), s.deps);
  assert.deepEqual(await response.json(), { sent: 2, gone: 0, failed: 0 });
  assert.equal(bytes(s.vapid.public).length, 65);
  const verify = await crypto.subtle.importKey(
    'raw', bytes(s.vapid.public), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'],
  );
  for (const [url, init] of s.pushes) {
    assert.equal(init.body, undefined);
    const [, token, k] = init.headers.Authorization.match(/^vapid t=([^,]+), k=(.+)$/);
    assert.equal(k, s.vapid.public);
    const [head, body, signature] = token.split('.');
    const claims = JSON.parse(bytes(body));
    assert.equal(claims.aud, new URL(url).origin);
    assert.ok(claims.exp > 1798000000 && claims.exp < 1798000000 + 86400);
    assert.ok(await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' }, verify, bytes(signature), Buffer.from(head + '.' + body),
    ));
  }
});
test('olvida los navegadores dados de baja y conserva los fallos pasajeros', async () => {
  const { remind } = await load();
  const s = server(['https://x/410', 'https://x/503', 'https://x/201'], (u) => +u.slice(-3));
  assert.deepEqual(await (await remind(post(), s.deps)).json(), { sent: 1, gone: 1, failed: 1 });
  assert.deepEqual(s.dropped, ['https://x/410']);
});
test('rechaza a quien no tiene la clave de la base de datos', async () => {
  const { remind } = await load();
  const s = server(['https://x/201']);
  for (const value of ['', 'x', 'b'.repeat(64)])
    assert.equal((await remind(post(value), s.deps)).status, 401);
  assert.equal(s.pushes.length, 0);
});
