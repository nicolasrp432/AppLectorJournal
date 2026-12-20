-- Isolated database with the 30 server episodes loaded.
begin;
do $$ begin
  assert (select count(*)=30 from lectorlab.episodes);
  assert not has_table_privilege('authenticated','lectorlab.episodes','select');
  assert not has_table_privilege('authenticated','lectorlab.opened_episodes','insert');
  assert not has_function_privilege('anon','public.lectorlab_episode(uuid,integer,integer)','execute');
end $$;
insert into auth.users(id,email,email_confirmed_at)
values ('00000000-0000-4000-8000-000000000033','serial@example.invalid',now());
insert into public.profiles(id) values ('00000000-0000-4000-8000-000000000033') on conflict do nothing;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000033',true);
update lectorlab.launch set trials_open=true;
set local role authenticated;
do $$ begin
  assert public.lectorlab_episode(auth.uid(),2,3) is null;
  assert public.activate_lectorlab('trial',auth.uid())='activated';
  assert public.lectorlab_episode(gen_random_uuid(),2,3) is null;
  assert public.lectorlab_episode(auth.uid(),6,9) is null;
  assert public.lectorlab_episode(auth.uid(),2,3)->>'title'='Una coma en el guion';
  assert jsonb_array_length(public.lectorlab_episode(auth.uid(),2,3)->'tasks')=4;
end $$;
reset role;
update lectorlab.trials set started_at=now()-interval '168 hours' where owner_id=auth.uid();
set local role authenticated;
do $$ begin
  assert public.lectorlab_episode(auth.uid(),2,3) is not null;
  assert public.lectorlab_episode(auth.uid(),2,4) is null;
end $$;
rollback;
