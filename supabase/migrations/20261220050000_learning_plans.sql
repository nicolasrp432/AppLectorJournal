begin;
-- Independent of trial availability and first-party campaign delivery.
alter table lectorlab.launch add column plans_open boolean not null default false;

-- Only the caller's own account. The client cannot set a budget, clock or tier.
create function public.lectorlab_tutor_access()
returns text language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
  if uid is null then return 'denied'; end if;
  if (select not plans_open from lectorlab.launch where singleton) then
    return case when public.consume_ai_quota('ai-chat',40,3600) then 'ok' else 'hour' end;
  end if;
  if not public.is_premium(uid) then return 'denied'; end if;
  return case when public.consume_ai_quota('lectorlab-tutor-day',10,86400) then 'ok' else 'day' end;
end $$;
revoke all on function public.lectorlab_tutor_access() from public,anon;
grant execute on function public.lectorlab_tutor_access() to authenticated;

-- Only local campaign identifiers are returned. The UI owns all copy and routes.
create or replace function public.lectorlab_promotion(p_expected_owner uuid)
returns text language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); today date:=(now() at time zone 'UTC')::date; candidate text;
begin
  if uid is null or uid is distinct from p_expected_owner or (select campaigns_open from lectorlab.launch) is not true then return null; end if;
  perform 1 from public.profiles where id=uid for update;
  if not found then return null; end if;
  select case when book_available then 'book' when trial_available then 'trial'
    when (select plans_open from lectorlab.launch) then 'premium' end
  into candidate from public.lectorlab_account() where origin='free' and verified;
  if candidate is null then return null; end if;
  delete from lectorlab.promotions where owner_id=uid and shown_on<today-6;
  if (select count(*) from lectorlab.promotions where owner_id=uid)>=3 then return null; end if;
  insert into lectorlab.promotions values(uid,today) on conflict do nothing;
  if found then return candidate; end if;
  return null;
end $$;
commit;
