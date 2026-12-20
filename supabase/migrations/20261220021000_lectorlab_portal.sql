begin;
-- The browser only sees the random reference. The Stripe customer is resolved
-- on every request by the authenticated Edge Function, including after a lapse.
alter table lectorlab.billing add column portal_ref uuid not null default gen_random_uuid() unique;
create index billing_customer on lectorlab.billing(customer_id);

create function public.lectorlab_portal_accounts(p_owner uuid)
returns table(ref uuid, subscription_id text, customer_id text, period text, status text,
              paid_until timestamptz, ending boolean, changed_at bigint)
language sql stable security definer set search_path='' as $$
  select b.portal_ref,b.subscription_id,b.customer_id,b.period,b.status,b.paid_until,b.ending,b.observed_at
    from lectorlab.billing b join lectorlab.billing_testers t using(owner_id)
    join auth.users u on u.id=b.owner_id and u.email_confirmed_at is not null
    where b.owner_id=p_owner
    and not exists(select from lectorlab.billing x where x.customer_id=b.customer_id and x.owner_id<>p_owner)
    order by b.status in ('canceled','incomplete_expired'), b.observed_at desc,b.portal_ref
$$;
revoke all on function public.lectorlab_portal_accounts(uuid) from public,anon,authenticated;
grant execute on function public.lectorlab_portal_accounts(uuid) to service_role;
commit;
