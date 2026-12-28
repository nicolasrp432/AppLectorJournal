-- Daily reading reminder for the web. No text and no reading data are sent: the
-- push is empty and the browser writes the notice with what it already has.
create extension if not exists pg_cron;
create extension if not exists pg_net;

begin;
create table public.push_reminders (
  -- Only the known push services, because the server will call this address.
  endpoint text primary key check (
    length(endpoint) <= 1024 and endpoint ~
    '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/[!-~]+$'
  ),
  user_id uuid not null references auth.users(id) on delete cascade,
  hour smallint not null check (hour between 0 and 23),
  zone text not null check (length(zone) <= 64),
  last_sent date,
  created_at timestamptz not null default now()
);
create index push_reminders_user on public.push_reminders(user_id);
alter table public.push_reminders enable row level security;
revoke all on public.push_reminders from public, anon, authenticated;
grant select, delete on public.push_reminders to authenticated;
create policy read_own_reminders on public.push_reminders for select to authenticated using (user_id = (select auth.uid()));
create policy delete_own_reminders on public.push_reminders for delete to authenticated using (user_id = (select auth.uid()));

-- A browser has one address. If another account signs in there, it takes it over.
create function public.save_push_reminder(p_endpoint text, p_hour integer, p_zone text)
returns void language plpgsql security definer set search_path = '' as $$
declare reader uuid := auth.uid();
begin
  if reader is null then raise exception 'login_required'; end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = p_zone) then
    raise exception 'invalid_zone';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('push:' || reader, 0));
  if (select count(*) from public.push_reminders where user_id = reader and endpoint <> p_endpoint) >= 10 then
    raise exception 'too_many_devices';
  end if;
  insert into public.push_reminders(endpoint, user_id, hour, zone)
  values (p_endpoint, reader, p_hour, p_zone)
  on conflict (endpoint) do update
    set user_id = excluded.user_id, hour = excluded.hour, zone = excluded.zone,
        last_sent = case when push_reminders.user_id = excluded.user_id then push_reminders.last_sent end;
end;
$$;
revoke all on function public.save_push_reminder(text, integer, text) from public, anon;
grant execute on function public.save_push_reminder(text, integer, text) to authenticated;

-- The signing key is created by the function on its first run and never leaves Vault
-- except to that function. Browsers only get its public half.
create function public.push_public_key()
returns text language sql stable security definer set search_path = '' as $$
  select decrypted_secret::jsonb->>'public' from vault.decrypted_secrets where name = 'push_vapid';
$$;
revoke all on function public.push_public_key() from public, anon;
grant execute on function public.push_public_key() to authenticated;

select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'push_cron_key');

-- Hands over the devices whose hour has come and marks them, so a repeated call
-- cannot notify twice. Nobody is notified on a day they already trained. After
-- three missed days the reminder only comes back on days 7, 14 and 30.
create function public.push_batch(p_key text, p_new jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare vapid text; targets jsonb;
begin
  if p_key is distinct from (select decrypted_secret from vault.decrypted_secrets where name = 'push_cron_key')
    or p_key is null then return null; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('push_batch', 0));
  select decrypted_secret into vapid from vault.decrypted_secrets where name = 'push_vapid';
  if vapid is null then
    if p_new is null then return '{"vapid":null,"endpoints":[]}'::jsonb; end if;
    vapid := p_new::text;
    perform vault.create_secret(vapid, 'push_vapid');
  end if;
  with due as (
    select r.endpoint, r.user_id, r.zone, (now() at time zone r.zone)::date as today, r.created_at
    from public.push_reminders r
    where extract(hour from now() at time zone r.zone) = r.hour
      and r.last_sent is distinct from (now() at time zone r.zone)::date
  ), seen as (
    select d.*, coalesce((
      select max(m.ms) from (
        select (v #>> '{}')::numeric as ms from public.learning_state l,
          lateral (
            select pg_catalog.jsonb_path_query(l.payload, 'lax $.days[*] ? (@ > 0 && @ < 8640000000000000)', '{}', true) as v
            union all
            select pg_catalog.jsonb_path_query(l.payload, 'lax $.preferences.values.routine.log[*].at ? (@ > 0 && @ < 8640000000000000)', '{}', true)
          ) x where l.user_id = d.user_id
        union all
        select t.finished_ms::numeric from public.training_events t where t.user_id = d.user_id
        union all
        select e.finished_ms::numeric from public.mission_events e where e.user_id = d.user_id
      ) m
    ), extract(epoch from d.created_at) * 1000) as last_ms
    from due d
  ), picked as (
    select endpoint, today from seen
    where today - (to_timestamp(least(last_ms, 4102444800000)::double precision / 1000) at time zone zone)::date
      in (1, 2, 3, 7, 14, 30)
    limit 500
  ), marked as (
    update public.push_reminders r set last_sent = p.today from picked p
    where r.endpoint = p.endpoint returning r.endpoint
  )
  select coalesce(jsonb_agg(endpoint), '[]'::jsonb) into targets from marked;
  return jsonb_build_object('vapid', vapid::jsonb, 'endpoints', targets);
end;
$$;
-- The browser told its push service to forget these addresses.
create function public.push_drop(p_key text, p_endpoints text[])
returns void language sql security definer set search_path = '' as $$
  delete from public.push_reminders where endpoint = any(p_endpoints)
    and p_key = (select decrypted_secret from vault.decrypted_secrets where name = 'push_cron_key');
$$;
revoke all on function public.push_batch(text, jsonb), public.push_drop(text, text[]) from public, anon, authenticated;
grant execute on function public.push_batch(text, jsonb), public.push_drop(text, text[]) to service_role;

select cron.schedule('push-reminders', '0 * * * *', $$
  select net.http_post(
    url := 'https://bxrofvzuvjxefpjcplof.supabase.co/functions/v1/push-reminders',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-key',
      (select decrypted_secret from vault.decrypted_secrets where name = 'push_cron_key')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  ) where exists (select 1 from public.push_reminders);
$$);
commit;
