// Disposable loopback stack only. Auth, RLS and PostgREST are real. Stripe is simulated.
const { execFileSync } = require('node:child_process');
const { randomUUID, randomBytes, createHmac } = require('node:crypto');
const assert = require('node:assert/strict');
const admin = process.env.QA_ADMIN;
const anon = process.env.QA_ANON;
const base = 'http://127.0.0.1:56434';
const run = randomBytes(12).toString('hex');
const secret = 'whsec_' + randomBytes(24).toString('hex');
const email = 'premium-' + run + '@example.invalid',
  password = randomUUID();
async function send(path, token, body) {
  const r = await fetch(base + path, {
    method: 'POST',
    redirect: 'error',
    headers: {
      apikey: token === admin ? admin : anon,
      authorization: 'Bearer ' + token,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw Error(path + ' ' + r.status);
  const raw = await r.text();
  return raw ? JSON.parse(raw) : null;
}
const rpc = (name, token, body = {}) => send('/rest/v1/rpc/' + name, token, body);
async function main() {
  assert.ok(admin && anon);
  const { receiveBilling } = await import('../supabase/functions/lectorlab-billing/webhook.mjs');
  const { product, catalog } = await import('../supabase/functions/_shared/lectorlab-catalog.mjs');
  const { id } = await send('/auth/v1/admin/users', admin, {
    email,
    password,
    email_confirm: true,
  });
  assert.match(id, /^[a-f0-9-]{36}$/);
  const login = async () =>
    (await send('/auth/v1/token?grant_type=password', anon, { email, password })).access_token;
  const sessions = [await login(), await login()];
  assert.ok(sessions[0] && sessions[1] && sessions[0] !== sessions[1]);
  const check = async (premium) => {
    for (const token of sessions) {
      const [account] = await rpc('lectorlab_account', token);
      assert.equal(account.account_id, id);
      assert.equal(account.origin, premium ? 'subscription' : 'free');
      assert.equal(!!(await rpc('lectorlab_case', token, { p_expected_owner: id })), premium);
    }
  };
  const reserve = (p_period) => rpc('lectorlab_checkout_attempt', admin, { p_owner: id, p_period });
  await check(false);
  assert.equal(await reserve('monthly'), null);
  execFileSync(
    'psql',
    [
      '-X',
      '-h',
      '127.0.0.1',
      '-p',
      '56432',
      '-U',
      'postgres',
      '-d',
      'postgres',
      '-v',
      'ON_ERROR_STOP=1',
      '-c',
      "insert into lectorlab.billing_testers values('" + id + "')",
    ],
    { env: { PATH: process.env.PATH } },
  );
  const { nonce } = await reserve('monthly');
  assert.ok(nonce);
  assert.equal((await reserve('monthly')).nonce, nonce);
  assert.equal(await reserve('yearly'), null);
  const now = Math.floor(Date.now() / 1000);
  const customer = 'cus_' + run,
    sub = 'sub_' + run;
  const item = catalog.get('monthly');
  const subscription = {
    id: sub,
    livemode: false,
    customer,
    status: 'active',
    metadata: { lectorlab_sku: 'lectorapp_premium', lectorlab_owner: id, lectorlab_attempt: nonce },
    items: {
      has_more: false,
      data: [
        {
          quantity: 1,
          current_period_end: now + 2592000,
          price: {
            product,
            id: item.id,
            currency: 'eur',
            tax_behavior: 'inclusive',
            recurring: { interval: 'month', interval_count: 1 },
            unit_amount: item.amount,
          },
        },
      ],
    },
    latest_invoice: {
      status: 'paid',
      livemode: false,
      customer,
      currency: 'eur',
      amount_paid: item.amount,
      parent: { subscription_details: { subscription: sub } },
    },
  };
  async function event(i, type, status, expected) {
    const stamp = Math.floor(Date.now() / 1000);
    const body = JSON.stringify({
      id: 'evt_' + run + i,
      created: now + i,
      type,
      livemode: false,
      data: { object: type.startsWith('invoice.') ? subscription.latest_invoice : { id: sub } },
    });
    const signature = createHmac('sha256', secret)
      .update(stamp + '.' + body)
      .digest('hex');
    const req = new Request(base, {
      method: 'POST',
      body,
      headers: { 'stripe-signature': 't=' + stamp + ',v1=' + signature },
    });
    let result;
    const r = await receiveBilling(req, {
      secret,
      key: 'rk_test_fixture',
      request: async () => Response.json({ ...subscription, status }),
      record: async (args) => {
        result = await rpc('lectorlab_sync_billing', admin, args);
      },
    });
    assert.equal(r.status, 204);
    assert.equal(result, expected);
  }
  await event(1, 'invoice.paid', 'active', 'recorded');
  await event(1, 'invoice.paid', 'active', 'duplicate');
  await check(true);
  assert.equal(await reserve('monthly'), null);
  subscription.items.data[0].current_period_end += 2592000;
  await event(2, 'invoice.paid', 'active', 'recorded');
  const [row] = await rpc('lectorlab_account', sessions[1]);
  assert.equal(Date.parse(row.expires_at) / 1000, now + 5184000);
  await event(4, 'invoice.payment_failed', 'past_due', 'recorded');
  await event(3, 'invoice.paid', 'active', 'stale');
  await check(false);
  await event(5, 'invoice.paid', 'active', 'recorded');
  await check(true);
  await event(6, 'customer.subscription.deleted', 'canceled', 'recorded');
  await event(7, 'invoice.paid', 'active', 'stale');
  await check(false);
  console.log(
    'PASS two authenticated sessions, eligibility, one checkout, duplicate, renewal, failed payment, recovery, cancellation, stale events, case access',
  );
}
main().catch((e) => {
  console.error(
    e.message.slice(0, 120),
    e.stack
      .split('\n')
      .filter((l) => l.includes('billing-local.cjs'))
      .slice(-2),
  );
  process.exitCode = 1;
});
