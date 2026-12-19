-- LectorApp uses auth.users for both the shop benefit and the reader account.
-- No service credentials in the storefront. No changes to XP or training history.
begin;
create schema if not exists lectorlab;
revoke all on schema lectorlab from public, anon, authenticated;
create table lectorlab.launch (
  singleton boolean primary key default true check(singleton),
  trials_open boolean not null default false
);
insert into lectorlab.launch default values;

-- A Stripe charge can only create one voucher. Revocation is terminal, even
-- when the refund arrives before the checkout webhook. Never store raw email.
create table lectorlab.vouchers (
  charge_ref text primary key check (charge_ref ~ '^[0-9a-f]{64}$'),
  buyer_ref text check (buyer_ref ~ '^[0-9a-f]{64}$'),
  received_at timestamptz not null default now(),
  revoked_at timestamptz,
  redeemed_at timestamptz,
  owner_id uuid references auth.users(id) on delete set null,
  check (buyer_ref is not null or revoked_at is not null or redeemed_at is not null),
  check (owner_id is null or redeemed_at is not null)
);
create index voucher_owner on lectorlab.vouchers(owner_id) where revoked_at is null;
create index voucher_pending on lectorlab.vouchers(buyer_ref,received_at) where revoked_at is null and redeemed_at is null;
create table lectorlab.trials (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  started_at timestamptz not null default now()
);
alter table lectorlab.launch enable row level security;
alter table lectorlab.trials enable row level security;
alter table lectorlab.vouchers enable row level security;
revoke all on all tables in schema lectorlab from public, anon, authenticated;

