import { catalog, product } from '../_shared/lectorlab-catalog.mjs';
const types = new Set([
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.paid',
  'invoice.payment_failed',
]);
const uuid = (x) =>
  typeof x === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(x);
async function signedEvent(req, secret) {
  const parts = (req.headers.get('stripe-signature') || '').split(',').map((x) => x.trim());
  const stamp = parts.find((x) => x.startsWith('t='))?.slice(2);
  const sigs = parts.filter((x) => /^v1=[a-f0-9]{64}$/.test(x)).slice(0, 4);
  if (!/^\d{10}$/.test(stamp) || Math.abs(Date.now() / 1000 - Number(stamp)) > 300 || !sigs.length)
    return;
  const reader = req.body?.getReader();
  if (!reader) return;
  const encode = new TextEncoder(),
    prefix = encode.encode(stamp + '.');
  const raw = new Uint8Array(512 * 1024);
  raw.set(prefix);
  let n = prefix.length;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (n + value.length > raw.length) {
      await reader.cancel();
      return;
    }
    raw.set(value, n);
    n += value.length;
  }
  const signing = await crypto.subtle.importKey(
    'raw',
    encode.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  for (const entry of sigs) {
    const bytes = Uint8Array.from(entry.slice(3).match(/../g), (x) => parseInt(x, 16));
    if (await crypto.subtle.verify('HMAC', signing, bytes, raw.subarray(0, n)))
      return JSON.parse(new TextDecoder().decode(raw.subarray(prefix.length, n)));
  }
}
// A paid switch can credit unused days. Require the exact new price, the
// subscription line and a settled balance before recognizing that credit.
function settled(bill, item, amount, until) {
  if (bill.amount_paid === amount && (bill.amount_remaining ?? 0) === 0) return true;
  return (
    bill.billing_reason === 'subscription_update' &&
    bill.amount_remaining === 0 &&
    Number.isSafeInteger(bill.amount_paid) &&
    bill.amount_paid >= 0 &&
    bill.amount_paid < amount &&
    bill.amount_due === bill.amount_paid &&
    bill.lines?.data?.some(
      (line) =>
        (line.pricing?.price_details?.price ?? line.price?.id) === item.price.id &&
        (line.parent?.subscription_item_details?.subscription_item ?? line.subscription_item) ===
          item.id &&
        !!item.id &&
        line.quantity === 1 &&
        line.amount > 0 &&
        line.currency === 'eur' &&
        line.period?.end === until,
    )
  );
}

export async function receiveBilling(req, { secret, key, record, request = fetch }) {
  const end = (status) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
  if (req.method !== 'POST') return end(405);
  if (!/^whsec_[a-zA-Z0-9]{20,}$/.test(secret) || !/^([sr]k)_test_[a-zA-Z0-9]+$/.test(key))
    return end(503);
  let event;
  try {
    event = await signedEvent(req, secret);
  } catch {
    return end(400);
  }
  if (!event) return end(401);
  if (event.livemode !== false || !types.has(event.type)) return end(204);
  const obj = event.data?.object;
  if (!/^evt_[a-zA-Z0-9]+$/.test(event.id) || !Number.isSafeInteger(event.created) || !obj)
    return end(400);
  const invoice = event.type.startsWith('invoice.');
  const sub = invoice
    ? (obj.parent?.subscription_details?.subscription ?? obj.subscription)
    : obj.id;
  if (!/^sub_[a-zA-Z0-9]+$/.test(sub)) return end(204);
  try {
    // Resolve the current state from Stripe, never trust the redirect or an old event snapshot.
    const response = await request(
      'https://api.stripe.com/v1/subscriptions/' + sub + '?expand[]=latest_invoice',
      {
        headers: { Authorization: 'Bearer ' + key },
        redirect: 'error',
        signal: AbortSignal.timeout(8500),
      },
    );
    if (!response.ok) return end(503);
    const s = await response.json();
    const meta = s.metadata;
    if (
      s.id !== sub ||
      s.livemode !== false ||
      meta?.lectorlab_sku !== 'lectorapp_premium' ||
      !uuid(meta.lectorlab_owner) ||
      !uuid(meta.lectorlab_attempt) ||
      !/^cus_[a-zA-Z0-9]+$/.test(s.customer)
    )
      return end(204);
    const item = s.items?.data?.[0];
    const price = item?.price;
    const entry = [...catalog].find(([, x]) => x.id === price?.id);
    if (
      !entry ||
      s.items.data.length !== 1 ||
      s.items.has_more ||
      item.quantity !== 1 ||
      price.product !== product ||
      price.unit_amount !== entry[1].amount ||
      price.currency !== 'eur' ||
      price.tax_behavior !== 'inclusive' ||
      price.recurring?.interval !== entry[1].interval ||
      price.recurring.interval_count !== 1
    )
      return end(204);
    const bill = s.latest_invoice;
    const until = item.current_period_end ?? s.current_period_end;
    const paid =
      s.status === 'active' &&
      bill?.status === 'paid' &&
      bill.customer === s.customer &&
      bill.currency === 'eur' &&
      settled(bill, item, entry[1].amount, until) &&
      bill.livemode === false &&
      Number.isSafeInteger(until) &&
      (bill.parent?.subscription_details?.subscription ?? bill.subscription) === s.id;
    const state = [
      'active',
      'incomplete',
      'incomplete_expired',
      'past_due',
      'canceled',
      'unpaid',
      'paused',
    ].includes(s.status)
      ? s.status
      : 'paused';
    await record({
      p_event: event.id,
      p_created: event.created,
      p_owner: meta.lectorlab_owner,
      p_nonce: meta.lectorlab_attempt,
      p_sub: sub,
      p_customer: s.customer,
      p_period: entry[0],
      p_status: state,
      p_until: paid ? new Date(Math.min(until, s.cancel_at ?? until) * 1000).toISOString() : null,
      p_ending: !!(s.cancel_at_period_end || s.cancel_at),
    });
    return end(204);
  } catch {
    return end(503);
  }
}
