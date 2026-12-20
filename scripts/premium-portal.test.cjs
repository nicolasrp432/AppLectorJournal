const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const owner = randomUUID(),
  ref = randomUUID(),
  origin = 'http://localhost:4220';
const row = {
  ref,
  period: 'monthly',
  status: 'active',
  customer_id: 'cus_1',
  subscription_id: 'sub_1',
  ending: false,
  paid_until: '2027-01-20T00:00:00Z',
  changed_at: 103,
};
const sub = {
  id: 'sub_1',
  status: 'active',
  customer: 'cus_1',
  livemode: false,
  metadata: { lectorlab_sku: 'lectorapp_premium', lectorlab_owner: owner },
  items: {
    data: [
      {
        quantity: 1,
        price: { product: 'prod_Vq5dhSVoTA1dkI', id: 'price_1UoPSAHEDV8FYrLZel02I8HB' },
      },
    ],
  },
};
const invoice = {
  number: 'QA-1',
  total: 499,
  status: 'paid',
  livemode: false,
  customer: 'cus_1',
  subscription: 'sub_1',
  currency: 'eur',
  hosted_invoice_url: 'https://invoice.stripe.com/i/test',
};
async function run(action, opts = {}) {
  const { portal } = await import('../supabase/functions/lectorlab-portal/portal.mjs');
  const calls = [];
  const r = await portal(
    new Request('https://example.invalid', {
      method: 'POST',
      headers: { origin, authorization: 'Bearer fixture', ...opts.headers },
      body: JSON.stringify({
        owner,
        action,
        ...(action === 'summary' ? {} : { ref }),
        ...opts.input,
      }),
    }),
    {
      origin,
      mode: 'test',
      key: 'rk_test_fixture',
      identity: async () => owner,
      accounts: async () => [row],
      request: async (url, init) => {
        calls.push({ url, params: init.body });
        if (url.includes('/subscriptions/')) return Response.json({ ...sub, ...opts.sub });
        if (url.includes('/invoices?'))
          return Response.json({
            data: [
              invoice,
              { ...invoice, customer: 'cus_other' },
              { ...invoice, subscription: 'sub_other' },
              { ...invoice, hosted_invoice_url: 'https://invoice.stripe.com.evil/i/x' },
              { ...invoice, livemode: true },
            ],
          });
        return Response.json({
          livemode: false,
          customer: sub.customer,
          configuration: init.body.get('configuration'),
          url: 'https://billing.stripe.com/p/session?test=1',
          ...opts.result,
        });
      },
      ...opts.config,
    },
  );
  return { status: r.status, data: await r.json(), calls };
}
test('only the authorized verified reader can use a server-bound reference', async () => {
  for (const args of [
    { input: { customer: 'cus_2' } },
    { input: { owner: randomUUID() } },
    { input: { ref: randomUUID() } },
    { input: { return_url: 'https://example.com' } },
    { config: { identity: async () => null } },
    { config: { accounts: async () => [] } },
    { config: { mode: 'live' } },
    { config: { key: 'sk_live_test' } },
    { headers: { origin: 'https://wrong.example' } },
  ]) {
    const r = await run('manage', args);
    assert.ok([400, 403].includes(r.status));
    assert.equal(r.calls.length, 0);
  }
});
test('summary hides provider ids and invoices from another buyer are excluded', async () => {
  const r = await run('summary');
  assert.equal(r.status, 200);
  assert.equal(r.data.plans[0].ref, ref);
  assert.doesNotMatch(JSON.stringify(r.data), /cus_|sub_/);
  const invoices = await run('invoices');
  assert.equal(invoices.data.invoices.length, 1);
  assert.equal(invoices.data.invoices[0].amount, 499);
});
test('switch, cancellation and payment method require Stripe confirmation in the fixed portal', async () => {
  for (const [action, flow] of [
    ['change', 'subscription_update'],
    ['cancel', 'subscription_cancel'],
    ['payment', 'payment_method_update'],
    ['manage', null],
  ]) {
    const r = await run(action);
    assert.equal(r.status, 200);
    const p = r.calls[1].params;
    assert.equal(p.get('flow_data[type]'), flow);
    assert.equal(p.get('customer'), sub.customer);
    assert.equal(p.get('return_url'), origin + '/suscripcion?regreso=stripe');
    if (action === 'change' || action === 'cancel')
      assert.equal(p.get('flow_data[' + flow + '][subscription]'), sub.id);
  }
});
test('scheduled, canceled, mismatched and live records cannot start a second switch', async () => {
  for (const patch of [
    { schedule: 'sub_sched_demo' },
    { cancel_at_period_end: true },
    { customer: 'cus_2' },
    { metadata: {} },
    { livemode: true },
    { status: 'canceled' },
  ]) {
    const r = await run('change', { sub: patch });
    assert.notEqual(r.status, 200);
    assert.equal(r.calls.length, 1);
  }
  for (const result of [
    { url: 'https://billing.stripe.com.evil/p/session?x' },
    { configuration: 'bpc_other' },
    { customer: 'cus_2' },
    { livemode: true },
  ])
    assert.equal((await run('manage', { result })).status, 502);
});
test('a previous subscription retains its invoice history after cancellation', async () => {
  const opts = {
    sub: { status: 'canceled' },
    config: { accounts: async () => [{ ...row, status: 'canceled' }] },
  };
  assert.equal((await run('invoices', opts)).status, 200);
  assert.equal((await run('cancel', opts)).status, 409);
});
