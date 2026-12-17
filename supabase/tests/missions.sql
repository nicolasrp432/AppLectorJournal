-- Solo en una base local desechable con los roles de Supabase y las migraciones
-- de cuotas y misiones. El script termina sin conservar lectores ni intentos.
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),
                                  ('00000000-0000-4000-8000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';

do $$
begin
  for i in 1..2 loop
    insert into public.mission_events(user_id,quest,slot,finished_ms,idea_mask,skipped,applied)
      values (auth.uid(),'panaderia',0,1000,3,false,true),
             (auth.uid(),'panaderia',1,86401000,1,false,null)
      on conflict (user_id,quest,slot,finished_ms) do nothing;
  end loop;
  if (select count(*) from public.mission_events) <> 2 then
    raise exception 'Se duplicaron o perdieron intentos';
  end if;
  begin
    insert into public.mission_events(user_id,quest,slot,finished_ms,idea_mask,skipped)
      values ('00000000-0000-4000-8000-000000000002','free',3,1000,0,false);
    raise exception 'Se pudo escribir para otra cuenta';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.mission_events set idea_mask=0;
    raise exception 'Se pudo modificar la puntuación';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.mission_events;
    raise exception 'Se pudo borrar el historial';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.mission_events(user_id,quest,slot,finished_ms,idea_mask,skipped)
      values (auth.uid(),'panaderia',2,1001,1,true);
    raise exception 'Se acreditaron ideas en un repaso omitido';
  exception when check_violation then null;
  end;
  for i in 1..41 loop
    if public.consume_ai_quota('ai-chat',40,3600) is distinct from (i <= 40) then
      raise exception 'Cuota incorrecta en la consulta %', i;
    end if;
  end loop;
end;
$$;

set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
do $$
begin
  if exists(select from public.mission_events) then
    raise exception 'Se pudo leer el progreso de otra cuenta';
  end if;
  if public.consume_ai_quota('ai-chat',40,3600) is not true then
    raise exception 'Se mezclaron las cuotas de los dos lectores';
  end if;
end;
$$;

set local role anon;
set local request.jwt.claim.sub = '';
do $$
begin
  begin
    perform id from public.mission_events limit 1;
    raise exception 'Acceso de lectura anónimo';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.mission_events(user_id,quest,slot,finished_ms,idea_mask,skipped)
      values ('00000000-0000-4000-8000-000000000001','free',3,1000,0,false);
    raise exception 'Acceso de escritura anónimo';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;
