-- Synthetic readers and all their writes are rolled back in a subtransaction.
do $qa$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); bal integer; saved text;
begin
begin
 insert into auth.users(id,email) values (a,'qa-'||a||'@example.invalid'),(b,'qa-'||b||'@example.invalid');
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',a::text,true);
 update public.profiles set xp=500,avatar_url='qa' where id=a;
 insert into public.library_items(id,user_id,kind,title,content,words,source) values ('qa-'||a,a,'text','QA','texto prueba',2,'custom');
 select content into strict saved from public.library_items where user_id=a and id='qa-'||a;
 if saved is distinct from 'texto prueba' then raise exception 'library'; end if;
 select public.equip_reader_reward(a,'theme-blue',400) into bal;
 if bal is distinct from 100 then raise exception 'balance'; end if;
 select public.equip_reader_reward(a,'theme-blue',400) into bal;
 if bal is distinct from 100 then raise exception 'duplicate'; end if;
 perform public.equip_reader_reward(a,'avatar-swift',0);
 perform public.equip_reader_reward(a,'bg-dawn',0);
 perform public.equip_reader_reward(a,'badge-compass',0);
 if not exists(select from public.profiles where id=a and avatar='swift' and avatar_url is null) then raise exception 'avatar'; end if;
 if (select count(*) from public.owned_rewards where user_id=a and equipped and reward_id in ('avatar-swift','bg-dawn','badge-compass','theme-blue'))<>4 then raise exception 'equip'; end if;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if exists(select from public.library_items where user_id=a) or exists(select from public.owned_rewards where user_id=a) then raise exception 'scope'; end if;
 raise exception using errcode='ZL001',message='Rollback test data';
exception when sqlstate 'ZL001' then null;
end;
if exists(select from auth.users where id in(a,b)) then raise exception 'rollback';end if;
end $qa$;
select true as profile_library_purchase_isolation_rollback, has_function_privilege('anon','public.equip_reader_reward(uuid,text,integer)','execute') as anon;
