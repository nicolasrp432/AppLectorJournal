const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes, createHmac } = require('node:crypto');
const handler = import('../supabase/functions/lectorlab-billing/webhook.mjs');
const secret = 'whsec_' + randomBytes(24).toString('hex');
const now = Math.floor(Date.now() / 1000);
const annual = {
  id: 'sub_reader',
  livemode: false,
  customer: 'cus_reader',
  status: 'active',
  metadata: {
    lectorlab_sku: 'lectorapp_premium',
    lectorlab_owner: '00000000-0000-4000-8000-000000000010',
    lectorlab_attempt: '00000000-0000-4000-8000-000000000011',
  },
  items: {
    has_more: false,
    data: [
      {
        quantity: 1,
        current_period_end: now + 31536000,
        price: {
          id: 'price_1UoPSHHEDV8FYrLZNyz8ngKX',
          currency: 'eur',
          tax_behavior: 'inclusive',
          unit_amount: 2999,
          product: 'prod_Vq5dhSVoTA1dkI',
          recurring: { interval: 'year', interval_count: 1 },
        },
      },
    ],
  },
  latest_invoice: {
    status: 'paid',
    livemode: false,
    customer: 'cus_reader',
    currency: 'eur',
    amount_paid: 2999,
    parent: { subscription_details: { subscription: 'sub_reader' } },
  },
};
const invoice = {
  id: 'evt_first',
  created: now,
  type: 'invoice.paid',
  livemode: false,
  data: { object: annual.latest_invoice },
};
async function send({
  event = invoice,
  subscription = annual,
  stale = 0,
  edit = '',
  failed = false,
  config = {},
} = {}) {
  const { receiveBilling } = await handler;
  const raw = JSON.stringify(event);
  const time = now - stale;
  const signature = createHmac('sha256', secret)
    .update(time + '.' + raw)
    .digest('hex');
  const req = new Request('https://example.invalid/', {
    method: 'POST',
    body: raw + edit,
    headers: { 'stripe-signature': 't=' + time + ',v1=invalid,v1=' + signature },
  });
  const records = [];
  let calls = 0;
  const r = await receiveBilling(req, {
    secret,
    key: 'rk_test_fixture',
    request: async (url) => {
      calls++;
      assert.equal(
        url,
        'https://api.stripe.com/v1/subscriptions/sub_reader?expand[]=latest_invoice',
      );
      if (failed) return new Response(null, { status: 500 });
      return Response.json(subscription);
    },
    record: async (row) => records.push(row),
    ...config,
  });
  return { status: r.status, records, calls };
}
test('rejects altered, old, wrongly configured or live notices before making API calls', async () => {
  for (const [args, status] of [
    [{ edit: ' ' }, 401],
    [{ stale: 320 }, 401],
    [{ event: { ...invoice, livemode: true } }, 204],
    [{ config: { key: 'rk_live_fixture' } }, 503],
    [{ config: { secret: '' } }, 503],
  ]) {
    const r = await send(args);
    assert.deepEqual(r, { status, records: [], calls: 0 });
  }
});
test('retrieves the subscription, checks the paid invoice and applies scheduled cancellation on its date', async () => {
  const r = await send({
    subscription: { ...annual, cancel_at: now + 86400, cancel_at_period_end: true },
  });
  assert.equal(r.status, 204);
  assert.equal(r.records.length, 1);
  assert.equal(r.records[0].p_until, new Date((now + 86400) * 1000).toISOString());
  assert.equal(r.records[0].p_ending, true);
  assert.equal(r.records[0].p_period, 'yearly');
  assert.equal(r.records[0].p_owner, annual.metadata.lectorlab_owner);
  assert.equal(r.records[0].p_nonce, annual.metadata.lectorlab_attempt);
});
test('a late successful event cannot reactivate a canceled or unpaid subscription', async () => {
  for (const patch of [
    { status: 'past_due' },
    { status: 'canceled' },
    { latest_invoice: null },
    { latest_invoice: { ...annual.latest_invoice, amount_paid: 0 } },
    { latest_invoice: { ...annual.latest_invoice, customer: 'cus_other' } },
  ]) {
    const result = await send({ subscription: { ...annual, ...patch } });
    assert.equal(result.records[0].p_until, null);
  }
});
test('unrelated subscriptions and a wrong price cannot change access', async () => {
  for (const patch of [
    { metadata: {} },
    { livemode: true },
    { items: { data: [{ price: { id: 'price_other' } }] } },
  ]) {
    const r = await send({ subscription: { ...annual, ...patch } });
    assert.deepEqual(r.records, []);
  }
});
test('asks Stripe for redelivery after transport or database failure', async () => {
  assert.equal((await send({ failed: true })).status, 503);
  assert.equal(
    (
      await send({
        config: {
          record: async () => {
            throw Error();
          },
        },
      })
    ).status,
    503,
  );
});
test('a paid prorated switch must include the new subscription item and price through expiry', async () => {
  const subscription = structuredClone(annual);
  const item = subscription.items.data[0];
  item.id = 'si_test';
  const line = {
    pricing: { price_details: { price: item.price.id } },
    parent: { subscription_item_details: { subscription_item: item.id } },
    period: { end: item.current_period_end },
    currency: 'eur',
    amount: 2999,
    quantity: 1,
  };
  Object.assign(subscription.latest_invoice, {
    billing_reason: 'subscription_update',
    amount_due: 2500,
    amount_paid: 2500,
    amount_remaining: 0,
    lines: { data: [line] },
  });
  assert.ok((await send({ subscription })).records[0].p_until);
  for (const patch of [
    { amount_remaining: 2 },
    { amount_due: 2501 },
    { billing_reason: 'subscription_create' },
    { lines: { data: [{ ...line, pricing: {} }] } },
    { lines: { data: [{ ...line, period: { end: 1 } }] } },
  ]) {
    const latest_invoice = { ...subscription.latest_invoice, ...patch };
    assert.equal(
      (await send({ subscription: { ...subscription, latest_invoice } })).records[0].p_until,
      null,
    );
  }
});
