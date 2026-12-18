-- Ejecutar solo en una base desechable después de la migración de training_events.
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),
                                  ('00000000-0000-4000-8000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
do $$
declare
  candidate jsonb;
  sample jsonb := '{"kind":"schulte","size":3,"direction":2,"seconds":12.5,"errors":0,"guided":true}';
begin
  for i in 1..2 loop
    insert into public.training_events(user_id,finished_ms,payload)
      values (auth.uid(),100,sample) on conflict (user_id,finished_ms) do nothing;
  end loop;
  if (select count(*) from public.training_events) <> 1 then
    raise exception 'Se duplicó o perdió el intento';
  end if;
  begin
    insert into public.training_events values ('00000000-0000-4000-8000-000000000002',101,sample);
    raise exception 'Escritura en otra cuenta';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.training_events values (auth.uid(),102,sample || '{"answer":"texto"}');
    raise exception 'Se aceptó texto libre';
  exception when check_violation then null;
  end;
  insert into public.training_events values
    (auth.uid(),105,'{"kind":"practice","exercise":"coast9","level":0}'),
    (auth.uid(),106,'{"kind":"rhythm","index":1,"right":true,"span":3,"pace":180,"mode":"guide","guidedFinish":true}');
  begin
    insert into public.training_events values
      (auth.uid(),107,'{"kind":"rhythm","index":1,"right":true,"span":3,"pace":180,"mode":"other"}');
    raise exception 'Se aceptó una modalidad desconocida';
  exception when check_violation then null;
  end;
  insert into public.training_events
    select auth.uid(), 1000 + w*100 + n,
           jsonb_build_object('kind','practice','exercise',format('world%sstep%s',w,n),'level',0)
    from unnest(array[2,3,4,6]) w cross join generate_series(1,12) n;
  for candidate in select * from (values
    ('{"kind":"practice","exercise":"world5step1","level":0}'::jsonb),
    ('{"kind":"practice","exercise":"world2step0","level":0}'::jsonb),
    ('{"kind":"practice","exercise":"world4step13","level":0}'::jsonb),
    ('{"kind":"practice","exercise":"world6step12","level":1}'::jsonb),
    ('{"kind":"practice","exercise":"world6step1","level":0,"answer":"texto"}'::jsonb)
  ) as invalid(payload) loop
    begin
      insert into public.training_events values (auth.uid(),108,candidate);
      raise exception 'Se aceptó un paso de aventura inválido';
    exception when check_violation then null;
    end;
  end loop;
  begin
    update public.training_events set finished_ms=104;
    raise exception 'Se pudo modificar la marca';
  exception when insufficient_privilege then null;
  end;
end $$;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
do $$
begin
  if exists(select from public.training_events) then
    raise exception 'Se leyeron los datos de otra cuenta';
  end if;
end $$;
rollback;
