import { receiveBilling } from './webhook.mjs';
import { billingRpc } from '../_shared/lectorlab-billing.ts';

// Stripe authenticates the unchanged body with Stripe-Signature, not a Supabase JWT.
Deno.serve((req: Request) =>
  receiveBilling(req, {
    secret: Deno.env.get('LECTORLAB_STRIPE_TEST_WEBHOOK'),
    key: Deno.env.get('LECTORLAB_STRIPE_TEST_KEY'),
    record: (args: Record<string, unknown>) => billingRpc('lectorlab_sync_billing', args),
  }),
);
