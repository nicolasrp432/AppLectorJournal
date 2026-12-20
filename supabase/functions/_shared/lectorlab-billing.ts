export async function billingRpc(
  name: 'lectorlab_checkout_attempt' | 'lectorlab_sync_billing' | 'lectorlab_portal_accounts',
  args: Record<string, unknown>,
) {
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!key) throw Error('disabled');
  const res = await fetch(Deno.env.get('SUPABASE_URL') + '/rest/v1/rpc/' + name, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(6000),
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw Error('billing rpc');
  return res.json();
}
