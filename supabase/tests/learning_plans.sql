-- Isolated Postgres only. No emails, payments or provider calls.
begin;
insert into auth.users(id,email,email_confirmed_at)
values ('00000000-0000-4000-8000-000000000022','plans@example.invalid',now());
insert into public.profiles(id) values ('00000000-0000-4000-8000-000000000022') on conflict do nothing;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000022',true);
set local role anon;
do $$ begin
  assert not has_function_privilege(current_user,'public.lectorlab_tutor_access()','execute');
end $$;
reset role;
update lectorlab.launch set campaigns_open=true, trials_open=false;
set local role authenticated;
do $$ begin
  assert public.lectorlab_tutor_access()='ok';
  assert public.lectorlab_promotion(auth.uid()) is null;
end $$;
reset role;
update lectorlab.launch set plans_open=true;
set local role authenticated;
do $$ begin
  assert public.lectorlab_tutor_access()='denied';
  assert public.lectorlab_promotion(gen_random_uuid()) is null;
  assert public.lectorlab_promotion(auth.uid())='premium';
  assert public.lectorlab_promotion(auth.uid()) is null;
end $$;
reset role;
delete from lectorlab.promotions where owner_id=auth.uid();
update lectorlab.launch set trials_open=true;
set local role authenticated;
do $$ begin
  assert public.activate_lectorlab('trial',auth.uid())='activated';
  assert public.lectorlab_promotion(auth.uid()) is null;
  for i in 1..10 loop assert public.lectorlab_tutor_access()='ok'; end loop;
end $$;
reset role;
-- Same account, another authenticated request.
set local role authenticated;
do $$ begin
  assert public.lectorlab_tutor_access()='day';
end $$;
reset role;
update public.ai_usage_counters set window_start=window_start-interval '24 hours'
  where user_id=auth.uid() and fn='lectorlab-tutor-day';
do $$ begin assert public.lectorlab_tutor_access()='ok'; end $$;
update lectorlab.trials set started_at=now()-interval '168 hours' where owner_id=auth.uid();
do $$ begin assert public.lectorlab_tutor_access()='denied'; end $$;
select public.record_lectorlab_book(repeat('b',64),encode(sha256('plans@example.invalid'),'hex'),false);
set local role authenticated;
do $$ begin
  assert public.activate_lectorlab('book',auth.uid())='activated';
  assert public.lectorlab_tutor_access()='ok';
  assert public.lectorlab_promotion(auth.uid()) is null;
end $$;
reset role;
update lectorlab.vouchers set revoked_at=now() where owner_id=auth.uid();
update auth.users set email_confirmed_at=null where id=auth.uid();
set local role authenticated;
do $$ begin
  assert public.lectorlab_tutor_access()='denied';
  assert public.lectorlab_promotion(auth.uid()) is null;
end $$;
rollback;
