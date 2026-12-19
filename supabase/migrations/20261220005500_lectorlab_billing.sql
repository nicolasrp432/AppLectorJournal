begin;
-- Only the service can enrol a dedicated Stripe test account. The application
-- never sets this flag. Deleting its row withdraws sandbox access immediately.
create table lectorlab.billing_testers (
  owner_id uuid primary key references auth.users(id) on delete cascade
);
create table lectorlab.checkout_attempts (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  nonce uuid not null unique default gen_random_uuid(),
  period text not null check(period in ('monthly','yearly')),
  expires_at timestamptz not null
);
create table lectorlab.billing (
  subscription_id text primary key check(subscription_id ~ '^sub_[[:alnum:]]+$'),
  owner_id uuid not null references auth.users(id) on delete cascade,
  customer_id text not null check(customer_id ~ '^cus_[[:alnum:]]+$'),
  period text not null check(period in ('monthly','yearly')),
  status text not null check(status in ('active','past_due','canceled','unpaid','paused','incomplete','incomplete_expired')),
  paid_until timestamptz,
  ending boolean not null,
  observed_at bigint not null
);
create index billing_owner on lectorlab.billing(owner_id);
create table lectorlab.billing_events (
  event_id text primary key check(event_id ~ '^evt_[[:alnum:]]+$'),
  subscription_id text not null references lectorlab.billing(subscription_id) on delete cascade,
  recorded_at timestamptz not null default now()
);
create index billing_events_subscription on lectorlab.billing_events(subscription_id);
alter table lectorlab.billing_testers enable row level security;
alter table lectorlab.checkout_attempts enable row level security;
alter table lectorlab.billing enable row level security;
alter table lectorlab.billing_events enable row level security;
revoke all on lectorlab.billing_testers,lectorlab.checkout_attempts,lectorlab.billing,lectorlab.billing_events
  from public,anon,authenticated;

-- Preserve existing RevenueCat, voucher and trial behaviour verbatim.
alter function lectorlab.current_access(uuid) rename to non_stripe_access;
create function lectorlab.current_access(uid uuid)
returns table(origin text,ends_at timestamptz,state text)
language sql stable security definer set search_path='' as $$
  select x.* from (
    select * from lectorlab.non_stripe_access(uid)
    union all
    select 'subscription',b.paid_until,'active'
    from lectorlab.billing b join lectorlab.billing_testers t using(owner_id)
    where b.owner_id=uid and b.status='active' and b.paid_until>now()
  ) x order by ends_at desc nulls first,origin limit 1
$$;
revoke all on function lectorlab.current_access(uuid) from public,anon,authenticated;

-- Serialize requests for a single reader. Retries reuse one Stripe idempotency
-- key, including at a half-hour boundary. No competing monthly/annual sessions.
create function public.lectorlab_checkout_attempt(p_owner uuid,p_period text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a lectorlab.checkout_attempts; email_hash text;
begin
  if p_period is null or p_period not in ('monthly','yearly') then return null; end if;
  select encode(sha256(convert_to(lower(trim(u.email)),'UTF8')),'hex') into email_hash
    from auth.users u join lectorlab.billing_testers t on u.id=t.owner_id
    where u.id=p_owner and u.email_confirmed_at is not null for update of u;
  if email_hash is null then return null; end if;
  perform 1 from public.profiles where id=p_owner for update;
  if not found or exists(select from lectorlab.current_access(p_owner))
    or exists(select from lectorlab.billing where owner_id=p_owner and status not in ('canceled','incomplete_expired'))
    or exists(select from lectorlab.vouchers where buyer_ref=email_hash and revoked_at is null and redeemed_at is null)
    then return null; end if;
  select * into a from lectorlab.checkout_attempts where owner_id=p_owner;
  if not found or a.expires_at<=now() then
    insert into lectorlab.checkout_attempts(owner_id,period,expires_at)
      values(p_owner,p_period,date_trunc('second',now())+interval '60 minutes')
    on conflict(owner_id) do update set period=excluded.period,nonce=excluded.nonce,expires_at=excluded.expires_at
    returning * into a;
  end if;
  if a.period<>p_period then return null; end if;
  return jsonb_build_object('nonce',a.nonce,'expires',extract(epoch from a.expires_at)::bigint);
end $$;

-- Snapshot retrieved from Stripe by a signed webhook. The opaque checkout
-- reference must have been issued by the server, not just supplied by a client.
create function public.lectorlab_sync_billing(
  p_event text,p_created bigint,p_owner uuid,p_nonce uuid,p_sub text,p_customer text,
  p_period text,p_status text,p_until timestamptz,p_ending boolean
) returns text language plpgsql security definer set search_path='' as $$
declare old_row lectorlab.billing;
begin
  perform 1 from lectorlab.billing_testers where owner_id=p_owner for update;
  if not found then return 'ignored'; end if;
  perform 1 from public.profiles where id=p_owner for update;
  if exists(select from lectorlab.billing_events where event_id=p_event) then return 'duplicate'; end if;
  select * into old_row from lectorlab.billing where subscription_id=p_sub for update;
  if found then
    if old_row.owner_id is distinct from p_owner or old_row.customer_id is distinct from p_customer then return 'ignored'; end if;
    if old_row.status in ('canceled','incomplete_expired') or
       (old_row.observed_at>p_created and p_status not in ('canceled','incomplete_expired')) then return 'stale'; end if;
  elsif not exists(select from lectorlab.checkout_attempts
       where owner_id=p_owner and nonce=p_nonce and period=p_period) then return 'ignored';
  end if;
  insert into lectorlab.billing(subscription_id,owner_id,customer_id,period,status,paid_until,ending,observed_at)
    values(p_sub,p_owner,p_customer,p_period,p_status,p_until,p_ending,p_created)
    on conflict(subscription_id) do update set status=excluded.status,period=excluded.period,
      paid_until=excluded.paid_until,ending=excluded.ending,observed_at=excluded.observed_at;
  insert into lectorlab.billing_events(event_id,subscription_id) values(p_event,p_sub);
  delete from lectorlab.checkout_attempts where owner_id=p_owner and nonce=p_nonce;
  return 'recorded';
end $$;

revoke all on function public.lectorlab_checkout_attempt(uuid,text),
 public.lectorlab_sync_billing(text,bigint,uuid,uuid,text,text,text,text,timestamptz,boolean)
 from public,anon,authenticated;
grant execute on function public.lectorlab_checkout_attempt(uuid,text),
 public.lectorlab_sync_billing(text,bigint,uuid,uuid,text,text,text,text,timestamptz,boolean)
 to service_role;
commit;
