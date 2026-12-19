import { billingRpc } from '../_shared/lectorlab-billing.ts';
import { checkout, createSandboxSession } from './session.mjs';

// The gateway verifies the JWT. Recheck the account with the caller's token.
// Only the local preview is allowed by default, after both sandbox secrets exist.
const ready =
  Deno.env.get('LECTORLAB_STRIPE_TEST_KEY')?.match(/^[rs]k_test_[a-zA-Z0-9]+$/) &&
  Deno.env.get('LECTORLAB_STRIPE_TEST_WEBHOOK')?.match(/^whsec_[a-zA-Z0-9]{20,}$/);
Deno.serve((req: Request) =>
  checkout(req, {
    mode: ready ? (Deno.env.get('LECTORLAB_CHECKOUT_MODE') ?? 'test') : undefined,
    origin: Deno.env.get('LECTORLAB_TEST_ORIGIN') ?? 'http://localhost:4220',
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
      createSandboxSession({
        ...context,
        key: Deno.env.get('LECTORLAB_STRIPE_TEST_KEY'),
        reserve: (p_owner: string, p_period: string) =>
          billingRpc('lectorlab_checkout_attempt', { p_owner, p_period }),
      }),
  }),
);
