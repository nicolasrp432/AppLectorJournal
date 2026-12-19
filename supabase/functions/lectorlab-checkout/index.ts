import { checkout, createSandboxSession } from './session.mjs';

// Keep JWT verification on this function. Pass the caller's token, never a service role.
Deno.serve((req: Request) =>
  checkout(req, {
    mode: Deno.env.get('LECTORLAB_CHECKOUT_MODE'),
    origin: Deno.env.get('LECTORLAB_TEST_ORIGIN'),
    async account(authorization: string) {
      const res = await fetch(Deno.env.get('SUPABASE_URL') + '/rest/v1/rpc/lectorlab_account', {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
        headers: {
          authorization,
          apikey: Deno.env.get('SUPABASE_ANON_KEY')!,
          'Content-Type': 'application/json',
        },
        body: '{}',
      });
      if (!res.ok) return null;
      const rows = await res.json();
      return rows?.[0];
    },
    session: (context: { owner: string; period: string; origin: string }) =>
      createSandboxSession({ ...context, key: Deno.env.get('LECTORLAB_STRIPE_TEST_KEY') }),
  }),
);
