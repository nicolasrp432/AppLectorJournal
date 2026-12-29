const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID, createHmac } = require('node:crypto');
const secret = randomUUID();
const receipt = {
  mode: 'test',
  product: 'despues-de-leer-128',
  charge: 'a'.repeat(64),
  buyer: 'b'.repeat(64),
  revoked: false,
};
async function send(msg = receipt, patch = {}, delay = 0, signer = secret) {
  const { receiveBook } = await import('../supabase/functions/lectorlab-book/receipt.mjs');
  const body = JSON.stringify(msg);
  const ts = Math.floor(Date.now() / 1000) - delay;
  const signature = createHmac('sha256', signer)
    .update(ts + '.' + body)
    .digest('hex');
  const req = new Request('http://localhost/', {
    method: 'POST',
    body,
    headers: { 'x-lectorlab-time': String(ts), 'x-lectorlab-signature': signature },
  });
  return (
    await receiveBook(req, {
      secret,
      mode: 'test',
      record: () => {
        throw Error('unexpected');
      },
      ...patch,
    })
  ).status;
}
test('book bridge rejects untrusted, oversized, stale or mixed-mode notifications', async () => {
  assert.equal(await send(receipt, {}, 0, randomUUID()), 401);
  assert.equal(await send(receipt, {}, 400), 401);
  assert.equal(await send(receipt, { secret: null }), 503);
  assert.equal(await send(receipt, { mode: 'live' }), 400);
  assert.equal(await send({ ...receipt, buyer: null }), 400);
  assert.equal(await send({ ...receipt, charge: 'z'.repeat(600) }), 413);
  assert.equal(await send({ ...receipt, product: 'otro' }), 400);
  assert.equal(await send(receipt), 503);
});
test('only the purchase reference, buyer fingerprint and revocation reach the RPC', async () => {
  const results = [];
  const opts = { record: (args) => results.push(args) };
  assert.equal(await send({ ...receipt, owner: 'not trusted', days: 1000 }, opts), 204);
  assert.equal(await send({ ...receipt, revoked: true, buyer: null }, opts), 204);
  assert.deepEqual(results, [
    { p_buyer: receipt.buyer, p_charge: receipt.charge, p_revoked: false },
    { p_buyer: null, p_charge: receipt.charge, p_revoked: true },
  ]);
});
test('the complete course grants twelve months from its signed product', async () => {
  const results = [];
  const opts = { record: (args) => results.push(args) };
  const course = { ...receipt, product: 'leer-con-criterio-completo', days: 9000 };
  assert.equal(await send(course, opts), 204);
  assert.equal(await send({ ...course, revoked: true, buyer: null }, opts), 204);
  assert.deepEqual(
    results.map((r) => r.p_days),
    [365, 365],
  );
  assert.equal(await send({ ...course, product: 'toString' }, opts), 400);
});