-- Only the isolated server bridge may record a verified transaction.
create function public.record_lectorlab_book(p_charge text, p_buyer text, p_revoked boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_revoked then
    insert into lectorlab.vouchers(charge_ref,revoked_at) values(p_charge, now())
    on conflict(charge_ref) do update set revoked_at=coalesce(lectorlab.vouchers.revoked_at,now()),buyer_ref=null;
  elsif p_revoked is false and p_buyer is not null then
    insert into lectorlab.vouchers(charge_ref,buyer_ref) values(p_charge,p_buyer)
    on conflict(charge_ref) do nothing;
  else
    raise exception 'invalid receipt';
  end if;
end $$;
revoke all on function public.record_lectorlab_book(text,text,boolean) from public,anon,authenticated;
grant execute on function public.record_lectorlab_book(text,text,boolean) to service_role;

-- Paid entitlements remain owned by their provider, independent of bonuses.
create function lectorlab.current_access(uid uuid)
returns table(origin text, ends_at timestamptz, state text)
language sql stable security definer set search_path='' as $$
  select x.origin,x.ends_at,x.state from (
    select 'subscription' as origin,p.subscription_expires_at as ends_at,p.subscription_status as state
    from public.profiles p where p.id=uid and p.subscription_tier='premium'
      and p.subscription_status in ('active','in_grace')
    union all
    select 'book',v.redeemed_at+interval '720 hours','active' from lectorlab.vouchers v
      where v.owner_id=uid and v.revoked_at is null
    union all
    select 'trial',t.started_at+interval '168 hours','active' from lectorlab.trials t where t.owner_id=uid
  ) x where x.ends_at is null or x.ends_at>now()
  order by x.ends_at desc nulls first, x.origin limit 1
$$;
revoke all on function lectorlab.current_access(uuid) from public,anon,authenticated;

create or replace function public.is_premium(p_user_id uuid default auth.uid())
returns boolean language sql stable security definer set search_path='' as $$
  select coalesce(p_user_id=auth.uid() or nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'role'='service_role',false)
    and exists(select from lectorlab.current_access(p_user_id))
$$;
revoke all on function public.is_premium(uuid) from public,anon;
grant execute on function public.is_premium(uuid) to authenticated, service_role;

create or replace function public.get_entitlement()
returns table(is_premium boolean,tier text,status text,expires_at timestamptz)
language sql stable security definer set search_path='' as $$
  select a.origin is not null, case when a.origin is null then 'free' else 'premium' end,
    coalesce(a.state,'inactive'),a.ends_at
  from auth.users u left join lateral lectorlab.current_access(u.id) a on true where u.id=auth.uid()
$$;
revoke all on function public.get_entitlement() from public,anon;
grant execute on function public.get_entitlement() to authenticated;

-- Match only the verified Auth address. Profile email and user_metadata are editable.
create function public.lectorlab_account()
returns table(account_id uuid, verified boolean, origin text, expires_at timestamptz,
  book_available boolean, trial_available boolean)
language sql stable security definer set search_path='' as $$
  select u.id, u.email_confirmed_at is not null and u.email is not null,
    coalesce(a.origin,'free'),a.ends_at,
    u.email_confirmed_at is not null and exists(
      select from lectorlab.vouchers v where v.buyer_ref=encode(sha256(convert_to(lower(trim(u.email)),'UTF8')),'hex')
        and v.revoked_at is null and v.redeemed_at is null),
    u.email_confirmed_at is not null and u.email is not null and a.origin is null
      and (select trials_open from lectorlab.launch)
      and not exists(select from lectorlab.trials t where t.owner_id=u.id)
  from auth.users u left join lateral lectorlab.current_access(u.id) a on true where u.id=auth.uid()
$$;

-- An expected owner prevents a late click after a session change. It cannot
-- select a different beneficiary. Concurrent calls serialize per account.
create function public.activate_lectorlab(p_source text,p_expected_owner uuid)
returns text language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  buyer text;
  receipt text;
begin
  if uid is null or p_expected_owner is distinct from uid then return 'account_changed'; end if;
  select encode(sha256(convert_to(lower(trim(u.email)),'UTF8')),'hex') into buyer
    from auth.users u where u.id=uid and u.email_confirmed_at is not null and u.email is not null for update;
  if buyer is null then return 'verify_email'; end if;
  perform 1 from public.profiles p where p.id=uid for update;
  if not found then return 'unavailable'; end if;
  if exists(select from lectorlab.current_access(uid)) then return 'already_active'; end if;
  if p_source='trial' and (select trials_open from lectorlab.launch) then
    insert into lectorlab.trials(owner_id) values(uid) on conflict do nothing;
    if found then return 'activated'; end if;
  elsif p_source='book' then
    select charge_ref into receipt from lectorlab.vouchers
      where buyer_ref=buyer and revoked_at is null and redeemed_at is null
      order by received_at,charge_ref limit 1 for update;
    if receipt is not null then
      update lectorlab.vouchers set redeemed_at=now(),owner_id=uid,buyer_ref=null where charge_ref=receipt;
      return 'activated';
    end if;
  end if;
  return 'unavailable';
end $$;

revoke all on function public.lectorlab_account(),public.activate_lectorlab(text,uuid) from public,anon;
grant execute on function public.lectorlab_account(),public.activate_lectorlab(text,uuid) to authenticated;
-- A first private lesson. Its contents are never distributed in the app bundle.
create function public.lectorlab_lesson()
returns jsonb language sql stable security definer set search_path='' as $$
  select case when public.is_premium(auth.uid()) then jsonb_build_object(
    'text','Al cerrar la biblioteca, Mara dejó un paraguas seco junto a la puerta. En el suelo había un charco bajo el mapa. A la mañana siguiente el charco había crecido. El paraguas seguía seco y el borde inferior del mapa estaba empapado.',
    'question','¿Qué conclusión tiene más apoyo en el texto?',
    'choices',array['Mara llegó bajo la lluvia.','El agua pudo bajar por la pared.','Alguien movió el paraguas durante la noche.'],
    'answer',1,
    'why','El agua se concentra bajo el mapa y moja su borde. El paraguas sigue seco. Una filtración encaja con ambas pistas, aunque todavía tendríamos que comprobarla.'
  ) end
$$;
revoke all on function public.lectorlab_lesson() from public,anon;
grant execute on function public.lectorlab_lesson() to authenticated;
commit;
