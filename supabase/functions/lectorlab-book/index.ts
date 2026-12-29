import { receiveBook } from './receipt.mjs';

// The shop signs the exact
// message and timestamp using an independent, environment-specific HMAC key.
const mode = Deno.env.get('LECTORLAB_BOOK_MODE');
const production = Deno.env.get('SUPABASE_URL') === 'https://bxrofvzuvjxefpjcplof.supabase.co';
Deno.serve((req: Request) =>
  receiveBook(req, {
    mode: production && mode !== 'live' ? undefined : mode,
    secret: Deno.env.get('LECTORLAB_BOOK_SECRET'),
    async record(receipt: { p_charge: string; p_buyer: string | null; p_revoked: boolean; p_days?: number }) {
      const token = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
      if (!token) throw Error('unconfigured');
      const result = await fetch(
        Deno.env.get('SUPABASE_URL') + '/rest/v1/rpc/' +
          (receipt.p_days ? 'record_lectorlab_purchase' : 'record_lectorlab_book'),
        {
          method: 'POST',
          redirect: 'error',
          signal: AbortSignal.timeout(6000),
          headers: {
            apikey: token,
            Authorization: 'Bearer ' + token,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(receipt),
        },
      );
      if (!result.ok) throw Error('receipt');
      await result.body?.cancel();
    },
  }),
);
