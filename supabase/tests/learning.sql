-- Solo para la base desechable de pruebas.
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),
                                  ('00000000-0000-4000-8000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
do $$
begin
 insert into public.learning_state values(auth.uid(),1,'{}');
 update public.learning_state set revision=2,payload='{"checks":[]}' where revision=1;
 if not found then raise exception 'missing own update'; end if;
 update public.learning_state set revision=2,payload='{}' where revision=1;
 if found then raise exception 'stale update'; end if;
 begin
  update public.learning_state set payload='{"text":"private"}';
  raise exception 'unrestricted data';
 exception when check_violation then null; end;
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
 if exists(select from public.learning_state) then raise exception 'cross read'; end if;
 update public.learning_state set revision=3;
 if found then raise exception 'cross update'; end if;
 begin
   insert into public.learning_state values('00000000-0000-4000-8000-000000000003',1,'{}');
   raise exception 'cross insert';
 exception when insufficient_privilege then null; end;
 if has_table_privilege('anon','public.learning_state','select,insert,update,delete') or has_table_privilege('authenticated','public.learning_state','delete') then raise exception 'excess grants'; end if;
end $$;
rollback;
