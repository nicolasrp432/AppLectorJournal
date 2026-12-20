import { billingRpc } from '../_shared/lectorlab-billing.ts';
import { portal } from './portal.mjs';

Deno.serve((req: Request) =>
  portal(req, {
    key: Deno.env.get('LECTORLAB_STRIPE_TEST_KEY'),
    mode: Deno.env.get('LECTORLAB_CHECKOUT_MODE') ?? 'test',
    origin: Deno.env.get('LECTORLAB_TEST_ORIGIN') ?? 'http://localhost:4220',
    async identity(authorization: string) {
      const res = await fetch(Deno.env.get('SUPABASE_URL') + '/auth/v1/user', {
        headers: { authorization, apikey: Deno.env.get('SUPABASE_ANON_KEY')! },
        redirect: 'error',
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) return null;
      const user = await res.json();
      return user.email_confirmed_at ? user.id : null;
    },
    accounts: (p_owner: string) => billingRpc('lectorlab_portal_accounts', { p_owner }),
  }),
);
