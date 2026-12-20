// Test mode only. Neither Checkout creation nor the return redirect grants access.
import { catalog, product } from '../_shared/lectorlab-catalog.mjs';
class CheckoutUnavailable extends Error {}
const isTestOrigin = (origin) =>
  /^http:\/\/(localhost|127\.0\.0\.1):4220$/.test(origin) ||
  /^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(origin);

export async function createSandboxSession({
  owner,
  period,
  origin,
  key,
  reserve,
  request = fetch,
}) {
  if (!/^([rs]k)_test_[a-zA-Z0-9]+$/.test(key) || !isTestOrigin(origin)) throw Error('disabled');
  const item = catalog.get(period);
  if (!item) throw Error('invalid plan');
  const attempt = await reserve(owner, period);
  if (attempt === null) throw new CheckoutUnavailable('unavailable');
  if (!attempt || !/^[0-9a-f-]{36}$/.test(attempt.nonce) || !Number.isSafeInteger(attempt.expires))
    throw Error('unavailable');
  const api = async (path, body) => {
    const headers = { Authorization: 'Bearer ' + key };
    if (body) {
      headers['Idempotency-Key'] = 'lectorlab-test-' + attempt.nonce;
    }
    const result = await request('https://api.stripe.com/v1/' + path, {
      method: body ? 'POST' : 'GET',
      headers,
      body,
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (!result.ok) throw Error('stripe');
    return result.json();
  };
  const price = await api('prices/' + item.id + '?expand[]=product');
  if (
    price.id !== item.id ||
    price.livemode !== false ||
    !price.active ||
    price.currency !== 'eur' ||
    price.unit_amount !== item.amount ||
    price.recurring?.interval !== item.interval ||
    price.recurring.interval_count !== 1 ||
    price.tax_behavior !== 'inclusive' ||
    price.product?.id !== product ||
    !price.product.active ||
    price.product.tax_code !== 'txcd_10103000'
  )
    throw Error('catalog');
  return api(
    'checkout/sessions',
    new URLSearchParams({
      mode: 'subscription',
      locale: 'es',
      'automatic_tax[enabled]': 'true',
      billing_address_collection: 'required',
      'line_items[0][price]': item.id,
      'line_items[0][quantity]': '1',
      client_reference_id: owner,
      expires_at: String(attempt.expires),
      'subscription_data[metadata][lectorlab_attempt]': attempt.nonce,
      'subscription_data[metadata][lectorlab_owner]': owner,
      'subscription_data[metadata][lectorlab_sku]': 'lectorapp_premium',
      success_url: origin + '/premium?ensayo=fin',
      cancel_url: origin + '/premium',
    }),
  );
}

export async function checkout(req, { mode, origin, account, session }) {
  const headers = {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json',
    Vary: 'Origin',
  };
  const respond = (status, obj = {}) => new Response(JSON.stringify(obj), { status, headers });
  if (mode !== 'test' || !isTestOrigin(origin) || req.headers.get('origin') !== origin)
    return respond(403);
  headers['Access-Control-Allow-Origin'] = origin;
  headers['Access-Control-Allow-Methods'] = 'POST,OPTIONS';
  headers['Access-Control-Allow-Headers'] =
    'authorization,apikey,x-client-info,content-type,x-supabase-api-version';
  if (req.method === 'OPTIONS') return respond(200);
  if (req.method !== 'POST') return respond(405);
  const authorization = req.headers.get('authorization');
  if (!/^Bearer [^\s]+$/.test(authorization)) return respond(401);
  const raw = await req.text();
  if (raw.length > 256) return respond(413);
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return respond(400);
  }
  const item = catalog.get(input?.period);
  if (!item || Object.keys(input).length !== 2 || typeof input.owner !== 'string')
    return respond(400);
  try {
    const reader = await account(authorization);
    if (
      !reader?.account_id ||
      reader.account_id !== input.owner ||
      reader.verified !== true ||
      reader.origin !== 'free' ||
      reader.book_available !== false
    )
      return respond(403);
    const result = await session({ owner: reader.account_id, period: input.period, origin });
    if (
      result?.livemode !== false ||
      result.status !== 'open' ||
      result.mode !== 'subscription' ||
      result.automatic_tax?.enabled !== true ||
      result.currency !== 'eur' ||
      result.amount_total !== item.amount ||
      !/^https:\/\/checkout\.stripe\.com\/(?:c|g)\/pay\/cs_test_[a-zA-Z0-9]+(?:#.*)?$/.test(
        result.url,
      ) ||
      !(result.expires_at > Date.now() / 1000)
    )
      return respond(409);
    return respond(200, { url: result.url });
  } catch (error) {
    if (error instanceof CheckoutUnavailable) return respond(409, { code: 'checkout_unavailable' });
    return respond(503);
  }
}
