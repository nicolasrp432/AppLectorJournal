-- Isolated Postgres only.
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('00000000-0000-4000-8000-000000000031','year@example.invalid',now()),
 ('00000000-0000-4000-8000-000000000032','month@example.invalid',now());
insert into public.profiles(id) select id from auth.users where email in ('year@example.invalid','month@example.invalid') on conflict do nothing;
set local role authenticated;
do $$ begin
  assert not has_function_privilege(current_user,'public.record_lectorlab_purchase(text,text,boolean,integer)','execute');
end $$;
reset role;
set local role service_role;
select public.record_lectorlab_purchase(repeat('1',64),encode(sha256('year@example.invalid'),'hex'),false,365);
select public.record_lectorlab_purchase(repeat('1',64),encode(sha256('month@example.invalid'),'hex'),false,30);
select public.record_lectorlab_book(repeat('2',64),encode(sha256('month@example.invalid'),'hex'),false);
do $$ begin
  perform public.record_lectorlab_purchase(repeat('3',64),repeat('4',64),false,9999);
  raise 'accepted';
exception when others then assert sqlerrm='invalid receipt'; end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000031',true);
do $$ begin
  assert public.activate_lectorlab('book',auth.uid())='activated';
  assert (select expires_at=now()+interval '8760 hours' from public.get_entitlement());
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000032',true);
do $$ begin
  assert public.activate_lectorlab('book',auth.uid())='activated';
  assert (select expires_at=now()+interval '720 hours' from public.get_entitlement());
end $$;
reset role;
select public.record_lectorlab_purchase(repeat('1',64),null,true,365);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000031',true);
do $$ begin assert not public.is_premium(); end $$;
rollback;
