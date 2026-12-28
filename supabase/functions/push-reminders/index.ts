import { remind } from './push.mjs';

// Called every hour by the database, never by a browser. verify_jwt is off because
// the caller proves itself with a key that only Vault holds.
Deno.serve(async (req: Request) => {
  try {
    const result = await remind(req, {
      now: Date.now,
      send: fetch,
      async rpc(name: string, args: Record<string, unknown>) {
        const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
        const res = await fetch(Deno.env.get('SUPABASE_URL') + '/rest/v1/rpc/' + name, {
          method: 'POST',
          redirect: 'error',
          signal: AbortSignal.timeout(15000),
          headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
          body: JSON.stringify(args),
        });
        if (!res.ok) throw Error(name + ' ' + res.status);
        return res.status === 204 ? null : res.json();
      },
    });
    if (result.status === 200) console.log(await result.clone().text());
    return result;
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'error');
    return Response.json({ error: 'failed' }, { status: 500 });
  }
});
