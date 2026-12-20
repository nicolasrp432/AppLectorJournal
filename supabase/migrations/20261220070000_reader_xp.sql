-- xp is the existing spendable balance. route_xp records the part already
-- credited, not a second balance. A purchase never resets this watermark.
alter table public.profiles add column route_xp integer not null default 0
  check (route_xp between 0 and 1450);

create function public.sync_reader_xp(p_reader uuid)
returns table (xp integer, route_xp integer, level integer)
language plpgsql security definer set search_path = '' as $$
declare
  reader uuid := auth.uid();
  steps int[] := array[0,0,0,0,0,0];
  e record;
  p jsonb;
  w integer;
  n integer;
  due bigint;
  total integer := 0;
  credited integer;
  day_ms constant bigint := 86400000;
begin
  if reader is null or reader is distinct from p_reader then raise exception 'login_required'; end if;
  select f.route_xp into strict credited from public.profiles f where f.id=reader for update;

  -- Replay confirmed events in order, just like coastState and worldStates.
  -- Extended baselines are stored in learning_state for older clients.
  for e in
    select t.finished_ms, t.payload from public.training_events t where t.user_id=reader
    union all
    select (d->>'at')::bigint, '{"kind":"baseline"}'::jsonb
    from public.learning_state l cross join lateral jsonb_array_elements(
      case when jsonb_typeof(l.payload->'diagnostics')='array'
        then l.payload->'diagnostics' else '[]'::jsonb end) d
    where l.user_id=reader and d->>'kind'='baseline' and d->>'at' ~ '^[1-9][0-9]{0,15}$'
    order by 1
  loop
    p := e.payload;
    w := 1;
    if p->>'kind'='practice' and p->>'exercise' ~ '^world[2346]step' then
      w := substr(p->>'exercise',6,1)::int;
      n := steps[w]+1;
      if p->>'exercise' <> 'world'||w||'step'||n or p->>'level'<>'0' then continue; end if;
    else
      n := steps[1]+1;
      if (case n
        when 1 then p->>'kind'='baseline'
        when 2 then p @> '{"kind":"schulte","direction":0,"errors":0}'
        when 3 then p @> '{"kind":"attention","mode":"shapes"}' and p->>'hits' in ('4','5')
        when 4 then p @> '{"kind":"rhythm","right":true}'
        when 6 then p @> '{"kind":"attention","mode":"center"}' and p->>'hits' in ('3','4','5')
        when 7 then p @> '{"kind":"schulte","direction":1,"errors":0}'
        when 8 then p @> '{"kind":"rhythm","right":true,"mode":"guide","guidedFinish":true}' and p->>'span' in ('2','3','4')
        else n in (5,9,10,11,12) and p @> '{"kind":"practice","level":0}'
          and p->>'exercise'='coast'||n and (n<>11 or e.finished_ms>=due)
      end) is not true then continue; end if;
      if n=9 then due := e.finished_ms+day_ms; end if;
    end if;
    steps[w] := n;
    total := total + case n when 5 then 20 when 12 then 30 else 10 end;
  end loop;

  -- One first completion and at most two spaced reviews for each valley case.
  for e in
    with starts as (
      select quest, min(finished_ms) as t from public.mission_events
      where user_id=reader and slot=0 group by quest
    ), reviews as (
      select s.*, (select min(m.finished_ms) from public.mission_events m
        where m.user_id=reader and m.quest=s.quest and m.slot=1 and m.finished_ms>=s.t+day_ms) as r
      from starts s
    )
    select v.*, exists(select 1 from public.mission_events m where m.user_id=reader
      and m.quest=v.quest and m.slot=2 and m.finished_ms>=greatest(v.t+7*day_ms,v.r+day_ms)) as last_ok
    from reviews v
  loop
    total := total + case when e.r is null then 50 when e.last_ok then 100 else 75 end;
  end loop;

  if total > credited then
    update public.profiles f set xp=f.xp+total-credited, route_xp=total,
      level=greatest(f.level, least(10,1+(f.xp+total-credited)/500))
      where f.id=reader;
  end if;
  return query select f.xp::int,f.route_xp,f.level::int from public.profiles f where f.id=reader;
end;
$$;
revoke all on function public.sync_reader_xp(uuid) from public, anon;
grant execute on function public.sync_reader_xp(uuid) to authenticated;

-- Legacy exercises, lessons and flashcards already write to profiles.xp.
-- Add their delta under the caller's existing RLS instead of overwriting
-- a purchase or a route credit made while another device was offline.
create table public.reader_xp_receipts (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id text not null check(length(event_id) between 4 and 96),
  primary key(user_id,event_id)
);
alter table public.reader_xp_receipts enable row level security;
revoke all on public.reader_xp_receipts from public, anon, authenticated;
grant select,insert on public.reader_xp_receipts to authenticated;
create policy xp_receipts_read on public.reader_xp_receipts for select to authenticated using (user_id=(select auth.uid()));
create policy xp_receipts_add on public.reader_xp_receipts for insert to authenticated with check (user_id=(select auth.uid()));

create function public.credit_reader_activity(p_reader uuid,p_event text,p_delta integer)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null or auth.uid() is distinct from p_reader then raise exception 'login_required'; end if;
  if p_delta is null or p_delta not between 1 and 10000 then raise exception 'invalid_credit'; end if;
  insert into public.reader_xp_receipts(user_id,event_id) values(p_reader,p_event) on conflict do nothing;
  if found then
    update public.profiles f set xp=f.xp+p_delta, level=greatest(f.level,least(10,1+(f.xp+p_delta)/500))
      where f.id=p_reader;
    if not found then raise exception 'missing_reader'; end if;
  end if;
end;
$$;
revoke all on function public.credit_reader_activity(uuid,text,integer) from public, anon;
grant execute on function public.credit_reader_activity(uuid,text,integer) to authenticated;
