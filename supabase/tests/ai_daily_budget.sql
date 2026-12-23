-- Solo en una base desechable. No llama a ningún proveedor.
begin;
insert into auth.users(id,email) values
  ('00000000-0000-4000-8000-000000000031','uno@example.invalid'),
  ('00000000-0000-4000-8000-000000000032','dos@example.invalid');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000031',true);
-- Las imágenes empiezan apagadas.
set local role authenticated;
do $$ begin assert public.lectorapp_ai_access('ai-loci-images')='global'; end $$;
reset role;
update lectorlab.ai_limits set daily_images=15;
set local role anon;
do $$ begin
  assert not has_function_privilege(current_user,'public.lectorapp_ai_access(text)','execute');
end $$;
reset role;
set local role authenticated;
do $$ begin
  assert not has_schema_privilege(current_user,'lectorlab','usage');
  assert public.lectorapp_ai_access('otra')='denied';
  -- Cinco imágenes por cuenta. La sexta no gasta cupo común.
  for i in 1..5 loop assert public.lectorapp_ai_access('ai-loci-images')='ok'; end loop;
  assert public.lectorapp_ai_access('ai-loci-images')='reader';
  assert public.lectorapp_ai_access('ai-questions')='ok';
end $$;
reset role;
do $$ begin
  assert (select neurons=915 and images=5 from lectorlab.ai_days);
  assert (select neurons=915 and images=5 from lectorlab.ai_reader_days);
end $$;
-- Límite por hora, sin tocar la reserva.
set local role authenticated;
do $$ begin
  for i in 1..20 loop perform public.lectorapp_ai_access('ai-loci-split'); end loop;
  assert public.lectorapp_ai_access('ai-loci-split')='hour';
end $$;
reset role;
-- Borrar una cuenta no devuelve cupo común.
update lectorlab.ai_days set neurons=7490, images=0;
delete from auth.users where id='00000000-0000-4000-8000-000000000031';
do $$ begin
  assert (select neurons=7490 from lectorlab.ai_days);
  assert not exists(select from lectorlab.ai_reader_days);
end $$;
-- La reserva final es solo para el tutor.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000032',true);
set local role authenticated;
do $$ begin
  assert public.lectorapp_ai_access('ai-analyze-reading')='global';
  assert public.lectorlab_tutor_access()='ok';
end $$;
reset role;
update lectorlab.ai_days set neurons=8990;
set local role authenticated;
do $$ begin assert public.lectorlab_tutor_access()='global'; end $$;
reset role;
-- Tope común de imágenes y renovación al cambiar el día.
update lectorlab.ai_days set neurons=0, images=15;
set local role authenticated;
do $$ begin assert public.lectorapp_ai_access('ai-loci-images')='global'; end $$;
reset role;
update lectorlab.ai_days set day=day-1;
set local role authenticated;
do $$ begin assert public.lectorapp_ai_access('ai-loci-images')='ok'; end $$;
rollback;
