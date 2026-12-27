# Prueba de la rutina diaria

La rutina solo aparece a quien abre `/hoy`. El resto sigue viendo el mapa. Para que sus
sesiones lleguen a la base de datos, cada participante necesita una cuenta: como invitado, todo
se queda en su dispositivo.

Regla: tres sesiones bien entendidas suben un nivel y dos malas seguidas bajan uno. Cada nivel
añade una escena. Las sesiones 7 y 14 son una prueba de lectura con un texto nuevo.

## Quién sigue en la segunda semana

El criterio se fijó antes de empezar: contar a quienes hacen la sesión al menos 3 días entre el
día 8 y el 14. Con 4 o más de 10 se sigue, con 3 se habla con todos y con 2 o menos se replantea.
La consulta solo lee y no muestra correos. Una fila cuenta cuando `ventana_cerrada` es verdadero.

```sql
with sesiones as (
  select user_id,
         (to_timestamp((e->>'at')::bigint / 1000.0) at time zone 'Europe/Madrid')::date as dia,
         e
  from public.learning_state,
       jsonb_array_elements(payload #> '{preferences,values,routine,log}') as e
  where e->>'kind' <> 'extra'
), con_inicio as (
  select *, min(dia) over (partition by user_id) as inicio from sesiones
)
select user_id,
       inicio,
       count(*) as sesiones,
       count(distinct dia) filter (where dia - inicio between 7 and 13) as dias_8_a_14,
       (now() at time zone 'Europe/Madrid')::date - inicio > 13 as ventana_cerrada
from con_inicio
group by user_id, inicio
order by dias_8_a_14 desc;
```

Quien se apunta y no termina ninguna sesión no sale en la consulta. Compárala con la lista de
las 10 personas para no contar solo a quienes empezaron.
