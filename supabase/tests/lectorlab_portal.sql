begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); first_ref uuid;
begin
  assert not has_function_privilege('authenticated','public.lectorlab_portal_accounts(uuid)','execute');
  assert not has_function_privilege('anon','public.lectorlab_portal_accounts(uuid)','execute');
  assert has_function_privilege('service_role','public.lectorlab_portal_accounts(uuid)','execute');
  insert into auth.users(id,email,email_confirmed_at) values
    (a,a||'@example.invalid',now()),(b,b||'@example.invalid',now());
  insert into lectorlab.billing(subscription_id,owner_id,customer_id,period,status,ending,observed_at) values
    ('sub_old',a,'cus_old','monthly','canceled',false,1),('sub_new',a,'cus_new','yearly','active',false,2);
  assert not exists(select from public.lectorlab_portal_accounts(a));
  insert into lectorlab.billing_testers values (a),(b);
  assert not exists(select from public.lectorlab_portal_accounts(b));
  assert (select count(*)=2 from public.lectorlab_portal_accounts(a));
  select ref into first_ref from public.lectorlab_portal_accounts(a) limit 1;
  assert first_ref=(select portal_ref from lectorlab.billing where subscription_id='sub_new');
  insert into lectorlab.billing(subscription_id,owner_id,customer_id,period,status,ending,observed_at)
    values ('sub_overlap',b,'cus_new','monthly','active',false,3);
  assert not exists(select from public.lectorlab_portal_accounts(b));
  assert (select count(*)=1 and bool_and(customer_id='cus_old') from public.lectorlab_portal_accounts(a));
  update lectorlab.launch set campaigns_open=true,trials_open=true;
  perform set_config('request.jwt.claim.sub',b::text,true);
  update lectorlab.billing set paid_until=now()+interval '1 day',ending=true where owner_id=b;
  assert public.lectorlab_promotion(b) is null;
  assert not exists(select from lectorlab.promotions where owner_id=b);
  update lectorlab.billing set status='canceled',paid_until=null where owner_id=b;
  assert public.lectorlab_promotion(b)='trial';
  assert public.lectorlab_promotion(b) is null;
  delete from lectorlab.billing_testers where owner_id=a;
  assert not exists(select from public.lectorlab_portal_accounts(a));
end $$;
rollback;
