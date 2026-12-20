begin;
create table lectorlab.episodes(
  world smallint not null check (world between 2 and 6),
  episode smallint not null check (episode between 3 and 8),
  body jsonb not null check (jsonb_typeof(body)='object' and body ?& array['story','title','transfer','tasks']),
  primary key(world,episode)
);
create table lectorlab.opened_episodes(
  owner_id uuid not null references auth.users(id) on delete cascade,
  world smallint not null,
  episode smallint not null,
  opened_at timestamptz not null default now(),
  primary key (owner_id,world,episode),
  foreign key(world,episode) references lectorlab.episodes(world,episode)
);
alter table lectorlab.episodes enable row level security;
alter table lectorlab.opened_episodes enable row level security;
revoke all on lectorlab.episodes,lectorlab.opened_episodes from public,anon,authenticated;

create function public.lectorlab_episode(p_expected_owner uuid,p_world integer,p_episode integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); item jsonb;
begin
  if uid is null or uid is distinct from p_expected_owner then return null; end if;
  if public.is_premium(uid) then
    insert into lectorlab.opened_episodes(owner_id,world,episode)
      select uid,e.world,e.episode from lectorlab.episodes e
      where e.world=p_world and e.episode=p_episode
      on conflict do nothing;
  end if;
  select e.body into item from lectorlab.episodes e
    join lectorlab.opened_episodes a using(world,episode)
    where a.owner_id=uid and e.world=p_world and e.episode=p_episode;
  return item;
end $$;
revoke all on function public.lectorlab_episode(uuid,integer,integer) from public,anon;
grant execute on function public.lectorlab_episode(uuid,integer,integer) to authenticated;
commit;
