-- Niveles superados en los desvíos opcionales. Se combina el máximo por reto.
-- Cada dispositivo puede subir su mejor marca aun sin conocer la de otro.
begin;
create table public.detour_levels (
  user_id uuid not null references auth.users(id) on delete cascade,
  game text not null check (game in ('tray','radar','intruder','switch')),
  level smallint not null check (level between 1 and 3),
  primary key (user_id, game, level)
);
alter table public.detour_levels enable row level security;
revoke all on public.detour_levels from public, anon, authenticated;
grant select,insert on public.detour_levels to authenticated;
create policy read_own_detours on public.detour_levels
  for select to authenticated using (user_id = (select auth.uid()));
create policy add_own_detours on public.detour_levels
  for insert to authenticated with check (user_id = (select auth.uid()));
commit;
