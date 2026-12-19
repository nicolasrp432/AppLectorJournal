begin;
update lectorlab.launch set trials_open=false;
insert into auth.users(id,email,email_confirmed_at) values
 ('00000000-0000-4000-8000-000000000001','one@example.invalid',now()),
 ('00000000-0000-4000-8000-000000000002','two@example.invalid',now()),
 ('00000000-0000-4000-8000-000000000003','three@example.invalid',null);
insert into public.profiles(id) select id from auth.users where email like '%@example.invalid' on conflict do nothing;
set local role anon;
do $$ begin
  assert not has_function_privilege(current_user,'public.lectorlab_account()','execute');
  assert not has_function_privilege(current_user,'public.activate_lectorlab(text,uuid)','execute');
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$ begin
  assert not has_schema_privilege(current_user,'lectorlab','usage');
  assert not has_function_privilege(current_user,'public.record_lectorlab_book(text,text,boolean)','execute');
  assert not has_column_privilege(current_user,'public.profiles','subscription_tier','update');
  assert (select origin='free' and not trial_available from public.lectorlab_account());
  assert public.activate_lectorlab('trial',auth.uid())='unavailable';
  assert public.activate_lectorlab('book',auth.uid())='unavailable';
  assert public.activate_lectorlab('book',gen_random_uuid())='account_changed';
end $$;
reset role;
update lectorlab.launch set trials_open=true;
set local role service_role;
select public.record_lectorlab_book(repeat('a',64), encode(sha256('one@example.invalid'),'hex'),false);
select public.record_lectorlab_book(repeat('a',64), encode(sha256('two@example.invalid'),'hex'),false);
select public.record_lectorlab_book(repeat('b',64), null,true);
select public.record_lectorlab_book(repeat('b',64), encode(sha256('two@example.invalid'),'hex'),false);
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $$ begin
  assert public.activate_lectorlab('trial',auth.uid())='verify_email';
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $$ begin
  assert not (select book_available from public.lectorlab_account());
  assert public.activate_lectorlab('book',auth.uid())='unavailable';
  assert public.lectorlab_case(auth.uid()) is null;
  assert public.activate_lectorlab('trial',auth.uid())='activated';
  assert public.lectorlab_case(auth.uid())->>'text' is not null;
  assert (select origin='trial' and expires_at=now()+interval '168 hours' from public.lectorlab_account());
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$ begin
  assert not public.is_premium('00000000-0000-4000-8000-000000000002');
  assert (select book_available and trial_available from public.lectorlab_account());
  assert public.activate_lectorlab('book',auth.uid())='activated';
  assert public.activate_lectorlab('book',auth.uid())='already_active';
  assert (select is_premium and expires_at=now()+interval '720 hours' from public.get_entitlement());
  assert public.is_premium();
end $$;
reset role;
update lectorlab.trials set started_at=now()-interval '168 hours';
update public.profiles set subscription_tier='premium',subscription_status='active'
  where id='00000000-0000-4000-8000-000000000001';
select public.record_lectorlab_book(repeat('a',64),null,true);
select public.record_lectorlab_book(repeat('a',64),encode(sha256('one@example.invalid'),'hex'),false);
select public.record_lectorlab_book(repeat('c',64),encode(sha256('one@example.invalid'),'hex'),false);
set local role authenticated;
do $$ begin
  assert (select origin='subscription' and book_available from public.lectorlab_account());
  assert public.activate_lectorlab('book',auth.uid())='already_active';
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $$ begin
  assert not public.is_premium();
  assert public.lectorlab_case(auth.uid()) is null;
  assert public.activate_lectorlab('trial',auth.uid())='unavailable';
end $$;
reset role;
update public.profiles set subscription_expires_at=now() where id='00000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$ begin
  assert not public.is_premium();
  assert public.lectorlab_case(auth.uid()) is null;
  assert public.activate_lectorlab('book',auth.uid())='activated';
end $$;
reset role;
update lectorlab.vouchers set redeemed_at=now()-interval '720 hours' where charge_ref=repeat('c',64);
do $$ begin
  assert not public.is_premium();
  assert public.lectorlab_case(auth.uid()) is null;
  assert public.activate_lectorlab('book',auth.uid())='unavailable';
end $$;
rollback;
