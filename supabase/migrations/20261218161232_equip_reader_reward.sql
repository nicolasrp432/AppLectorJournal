-- An authenticated reader can buy and equip in one transaction. Keep the existing owner RLS.
create function public.equip_reader_reward(p_reader uuid, p_reward text, p_price integer)
returns integer language plpgsql security invoker set search_path = '' as $$
declare
  reader uuid := auth.uid();
  balance integer;
  price integer;
  family text := split_part(p_reward,'-',1);
  acquired boolean;
begin
  if reader is null or reader is distinct from p_reader then raise exception 'login_required'; end if;
  select xp into strict balance from public.profiles where id=reader for update;
  select cost into price from (values
    ('theme-green',0),('theme-lagoon',0),('theme-berry',0),('theme-indigo',0),
    ('theme-blue',400),('theme-amber',600),('theme-sunset',800),('theme-violet',1200),
    ('theme-rose',1000),('theme-mint',900),('theme-night',2000),
    ('avatar-focus',0),('avatar-swift',0),('avatar-calm',500),('avatar-joy',700),
    ('avatar-memo',900),('avatar-loci',900),('avatar-boss',1500),
    ('bg-default',0),('bg-dawn',0),('bg-cafe',600),('bg-library',600),('bg-forest',800),('bg-space',1100),
    ('badge-none',0),('badge-compass',0),('badge-explorer',300),('badge-flame',500),
    ('badge-medal',800),('badge-crown',1200),('pw-xp2x',500),('pw-hint',200)
  ) as catalogue(code,cost) where code=p_reward;
  if price is null then raise exception 'unknown_reward'; end if;
  select exists(select 1 from public.owned_rewards where user_id=reader and reward_id=p_reward) into acquired;
  if not acquired then
    if price is distinct from p_price or price>balance then raise exception 'check_balance'; end if;
    if price>0 then
      update public.profiles set xp=xp-price where id=reader returning xp into strict balance;
    end if;
  end if;
  if family <> 'pw' then
    update public.owned_rewards set equipped=false where user_id=reader and equipped
      and split_part(reward_id,'-',1)=family and reward_id<>p_reward;
  end if;
  insert into public.owned_rewards(user_id,reward_id,equipped,acquired_at)
    values (reader,p_reward,family<>'pw',now())
    on conflict(user_id,reward_id) do update set equipped=excluded.equipped;
  if family='avatar' then
    update public.profiles set avatar=split_part(p_reward,'-',2)::public.mascot_key,avatar_url=null where id=reader;
  end if;
  return balance;
end;
$$;
revoke all on function public.equip_reader_reward(uuid,text,integer) from public,anon;
grant execute on function public.equip_reader_reward(uuid,text,integer) to authenticated;
