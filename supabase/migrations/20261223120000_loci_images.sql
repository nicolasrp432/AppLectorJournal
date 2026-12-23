-- Imágenes de los palacios propios: archivo privado en Storage y ruta en la fila.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('loci', 'loci', false, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

-- Cada lector solo alcanza su carpeta: {auth.uid()}/{memoria}.jpg
create policy "loci: owner read" on storage.objects for select to authenticated
  using (bucket_id = 'loci' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "loci: owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'loci' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "loci: owner update" on storage.objects for update to authenticated
  using (bucket_id = 'loci' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'loci' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "loci: owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'loci' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 005 y 006 no crearon políticas de UPDATE. Sin ellas, RLS descartaba en
-- silencio la imagen de cada lugar y el repaso espaciado de cada palacio.
create policy "loci_memories: owner update" on public.loci_memories for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "user_memory_palaces: owner update" on public.user_memory_palaces for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- El orden del recorrido es parte de la técnica. Las filas de un palacio se
-- insertan a la vez y Postgres no garantiza su orden, sobre todo tras un UPDATE.
alter table public.loci_memories add column position smallint not null default 0;
with route as (
  select id, row_number() over (partition by palace_id order by created_at, ctid) - 1 as n
  from public.loci_memories
)
update public.loci_memories m set position = route.n from route where route.id = m.id;

commit;
