-- «Leer con criterio · Completo» includes twelve months. The book keeps its 30 days.
-- The previous RPC stays available, so this migration can be applied before the function.
begin;
alter table lectorlab.vouchers add column days integer not null default 30 check (days in (30,365));

create function public.record_lectorlab_purchase(p_charge text, p_buyer text, p_revoked boolean, p_days integer)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_days is null or p_days not in (30,365) then raise exception 'invalid receipt'; end if;
  if p_revoked then
    insert into lectorlab.vouchers(charge_ref,revoked_at,days) values(p_charge,now(),p_days)
    on conflict(charge_ref) do update set revoked_at=coalesce(lectorlab.vouchers.revoked_at,now()),buyer_ref=null;
  elsif p_revoked is false and p_buyer is not null then
    insert into lectorlab.vouchers(charge_ref,buyer_ref,days) values(p_charge,p_buyer,p_days)
    on conflict(charge_ref) do nothing;
  else
    raise exception 'invalid receipt';
  end if;
end $$;
revoke all on function public.record_lectorlab_purchase(text,text,boolean,integer) from public,anon,authenticated;
grant execute on function public.record_lectorlab_purchase(text,text,boolean,integer) to service_role;

-- Renamed from current_access by the billing migration. Only the voucher term changes.
create or replace function lectorlab.non_stripe_access(uid uuid)
returns table(origin text, ends_at timestamptz, state text)
language sql stable security definer set search_path='' as $$
  select x.origin,x.ends_at,x.state from (
    select 'subscription' as origin,p.subscription_expires_at as ends_at,p.subscription_status as state
    from public.profiles p where p.id=uid and p.subscription_tier='premium'
      and p.subscription_status in ('active','in_grace')
    union all
    select 'book',v.redeemed_at+v.days*interval '24 hours','active' from lectorlab.vouchers v
      where v.owner_id=uid and v.revoked_at is null
    union all
    select 'trial',t.started_at+interval '168 hours','active' from lectorlab.trials t where t.owner_id=uid
  ) x where x.ends_at is null or x.ends_at>now()
  order by x.ends_at desc nulls first, x.origin limit 1
$$;
revoke all on function lectorlab.non_stripe_access(uuid) from public,anon,authenticated;
commit;
