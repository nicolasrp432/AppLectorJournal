begin;
create table public.learning_state (
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision bigint not null check (revision between 1 and 9007199254740991),
 payload jsonb not null check (
   jsonb_typeof(payload)='object' and octet_length(payload::text)<=1048576
   and payload - array['journal','checks','diagnostics','preferences','academy','days'] = '{}'::jsonb
 )
);
alter table public.learning_state enable row level security;
revoke all on public.learning_state from public, anon, authenticated;
grant select,insert,update(revision,payload) on public.learning_state to authenticated;
create policy read_own_learning on public.learning_state for select to authenticated using (user_id=(select auth.uid()));
create policy add_own_learning on public.learning_state for insert to authenticated with check (user_id=(select auth.uid()) and revision=1);
create policy update_own_learning on public.learning_state for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
commit;
