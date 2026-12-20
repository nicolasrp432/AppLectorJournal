import { catalog, product } from '../_shared/lectorlab-catalog.mjs';

const configuration = 'bpc_1UoXvvHEDV8FYrLZSF9kFx61';
const actions = new Set(['summary', 'invoices', 'manage', 'change', 'cancel', 'payment']);
const closed = (status) => status === 'canceled' || status === 'incomplete_expired';
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const portalURL = /^https:\/\/billing\.stripe\.com\/p\/session(?:\?|\/)[^\s\\]+$/;
const invoiceURL = /^https:\/\/invoice\.stripe\.com\/i\/[^\s\\]+$/;

export async function portal(req, { mode, key, origin, identity, accounts, request = fetch }) {
  const headers = { 'Cache-Control': 'private, no-store', Vary: 'Origin' };
  const reply = (status, data = {}) => Response.json(data, { status, headers });
  if (
    mode !== 'test' ||
    !/^([sr]k)_test_[A-Za-z0-9]+$/.test(key) ||
    !/^((http:\/\/(localhost|127\.0\.0\.1):4220)|(https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+))$/.test(
      origin,
    ) ||
    req.headers.get('origin') !== origin
  )
    return reply(403);
  headers['Access-Control-Allow-Origin'] = origin;
  headers['Access-Control-Allow-Methods'] = 'POST,OPTIONS';
  headers['Access-Control-Allow-Headers'] =
    'authorization,apikey,x-client-info,content-type,x-supabase-api-version';
  if (req.method === 'OPTIONS') return reply(200);
  if (req.method !== 'POST') return reply(405);
  const auth = req.headers.get('authorization');
  if (!/^Bearer [^\s]+$/.test(auth)) return reply(401);
  const body = await req.text();
  if (body.length > 512) return reply(413);
  let input;
  try {
    input = JSON.parse(body);
  } catch {
    return reply(400);
  }
  if (
    !uuid.test(input?.owner) ||
    !actions.has(input.action) ||
    Object.keys(input).some((k) => !['owner', 'action', 'ref'].includes(k)) ||
    (input.action === 'summary' ? 'ref' in input : !uuid.test(input.ref))
  )
    return reply(400);
  const stripe = async (path, params) => {
    const response = await request('https://api.stripe.com/v1/' + path, {
      method: params ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + key },
      body: params,
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw Error('Stripe unavailable');
    return response.json();
  };
  try {
    const owner = await identity(auth);
    if (!owner || owner !== input.owner) return reply(403);
    const rows = await accounts(owner);
    if (!Array.isArray(rows)) throw Error('No response');
    const current = rows.find((row) => !closed(row.status));
    const open = async (row) => {
      if (
        !/^sub_[A-Za-z0-9]+$/.test(row.subscription_id) ||
        !/^cus_[A-Za-z0-9]+$/.test(row.customer_id)
      )
        throw Error('Invalid record');
      const s = await stripe('subscriptions/' + row.subscription_id);
      if (
        s.id !== row.subscription_id ||
        s.livemode !== false ||
        s.customer !== row.customer_id ||
        s.metadata?.lectorlab_owner !== owner ||
        s.metadata?.lectorlab_sku !== 'lectorapp_premium' ||
        s.items?.data?.length !== 1 ||
        s.items.has_more ||
        s.items.data[0].quantity !== 1 ||
        s.items.data[0].price?.product !== product ||
        !Array.from(catalog.values()).some((p) => p.id === s.items.data[0].price.id)
      )
        throw Error('Unverified subscription');
      return s;
    };
    if (input.action === 'summary') {
      const sub = current ? await open(current) : null;
      const plans = rows.map(({ ref, period, status, paid_until, ending, changed_at }) => ({
        ref,
        period,
        status,
        paid_until,
        ending,
        changed_at,
        scheduled: ref === current?.ref && !!sub?.schedule,
        syncing:
          ref === current?.ref &&
          (sub.status !== status ||
            catalog.get(period)?.id !== sub.items.data[0].price.id ||
            !!(sub.cancel_at_period_end || sub.cancel_at) !== ending),
      }));
      return reply(200, { plans });
    }
    const row = rows.find((r) => r.ref === input.ref);
    if (!row) return reply(403);
    const sub = await open(row);
    if (input.action === 'invoices') {
      const result = await stripe(
        'invoices?' +
          new URLSearchParams({ subscription: sub.id, customer: sub.customer, limit: '6' }),
      );
      const invoices = result.data
        .filter(
          (i) =>
            i.livemode === false &&
            i.customer === sub.customer &&
            i.currency === 'eur' &&
            (i.parent?.subscription_details?.subscription ?? i.subscription) === sub.id &&
            ['paid', 'open', 'void', 'uncollectible'].includes(i.status) &&
            invoiceURL.test(i.hosted_invoice_url),
        )
        .map((i) => ({
          date: i.created,
          number: i.number,
          amount: i.total,
          status: i.status,
          url: i.hosted_invoice_url,
        }));
      return reply(200, { invoices });
    }
    const back = origin + '/suscripcion?regreso=stripe';
    const params = new URLSearchParams({
      configuration,
      customer: sub.customer,
      locale: 'es',
      return_url: back,
    });
    if (input.action !== 'manage') {
      if (row !== current || closed(sub.status)) return reply(409);
      if (input.action !== 'payment' && (sub.schedule || sub.cancel_at_period_end || sub.cancel_at))
        return reply(409);
      if (
        input.action === 'change' &&
        (sub.status !== 'active' || catalog.get(row.period)?.id !== sub.items.data[0].price.id)
      )
        return reply(409);
      const flow = {
        change: 'subscription_update',
        cancel: 'subscription_cancel',
        payment: 'payment_method_update',
      }[input.action];
      params.set('flow_data[type]', flow);
      if (input.action !== 'payment') params.set('flow_data[' + flow + '][subscription]', sub.id);
      params.set('flow_data[after_completion][type]', 'redirect');
      params.set('flow_data[after_completion][redirect][return_url]', back);
    }
    const session = await stripe('billing_portal/sessions', params);
    if (
      session.livemode !== false ||
      session.customer !== sub.customer ||
      session.configuration !== configuration ||
      !portalURL.test(session.url)
    )
      return reply(502);
    return reply(200, { url: session.url });
  } catch {
    return reply(503);
  }
}
