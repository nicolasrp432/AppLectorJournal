-- Ejecutar solo en una base desechable con las migraciones detour_levels y six_detour_levels.
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),
                                  ('00000000-0000-4000-8000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
do $$
declare n integer;
begin
  insert into public.detour_levels
    select auth.uid(), game, level from unnest(array['tray','radar','intruder','switch']) game
    cross join generate_series(1,6) level;
  insert into public.detour_levels values (auth.uid(),'tray',1)
    on conflict (user_id, game, level) do nothing;
  if (select count(*) from public.detour_levels) <> 24 then
    raise exception 'Se perdieron o duplicaron marcas';
  end if;
  begin
    insert into public.detour_levels values ('00000000-0000-4000-8000-000000000002','radar',1);
    raise exception 'Escritura en otra cuenta';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.detour_levels values (auth.uid(),'texto',1);
    raise exception 'Se admitió texto libre';
  exception when check_violation then null;
  end;
  foreach n in array array[0,7] loop
    begin
      insert into public.detour_levels values (auth.uid(),'tray',n);
      raise exception 'Se admitió un nivel inválido';
    exception when check_violation then null;
    end;
  end loop;
  begin
    update public.detour_levels set level=2;
    raise exception 'Se modificaron marcas';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.detour_levels;
    raise exception 'Borrado de marcas por cliente';
  exception when insufficient_privilege then null;
  end;
end $$;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
do $$
begin
  if exists(select from public.detour_levels) then
    raise exception 'Lectura de otra cuenta';
  end if;
  insert into public.detour_levels values (auth.uid(),'tray',1);
end $$;
set local role anon;
do $$
begin
  begin
    perform * from public.detour_levels;
    raise exception 'Lectura anónima';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.detour_levels values ('00000000-0000-4000-8000-000000000002','switch',2);
    raise exception 'Escritura anónima';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
delete from auth.users where id='00000000-0000-4000-8000-000000000001';
do $$
begin
  if (select count(*) from public.detour_levels) <> 1 then
    raise exception 'Borrado en cascada incorrecto';
  end if;
end $$;
rollback;
