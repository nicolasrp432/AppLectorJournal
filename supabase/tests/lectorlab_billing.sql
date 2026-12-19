begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('00000000-0000-4000-8000-000000000010','billing@example.invalid',now()),
 ('00000000-0000-4000-8000-000000000011','independent@example.invalid',now());
insert into public.profiles(id) select id from auth.users where email in ('billing@example.invalid','independent@example.invalid') on conflict do nothing;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000010',true);
do $$ begin
  assert public.lectorlab_checkout_attempt(auth.uid(),'monthly') is null;
  assert not has_function_privilege('authenticated','public.lectorlab_checkout_attempt(uuid,text)','execute');
  assert not has_function_privilege('authenticated','public.lectorlab_sync_billing(text,bigint,uuid,uuid,text,text,text,text,timestamptz,boolean)','execute');
end $$;
insert into lectorlab.billing_testers(owner_id) values(auth.uid());
set local role service_role;
do $$
declare uid uuid:=auth.uid(); a uuid; other uuid:='00000000-0000-4000-8000-000000000011';
begin
  a:=(public.lectorlab_checkout_attempt(uid,'monthly')->>'nonce')::uuid;
  assert a is not null;
  assert public.lectorlab_checkout_attempt(uid,'monthly')->>'nonce'=a::text;
  assert public.lectorlab_checkout_attempt(uid,'yearly') is null;
  assert public.lectorlab_sync_billing('evt_1',1,uid,gen_random_uuid(),'sub_a','cus_a','monthly','active',now()+interval '30 days',false)='ignored';
  assert public.lectorlab_sync_billing('evt_1',1,uid,a,'sub_a','cus_a','monthly','active',now()+interval '30 days',false)='recorded';
  assert public.lectorlab_sync_billing('evt_1',1,uid,a,'sub_a','cus_a','monthly','active',now()+interval '30 days',false)='duplicate';
  assert public.lectorlab_sync_billing('evt_2',2,other,a,'sub_a','cus_a','monthly','active',now()+interval '60 days',false)='ignored';
  assert public.lectorlab_checkout_attempt(uid,'monthly') is null;
end $$;
reset role;
set local role authenticated;
do $$ begin
  assert (select origin='subscription' and expires_at=now()+interval '30 days' from public.lectorlab_account());
  assert public.lectorlab_case(auth.uid()) is not null;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000011',true);
do $$ begin assert not public.is_premium(); end $$;
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000010',true);
do $$ declare uid uuid:=auth.uid(); begin
  assert public.lectorlab_sync_billing('evt_2',2,uid,null,'sub_a','cus_a','monthly','active',now()+interval '60 days',true)='recorded';
  assert (select expires_at=now()+interval '60 days' from public.get_entitlement());
  assert public.lectorlab_sync_billing('evt_3',3,uid,null,'sub_a','cus_a','monthly','past_due',null,false)='recorded';
  assert not public.is_premium();
  assert public.lectorlab_sync_billing('evt_4',2,uid,null,'sub_a','cus_a','monthly','active',now()+interval '60 days',false)='stale';
  assert public.lectorlab_sync_billing('evt_5',4,uid,null,'sub_a','cus_a','monthly','active',now()+interval '60 days',false)='recorded';
  assert public.is_premium();
  delete from lectorlab.billing_testers where owner_id=uid;
  assert not public.is_premium();
  insert into lectorlab.billing_testers values(uid);
  assert public.lectorlab_sync_billing('evt_6',5,uid,null,'sub_a','cus_a','monthly','canceled',null,false)='recorded';
  assert public.lectorlab_sync_billing('evt_7',6,uid,null,'sub_a','cus_a','monthly','active',now()+interval '90 days',false)='stale';
  assert not public.is_premium();
  assert public.lectorlab_checkout_attempt(uid,'yearly') is not null;
end $$;
rollback;
