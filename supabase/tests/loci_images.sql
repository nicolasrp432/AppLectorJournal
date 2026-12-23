-- Solo en una base desechable. No llama a ningún proveedor.
begin;
insert into auth.users(id,email) values
  ('00000000-0000-4000-8000-000000000041','uno@example.invalid'),
  ('00000000-0000-4000-8000-000000000042','dos@example.invalid');
insert into public.user_memory_palaces(id,user_id,topic) values
  ('00000000-0000-4000-8000-0000000000a1','00000000-0000-4000-8000-000000000041','Planetas');
insert into public.loci_memories(id,user_id,palace_id,room,item,story,position) values
  ('00000000-0000-4000-8000-0000000000b1','00000000-0000-4000-8000-000000000041','00000000-0000-4000-8000-0000000000a1','Entrada','Mercurio','',0);
do $$ begin assert (select not public from storage.buckets where id='loci'); end $$;

-- La dueña guarda su archivo, su ruta y su repaso.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000041',true);
set local role authenticated;
do $$ declare n integer; begin
  insert into storage.objects(bucket_id,name) values('loci','00000000-0000-4000-8000-000000000041/b1.jpg');
  update public.loci_memories set image_url='x/b1.jpg'; get diagnostics n=row_count; assert n=1;
  update public.user_memory_palaces set repetitions=1; get diagnostics n=row_count; assert n=1;
  begin
    insert into storage.objects(bucket_id,name) values('loci','00000000-0000-4000-8000-000000000042/b1.jpg');
    raise exception 'escribió en otra carpeta';
  exception when insufficient_privilege then null; end;
  begin
    update public.loci_memories set user_id='00000000-0000-4000-8000-000000000042';
    raise exception 'cambió de dueña';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- Otra cuenta no ve ni toca nada.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000042',true);
set local role authenticated;
do $$ declare n integer; begin
  assert (select count(*)=0 from storage.objects where bucket_id='loci');
  update public.loci_memories set item='x'; get diagnostics n=row_count; assert n=0;
  update public.user_memory_palaces set topic='x'; get diagnostics n=row_count; assert n=0;
  delete from storage.objects where bucket_id='loci'; get diagnostics n=row_count; assert n=0;
end $$;
rollback;
