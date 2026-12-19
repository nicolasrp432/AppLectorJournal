import { receiveBook } from './receipt.mjs';

// Deploy only this function with --no-verify-jwt. The shop signs the exact
// message and timestamp using an independent, environment-specific HMAC key.
Deno.serve((req: Request) =>
  receiveBook(req, {
    mode: Deno.env.get('LECTORLAB_BOOK_MODE'),
    secret: Deno.env.get('LECTORLAB_BOOK_SECRET'),
    async record(receipt: { p_charge: string; p_buyer: string | null; p_revoked: boolean }) {
      const token = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
      if (!token) throw Error('unconfigured');
      const result = await fetch(
        Deno.env.get('SUPABASE_URL') + '/rest/v1/rpc/record_lectorlab_book',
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
