-- Solo en una base desechable. No llama a ningún servicio de avisos.
begin;
insert into auth.users(id,email) values
  ('00000000-0000-4000-8000-000000000051','uno@example.invalid'),
  ('00000000-0000-4000-8000-000000000052','dos@example.invalid');
create temporary table clock on commit drop as
  select extract(hour from now() at time zone 'Europe/Madrid')::int as hour, extract(epoch from now())*1000 as ms;
grant select on clock to authenticated;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000051',true);
set local role authenticated;
do $$ declare bad text; begin
  perform public.save_push_reminder('https://fcm.googleapis.com/fcm/send/uno', hour, 'Europe/Madrid') from clock;
  assert (select count(*)=1 from public.push_reminders);
  -- El servidor nunca llamará a una dirección que no sea de un servicio de avisos.
  foreach bad in array array['http://fcm.googleapis.com/x','https://fcm.googleapis.com.evil.example/x',
    'https://fcm.googleapis.com@evil.example/x','https://127.0.0.1/x','https://evil.example/https://web.push.apple.com/x'] loop
    begin
      perform public.save_push_reminder(bad, 9, 'Europe/Madrid');
      raise exception 'aceptó %', bad;
    exception when check_violation then null; end;
  end loop;
  begin
    perform public.save_push_reminder('https://web.push.apple.com/x', 9, 'Marte/Olimpo');
    raise exception 'aceptó la zona';
  exception when raise_exception then assert sqlerrm='invalid_zone'; end;
  begin
    insert into public.push_reminders(endpoint,user_id,hour,zone) values('https://web.push.apple.com/y',auth.uid(),9,'UTC');
    raise exception 'escribió sin pasar por la función';
  exception when insufficient_privilege then null; end;
  begin
    perform public.push_batch(repeat('a',64));
    raise exception 'pudo pedir el envío';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- Otra cuenta no ve el aviso, pero si entra en ese navegador se queda con él.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000052',true);
set local role authenticated;
do $$ begin
  assert (select count(*)=0 from public.push_reminders);
  delete from public.push_reminders;
end $$;
reset role;
do $$ begin assert (select count(*)=1 from public.push_reminders); end $$;

do $$
declare
  k text := (select decrypted_secret from vault.decrypted_secrets where name='push_cron_key');
  keys jsonb := '{"public":"p","private":{}}';
  uno uuid := '00000000-0000-4000-8000-000000000051';
  n int; away int; day numeric := 86400000; base numeric := (select ms from clock);
begin
  assert public.push_batch('mal') is null and public.push_batch(null) is null;
  -- Recién apuntado: hoy no.
  assert public.push_batch(k, keys) = jsonb_build_object('vapid',keys,'endpoints','[]'::jsonb);
  insert into public.learning_state(user_id,revision,payload) values(uno,1,'{}');
  for away in 0..31 loop
    update public.push_reminders set last_sent=null;
    update public.learning_state set payload=jsonb_build_object('days',jsonb_build_array(base-away*day),
      'preferences','{"values":{"routine":{"log":[{"at":5}]}}}'::jsonb) where user_id=uno;
    n := jsonb_array_length(public.push_batch(k)->'endpoints');
    assert n = (away in (1,2,3,7,14,30))::int, 'ausencia '||away;
    assert jsonb_array_length(public.push_batch(k)->'endpoints')=0, 'avisó dos veces';
  end loop;
  -- Un registro dañado no detiene los avisos de los demás.
  update public.push_reminders set last_sent=null, created_at=now()-interval '1 day';
  update public.learning_state set payload='{"days":"x","preferences":{"values":{"routine":{"log":[{"at":"y"},3]}}}}' where user_id=uno;
  assert jsonb_array_length(public.push_batch(k)->'endpoints')=1;
  -- A otra hora no.
  update public.push_reminders set last_sent=null, hour=(hour+1)%24;
  assert jsonb_array_length(public.push_batch(k)->'endpoints')=0;
  perform public.push_drop('mal', array['https://fcm.googleapis.com/fcm/send/uno']);
  assert (select count(*)=1 from public.push_reminders);
  perform public.push_drop(k, array['https://fcm.googleapis.com/fcm/send/uno']);
  assert (select count(*)=0 from public.push_reminders);
end $$;
rollback;
