begin;
-- Cupo diario común de IA, medido en neurons de Cloudflare Workers AI. El plan
-- gratuito incluye 10.000 al día para toda la cuenta y se renueva a las 00:00 UTC.
-- Las reservas son estimaciones por llamada, no el consumo exacto del proveedor.
create table lectorlab.ai_limits (
  singleton boolean primary key default true check(singleton),
  -- Tope común. Por debajo de 10.000 para absorber el error de las estimaciones.
  daily_neurons integer not null default 9000 check(daily_neurons >= 0),
  -- Parte del tope que solo puede usar el tutor, que es una función Premium.
  tutor_reserve integer not null default 1500 check(tutor_reserve >= 0),
  -- Cero apaga las imágenes. Ver docs/IA_CLOUDFLARE.md antes de activarlas.
  daily_images integer not null default 0 check(daily_images >= 0),
  reader_neurons integer not null default 1500 check(reader_neurons >= 0),
  reader_images integer not null default 5 check(reader_images >= 0)
);
insert into lectorlab.ai_limits default values;

-- El total no depende de ninguna cuenta: borrar una no devuelve cupo.
create table lectorlab.ai_days (
  day date primary key,
  neurons integer not null default 0,
  images integer not null default 0
);
create table lectorlab.ai_reader_days (
  day date not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  neurons integer not null default 0,
  images integer not null default 0,
  primary key(day, owner_id)
);
create index ai_reader_days_owner on lectorlab.ai_reader_days(owner_id);
alter table lectorlab.ai_limits enable row level security;
alter table lectorlab.ai_days enable row level security;
alter table lectorlab.ai_reader_days enable row level security;
revoke all on lectorlab.ai_limits, lectorlab.ai_days, lectorlab.ai_reader_days
  from public, anon, authenticated;

-- Interna. 'ok' reserva; 'reader' agota la parte de la cuenta; 'global', la de todos.
create function lectorlab.reserve_ai(p_uid uuid, p_neurons integer, p_images integer, p_tutor boolean)
returns text language plpgsql security definer set search_path='' as $$
declare
  today date := (now() at time zone 'UTC')::date;
  lim lectorlab.ai_limits;
  used lectorlab.ai_days;
  mine lectorlab.ai_reader_days;
begin
  select * into strict lim from lectorlab.ai_limits where singleton;
  insert into lectorlab.ai_days(day) values(today) on conflict do nothing;
  if found then delete from lectorlab.ai_reader_days where day < today - 7; end if;
  -- Bloquea el día para que dos peticiones simultáneas no superen el tope.
  select * into strict used from lectorlab.ai_days where day=today for update;
  if used.neurons + p_neurons > lim.daily_neurons - (case when p_tutor then 0 else lim.tutor_reserve end)
    or used.images + p_images > lim.daily_images then return 'global'; end if;
  insert into lectorlab.ai_reader_days(day,owner_id) values(today,p_uid) on conflict do nothing;
  select * into strict mine from lectorlab.ai_reader_days where day=today and owner_id=p_uid;
  if mine.neurons + p_neurons > lim.reader_neurons
    or mine.images + p_images > lim.reader_images then return 'reader'; end if;
  update lectorlab.ai_days set neurons=neurons+p_neurons, images=images+p_images where day=today;
  update lectorlab.ai_reader_days set neurons=neurons+p_neurons, images=images+p_images
    where day=today and owner_id=p_uid;
  return 'ok';
end $$;
revoke all on function lectorlab.reserve_ai(uuid,integer,integer,boolean) from public, anon, authenticated;

-- El cliente solo elige la función. El coste y los límites los fija la base.
create function public.lectorapp_ai_access(p_fn text)
returns text language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); hourly integer; cost integer; pictures integer := 0;
begin
  if uid is null then return 'denied'; end if;
  case p_fn
    when 'ai-questions' then hourly := 30; cost := 40;
    when 'ai-analyze-reading' then hourly := 30; cost := 30;
    when 'ai-flashcards' then hourly := 20; cost := 60;
    when 'ai-loci-split' then hourly := 20; cost := 50;
    -- Medido el 2026-12-23: 172,8 neurons por imagen de 1024 x 1024 y 4 pasos.
    when 'ai-loci-images' then hourly := 30; cost := 175; pictures := 1;
    else return 'denied';
  end case;
  if not public.consume_ai_quota(p_fn, hourly, 3600) then return 'hour'; end if;
  return lectorlab.reserve_ai(uid, cost, pictures, false);
end $$;
revoke all on function public.lectorapp_ai_access(text) from public, anon;
grant execute on function public.lectorapp_ai_access(text) to authenticated;

-- El tutor conserva sus reglas y además reserva en el cupo común.
create or replace function public.lectorlab_tutor_access()
returns text language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
  if uid is null then return 'denied'; end if;
  if (select not plans_open from lectorlab.launch where singleton) then
    if not public.consume_ai_quota('ai-chat',40,3600) then return 'hour'; end if;
  else
    if not public.is_premium(uid) then return 'denied'; end if;
    if not public.consume_ai_quota('lectorlab-tutor-day',10,86400) then return 'day'; end if;
  end if;
  return lectorlab.reserve_ai(uid, 45, 0, true);
end $$;
revoke all on function public.lectorlab_tutor_access() from public,anon;
grant execute on function public.lectorlab_tutor_access() to authenticated;
commit;
