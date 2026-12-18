-- Métricas de práctica. Sin audio, texto libre ni respuestas.
begin;
create table public.training_events (
 user_id uuid not null references auth.users(id) on delete cascade,
 finished_ms bigint not null check (finished_ms between 1 and 8640000000000000),
 primary key (user_id,finished_ms),
 payload jsonb not null check (jsonb_typeof(payload)='object' and octet_length(payload::text)<=384),
 constraint valid_training_result check ((case payload->>'kind'
 when 'schulte' then
   payload - array['kind','size','direction','seconds','errors','guided'] = '{}'::jsonb
   and payload->'size' in ('3','4','5','6','7') and payload->'direction' in ('0','1','2')
   and jsonb_typeof(payload->'guided')='boolean'
   and jsonb_typeof(payload->'seconds')='number' and (payload->>'seconds')::numeric between 0.01 and 86400
   and (payload->'errors')::text ~ '^[0-9]{1,6}$'
 when 'attention' then
   payload - array['kind','mode','level','hits','total','centers'] = '{}'::jsonb
   and payload->>'mode' in ('center','shapes') and payload->'level' in ('0','1','2')
   and payload->'total'='5' and (payload->'hits')::text ~ '^[0-5]$' and (payload->'centers')::text ~ '^[0-5]$'
 when 'baseline' then
   payload - array['kind','index','seconds','hits','ppm'] = '{}'::jsonb
   and payload->'index' in ('0','1') and (payload->'hits')::text ~ '^[0-3]$'
   and jsonb_typeof(payload->'seconds')='number' and (payload->>'seconds')::numeric between 6 and 86400
   and (payload->'ppm')::text ~ '^[1-9][0-9]{0,3}$'
 when 'rhythm' then
   payload - array['kind','index','right','span','pace','mode','guidedFinish'] = '{}'::jsonb
   and (not (payload ? 'mode') or coalesce(payload->>'mode' in ('scroll','guide','rsvp','chunk','page'), false))
   and (not (payload ? 'guidedFinish') or jsonb_typeof(payload->'guidedFinish')='boolean')
   and (payload->'index')::text ~ '^[0-9]{1,4}$' and jsonb_typeof(payload->'right')='boolean'
   and payload->'span' in ('1','2','3','4') and (payload->'pace')::text ~ '^[0-9]{2,3}$'
   and (payload->>'pace')::integer between 80 and 400
 when 'practice' then
   payload - array['kind','level','exercise'] = '{}'::jsonb
   and (payload->>'exercise' in ('news','panaderia','audio','butacas','tazas','terraza','zumbido','maleta',
     'reading_test','reading','focus_circle','wordspan','loci','comprehension','freereading','boss','coast5','coast9','coast10','coast11','coast12')
     or (payload->>'exercise' ~ '^world[2346]step([1-9]|1[0-2])$' and payload->'level' = '0'::jsonb))
   and (payload->'level')::text ~ '^[0-9]{1,4}$'
 else false end) is true)
);
alter table public.training_events enable row level security;
revoke all on public.training_events from public, anon, authenticated;
grant select,insert on public.training_events to authenticated;
create policy read_own_training on public.training_events
 for select to authenticated using (user_id=(select auth.uid()));
create policy add_own_training on public.training_events
 for insert to authenticated with check (user_id=(select auth.uid()));
commit;
