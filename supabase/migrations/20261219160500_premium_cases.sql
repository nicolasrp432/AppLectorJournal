begin;
-- Retirar el prototipo que devolvía la solución antes de responder.
drop function if exists public.lectorlab_lesson();
-- Las cuatro historias se entregan de una en una. La primera respuesta
-- queda registrada por cuenta y caso, incluso si se responde desde dos equipos.
create table lectorlab.cases (
  id smallint primary key, title text not null, skill text not null,
  passage text not null, question text not null, choices text[] not null,
  answer smallint not null check (answer between 0 and 2),
  why text not null, check (cardinality(choices)=3)
);
create table lectorlab.answers (
  owner_id uuid not null references auth.users(id) on delete cascade,
  case_id smallint not null references lectorlab.cases(id),
  choice smallint not null check (choice between 0 and 2),
  answered_at timestamptz not null default now(), primary key(owner_id,case_id)
);
insert into lectorlab.cases values
(1,'La biblioteca de Mara','Inferencia',
'Al cerrar la biblioteca, Mara dejó un paraguas seco junto a la puerta. En el suelo había un charco bajo el mapa. A la mañana siguiente el charco había crecido. El paraguas seguía seco y el borde inferior del mapa estaba empapado.',
'¿Qué conclusión tiene más apoyo en el texto?',
array['Mara llegó bajo la lluvia.','El agua pudo bajar por la pared.','Alguien movió el paraguas durante la noche.'],1,
'El agua se concentra bajo el mapa y moja su borde. El paraguas sigue seco. Una filtración encaja con ambas pistas, aunque todavía tendríamos que comprobarla.'),
(2,'El último barco','Orden temporal',
'La nota del puerto decía que el último barco saldría a las ocho. Quince minutos antes de la salida, Nora cerró la taquilla. Diez minutos después de cerrar, oyó el aviso de embarque. Aún tuvo tiempo de subir a bordo.',
'¿A qué hora oyó Nora el aviso?',
array['A las ocho y diez.','A las siete y cuarenta y cinco.','A las siete y cincuenta y cinco.'],2,
'La salida era a las ocho. Nora cerró a las siete y cuarenta y cinco. El aviso sonó diez minutos después del cierre, cinco minutos antes de partir.'),
(3,'El cuaderno azul','Atención al detalle',
'Junto a la caja encontraron un cuaderno azul y un sobre gris. Leo anotó en el cuaderno el número del pedido. Metió la nota de entrega en el sobre y guardó el recibo en el bolsillo de su chaqueta. Al salir, volvió a por el sobre.',
'¿Qué se llevó Leo al volver?',
array['La nota de entrega.','El número del pedido.','El recibo de la compra.'],0,
'La nota estaba dentro del sobre. El número quedó en el cuaderno y el recibo ya estaba en el bolsillo. Asociar cada elemento a su lugar ayuda a distinguirlos.'),
(4,'La estación vacía','Evaluación de evidencia',
'Desde que la estación instaló máquinas de venta, la taquilla vende la mitad de billetes. Una vecina concluyó que ahora viaja menos gente. El jefe de estación miró las ventas de las máquinas y pidió revisar también los abonos mensuales.',
'¿Qué dato permitiría comprobar mejor la conclusión de la vecina?',
array['El coste de las máquinas nuevas.','El número de viajeros antes y después del cambio en periodos comparables.','Las horas de apertura de la taquilla.'],1,
'La taquilla mide un canal de venta. Para saber si viaja menos gente, hay que contar a quienes usan todos los canales, incluidos los abonos, en periodos comparables.');

alter table lectorlab.launch add column campaigns_open boolean not null default false;
create table lectorlab.promotions (
  owner_id uuid not null references auth.users(id) on delete cascade,
  shown_on date not null, primary key(owner_id,shown_on)
);
alter table lectorlab.cases enable row level security;
alter table lectorlab.answers enable row level security;
alter table lectorlab.promotions enable row level security;
revoke all on lectorlab.cases,lectorlab.answers,lectorlab.promotions from public,anon,authenticated;

create function public.lectorlab_case(p_expected_owner uuid, p_case integer default null)
returns jsonb language sql stable security definer set search_path='' as $$
  with deck as (
    select c.*,a.choice from lectorlab.cases c left join lectorlab.answers a
    on a.owner_id=auth.uid() and a.case_id=c.id
    where auth.uid()=p_expected_owner and public.is_premium(auth.uid())
  )
  select jsonb_build_object('id',id,'title',title,'skill',skill,'text',passage,
    'question',question,'choices',choices,
    'completed',(select count(choice) from deck),'total',(select count(*) from deck),
    'hits',(select count(*) from deck where choice=answer))
  from deck where p_case is null or id=p_case
  order by (choice is not null), id limit 1
$$;

create function public.lectorlab_answer(p_expected_owner uuid,p_case integer,p_choice integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); item lectorlab.cases; first_choice smallint; fresh boolean;
begin
  if uid is null or uid is distinct from p_expected_owner or not public.is_premium(uid)
     or p_choice is null or p_choice not between 0 and 2 then return null; end if;
  select * into item from lectorlab.cases where id=p_case;
  if not found then return null; end if;
  insert into lectorlab.answers(owner_id,case_id,choice) values(uid,p_case,p_choice)
    on conflict do nothing;
  fresh:=found;
  select choice into first_choice from lectorlab.answers where owner_id=uid and case_id=p_case;
  return jsonb_build_object('correct',item.answer=p_choice,'first',fresh,'first_correct',first_choice=item.answer,
    'solution',item.choices[item.answer+1],'why',item.why,
    'following',(select min(c.id) from lectorlab.cases c where not exists(
      select 1 from lectorlab.answers a where a.owner_id=uid and a.case_id=c.id)),
    'completed',(select count(*) from lectorlab.answers where owner_id=uid),
    'hits',(select count(*) from lectorlab.answers a join lectorlab.cases c on c.id=a.case_id where a.owner_id=uid and a.choice=c.answer));
end $$;

-- El servidor reserva la impresión antes de mostrarla. Máximo una por día
-- UTC y tres en siete días naturales, incluso entre dispositivos.
create function public.lectorlab_promotion(p_expected_owner uuid)
returns text language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); today date:=(now() at time zone 'UTC')::date; candidate text;
begin
  if uid is null or uid is distinct from p_expected_owner or not (select campaigns_open from lectorlab.launch) then return null; end if;
  perform 1 from public.profiles where id=uid for update;
  if not found then return null; end if;
  select case when book_available then 'book' when trial_available then 'trial' end
  into candidate from public.lectorlab_account() where origin='free' and verified;
  if candidate is null then return null; end if;
  delete from lectorlab.promotions where owner_id=uid and shown_on<today-6;
  if (select count(*) from lectorlab.promotions where owner_id=uid)>=3 then return null; end if;
  insert into lectorlab.promotions values(uid,today) on conflict do nothing;
  if found then return candidate; end if;
  return null;
end $$;

revoke all on function public.lectorlab_case(uuid,integer),public.lectorlab_answer(uuid,integer,integer),
 public.lectorlab_promotion(uuid) from public,anon;
grant execute on function public.lectorlab_case(uuid,integer),public.lectorlab_answer(uuid,integer,integer),
 public.lectorlab_promotion(uuid) to authenticated;
commit;
