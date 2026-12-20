const { test } = require('node:test');
const assert = require('node:assert/strict');
const handler = import('../supabase/functions/lectorlab-checkout/session.mjs');
const owner = 'reader',
  origin = 'http://localhost:4220';
const account = { account_id: owner, verified: true, origin: 'free', book_available: false };
const valid = {
  livemode: false,
  status: 'open',
  mode: 'subscription',
  currency: 'eur',
  amount_total: 499,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  automatic_tax: { enabled: true },
  url: 'https://checkout.stripe.com/g/pay/cs_test_example#fixture',
};
const config = { mode: 'test', origin, account: async () => account, session: async () => valid };
const request = (body = {}, headers = {}) =>
  new Request('http://localhost/', {
    method: 'POST',
    headers: { origin, authorization: 'Bearer reader', ...headers },
    body: JSON.stringify({ owner, period: 'monthly', ...body }),
  });
test('test checkout never accepts a real mode, untrusted origin or arbitrary amount', async () => {
  const { checkout } = await handler;
  assert.equal((await checkout(request(), { ...config, mode: 'live' })).status, 403);
  assert.equal(
    (await checkout(request({}, { origin: 'https://other.invalid' }), config)).status,
    403,
  );
  assert.equal((await checkout(request({}, { authorization: '' }), config)).status, 401);
  for (const body of [{ period: 'other' }, { amount: 1 }, { price: 'custom' }])
    assert.equal((await checkout(request(body), config)).status, 400);
});
test('requires a verified owner with no premium and no unclaimed book', async () => {
  const { checkout } = await handler;
  for (const patch of [
    { account_id: 'other' },
    { verified: false },
    { origin: 'subscription' },
    { origin: 'trial' },
    { origin: 'book' },
    { book_available: true },
  ]) {
    assert.equal(
      (await checkout(request(), { ...config, account: async () => ({ ...account, ...patch }) }))
        .status,
      403,
    );
  }
});
test('returns only a matching open Stripe test session with automatic tax', async () => {
  const { checkout } = await handler;
  const r = await checkout(request(), config);
  assert.deepEqual(await r.json(), { url: valid.url });
  assert.equal(r.headers.get('cache-control'), 'no-store');
  for (const patch of [
    { amount_total: 2999 },
    { currency: 'usd' },
    { automatic_tax: { enabled: false } },
    { status: 'complete' },
    { expires_at: 0 },
    { mode: 'payment' },
    { livemode: true },
    { url: 'https://other.invalid/g/pay/cs_test_fake' },
  ]) {
    assert.equal(
      (await checkout(request(), { ...config, session: async () => ({ ...valid, ...patch }) }))
        .status,
      409,
    );
  }
});
test('server retrieves the chosen price and links both Checkout and subscription to Auth', async () => {
  const { createSandboxSession } = await handler;
  for (const [period, amount, interval] of [
    ['monthly', 499, 'month'],
    ['yearly', 2999, 'year'],
  ]) {
    const calls = [];
    const opts = {
      owner,
      period,
      origin,
      key: 'rk_test_fixture',
      reserve: async () => ({
        nonce: 'bbbbbbbb-1111-4000-8000-000000000001',
        expires: valid.expires_at,
      }),
      request: async (url, init) => {
        calls.push({ url, init });
        if (init.method === 'GET')
          return Response.json({
            id: new URL(url).pathname.split('/').pop(),
            active: true,
            livemode: false,
            unit_amount: amount,
            currency: 'eur',
            recurring: { interval, interval_count: 1 },
            tax_behavior: 'inclusive',
            product: { id: 'prod_Vq5dhSVoTA1dkI', active: true, tax_code: 'txcd_10103000' },
          });
        return Response.json({ ...valid, amount_total: amount });
      },
    };
    await createSandboxSession(opts);
    const { body, headers } = calls[1].init;
    assert.equal(headers['Idempotency-Key'], 'lectorlab-test-bbbbbbbb-1111-4000-8000-000000000001');
    assert.equal(
      body.get('subscription_data[metadata][lectorlab_attempt]'),
      'bbbbbbbb-1111-4000-8000-000000000001',
    );
    assert.equal(body.get('expires_at'), String(valid.expires_at));
    await assert.rejects(
      createSandboxSession({ ...opts, reserve: async () => null }),
      /unavailable/,
    );
    assert.equal(body.get('client_reference_id'), owner);
    assert.equal(body.get('subscription_data[metadata][lectorlab_owner]'), owner);
    assert.equal(body.get('automatic_tax[enabled]'), 'true');
    assert.equal(
      body.get('line_items[0][price]'),
      period === 'monthly' ? 'price_1UoPSAHEDV8FYrLZel02I8HB' : 'price_1UoPSHHEDV8FYrLZNyz8ngKX',
    );
    assert.equal(body.get('success_url'), origin + '/premium?ensayo=fin');
    await assert.rejects(createSandboxSession({ ...opts, key: 'sk_live_fixture' }), /disabled/);
    await assert.rejects(
      createSandboxSession({ ...opts, request: async () => Response.json({ livemode: true }) }),
      /catalog/,
    );
  }
});
test('without an approved reservation the function makes no Stripe requests', async () => {
  const { createSandboxSession } = await handler;
  let calls = 0;
  await assert.rejects(
    createSandboxSession({
      owner,
      period: 'monthly',
      origin,
      key: 'rk_test_fixture',
      reserve: async () => null,
      request: async () => {
        calls++;
      },
    }),
    /unavailable/,
  );
  assert.equal(calls, 0);
});
test('distinguishes an unavailable reservation from a server failure', async () => {
  const { checkout, createSandboxSession } = await handler;
  for (const [reserve, status] of [
    [async () => null, 409],
    [
      async () => {
        throw Error('offline');
      },
      503,
    ],
  ]) {
    const response = await checkout(request(), {
      ...config,
      session: (args) => createSandboxSession({ ...args, key: 'rk_test_fixture', reserve }),
    });
    assert.equal(response.status, status);
    assert.deepEqual(await response.json(), status === 409 ? { code: 'checkout_unavailable' } : {});
  }
});
