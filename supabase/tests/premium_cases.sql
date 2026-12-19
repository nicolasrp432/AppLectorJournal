-- Only in an isolated test DB. No real sign-ins or charges.
begin;
update lectorlab.launch set trials_open=true,campaigns_open=false;
insert into auth.users(id,email,email_confirmed_at)
values ('00000000-0000-4000-8000-000000000004','cases@example.invalid',now());
insert into public.profiles(id) values ('00000000-0000-4000-8000-000000000004') on conflict do nothing;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
set local role anon;
do $$ begin
  assert not has_function_privilege(current_user,'public.lectorlab_case(uuid,integer)','execute');
  assert not has_function_privilege(current_user,'public.lectorlab_answer(uuid,integer,integer)','execute');
  assert not has_function_privilege(current_user,'public.lectorlab_promotion(uuid)','execute');
end $$;
reset role;
set local role authenticated;
do $$ begin
  assert public.lectorlab_case(auth.uid()) is null;
  assert public.lectorlab_answer(auth.uid(),1,1) is null;
  assert public.lectorlab_promotion(auth.uid()) is null;
end $$;
reset role;
update lectorlab.launch set campaigns_open=true;
set local role authenticated;
do $$ begin
  assert public.lectorlab_promotion(gen_random_uuid()) is null;
  assert public.lectorlab_promotion(auth.uid())='trial';
  assert public.lectorlab_promotion(auth.uid()) is null;
end $$;
reset role;
update lectorlab.promotions set shown_on=shown_on-1 where owner_id=auth.uid();
insert into lectorlab.promotions select auth.uid(),(now() at time zone 'UTC')::date-n from generate_series(2,3) n;
do $$ begin
  assert public.lectorlab_promotion(auth.uid()) is null;
end $$;
update lectorlab.promotions set shown_on=shown_on-4 where owner_id=auth.uid();
select public.record_lectorlab_book(repeat('e',64), encode(sha256('cases@example.invalid'),'hex'),false);
set local role authenticated;
do $$ begin
  assert public.lectorlab_promotion(auth.uid())='book';
  assert public.activate_lectorlab('trial',auth.uid())='activated';
end $$;
reset role;
delete from lectorlab.promotions where owner_id=auth.uid();
set local role authenticated;
do $$ declare item jsonb; result jsonb;
begin
  assert public.lectorlab_promotion(auth.uid()) is null;
  assert public.lectorlab_case(gen_random_uuid()) is null;
  assert public.lectorlab_answer(gen_random_uuid(),1,0) is null;
  assert public.lectorlab_answer(auth.uid(),1,3) is null;
  assert public.lectorlab_answer(auth.uid(),99,1) is null;
  item:=public.lectorlab_case(auth.uid());
  assert item->>'id'='1' and item->>'total'='4' and item->>'completed'='0';
  assert not (item ?| array['answer','why','solution']);
  result:=public.lectorlab_answer(auth.uid(),1,0);
  assert result->>'first'='true' and result->>'correct'='false' and result->>'following'='2';
  result:=public.lectorlab_answer(auth.uid(),1,1);
  assert result->>'first'='false' and result->>'correct'='true' and result->>'hits'='0';
  assert public.lectorlab_case(auth.uid())->>'id'='2';
  perform public.lectorlab_answer(auth.uid(),2,2);
  perform public.lectorlab_answer(auth.uid(),3,0);
  result:=public.lectorlab_answer(auth.uid(),4,1);
  assert result->>'completed'='4' and result->>'hits'='3' and result->>'following' is null;
  assert public.lectorlab_case(auth.uid(),3)->>'id'='3';
end $$;
reset role;
update lectorlab.trials set started_at=now()-interval '168 hours' where owner_id=auth.uid();
set local role authenticated;
do $$ begin
  assert public.lectorlab_case(auth.uid(),2) is null;
  assert public.lectorlab_answer(auth.uid(),1,1) is null;
  assert public.lectorlab_promotion(auth.uid())='book';
end $$;
rollback;
