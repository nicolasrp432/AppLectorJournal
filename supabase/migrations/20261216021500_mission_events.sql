-- Un evento por sesión terminada. El cliente solo añade filas, nunca
-- reemplaza la partida completa. Las respuestas y los borradores son locales.
begin;
create table public.mission_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  quest text not null,
  slot smallint not null,
  finished_ms bigint not null check (finished_ms between 1 and 8640000000000000),
  idea_mask smallint not null check (idea_mask between 0 and 3),
  skipped boolean not null,
  applied boolean,
  unique (user_id, quest, slot, finished_ms),
  check (not skipped or idea_mask = 0),
  check (
    (quest = 'free' and slot = 3 and idea_mask = 0 and not skipped and applied is null)
    or (
      quest in ('panaderia','audio','butacas','tazas','terraza','zumbido','maleta')
      and ((slot = 0 and applied is not null) or (slot in (1,2) and applied is null))
    )
  )
);
create index mission_events_by_reader on public.mission_events (user_id, id);
alter table public.mission_events enable row level security;
revoke all on public.mission_events from public, anon, authenticated;
grant select, insert on public.mission_events to authenticated;
create policy read_own_mission_events on public.mission_events
  for select to authenticated using (user_id = (select auth.uid()));
create policy add_own_mission_events on public.mission_events
  for insert to authenticated with check (user_id = (select auth.uid()));
commit;
