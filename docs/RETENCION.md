# Rutina diaria y retención

Desde el 28 de diciembre de 2026 la pestaña Inicio abre la rutina para todo el mundo, con o sin
cuenta. El mapa sigue a un toque (`/ruta?vista=mapa`) y `/hoy` es la dirección de los recordatorios.

## Cómo funciona

- **Primera sesión:** portada, historia y dos preguntas. Sin registro, sin tour y sin
  calentamiento. La hora de mañana y la cuenta se piden al terminar.
- **Nivel:** tres sesiones bien entendidas suben uno y dos malas seguidas bajan uno. Cada nivel
  añade una escena.
- **Prueba:** un texto nuevo tras seis sesiones desde la última prueba, mientras queden textos.
- **Calentamiento:** lo marca la app según el día de la semana. Solo se comparan marcas del mismo
  ejercicio y nivel.
- **Guía de velocidad:** empieza en el ritmo de la primera lectura. Sube 10 palabras por minuto si
  se entendió el texto, no sube el día en que el texto se alarga y baja 20 si se falló más de la
  mitad. Las pruebas son siempre libres.
- **Volver:** desde el segundo día de ausencia, Inicio recuerda lo último que se leyó. Desde el
  cuarto, además, el texto es una escena más corto y no toca prueba.
- **Historias:** se leen una detrás de otra y nunca se mezclan en una sesión. Se añaden al final de
  `constants/routineStory.ts`, porque el sitio de cada lector es una posición en esa lista. Cuando
  se acaban, la rutina sigue con un libro del lector: 5 minutos y uno más cada tres sesiones,
  hasta 15.
- **De invitado a cuenta:** las sesiones de este dispositivo se pasan a la cuenta solo si su
  lector lo pide.

- **Aviso diario (web):** lo activa cada lector con cuenta, a la hora que elija. La tarea
  `push-reminders` de la base llama cada hora a la función del mismo nombre, que manda una señal
  vacía. El texto lo pone el navegador. No avisa a quien ya ha entrenado ese día y, tras tres días
  de ausencia, solo vuelve a avisar el 7, el 14 y el 30. En iPhone hace falta instalar la app.
  Las claves viven en Vault (`push_vapid` y `push_cron_key`). Si se cambia `push_vapid`, todos
  tendrán que activar el aviso otra vez.

Las imágenes de `assets/routine` enseñan algo que ya se ha leído, nunca la escena siguiente.

## Quién vuelve

La consulta solo lee y no muestra correos. Compara las cuentas creadas antes y después del
cambio. Cada porcentaje se calcula sobre las cuentas cuya ventana ya se ha cerrado.

```sql
with actividad as (
  select user_id, finished_ms as ms from public.training_events
  union all
  select user_id, finished_ms from public.mission_events
  union all
  select user_id, (extract(epoch from updated_at) * 1000)::bigint
  from public.exercise_progress where total_sessions > 0
  union all
  select user_id, d::bigint
  from public.learning_state, jsonb_array_elements_text(payload->'days') as d
  union all
  select user_id, (e->>'at')::bigint
  from public.learning_state,
       jsonb_array_elements(payload #> '{preferences,values,routine,log}') as e
), dias as (
  select distinct user_id,
         (to_timestamp(ms / 1000.0) at time zone 'Europe/Madrid')::date as dia
  from actividad
), cuentas as (
  select u.id,
         (u.created_at at time zone 'Europe/Madrid')::date as alta,
         (now() at time zone 'Europe/Madrid')::date
           - (u.created_at at time zone 'Europe/Madrid')::date as edad,
         count(d.dia) as dias,
         count(d.dia) filter (
           where d.dia - (u.created_at at time zone 'Europe/Madrid')::date between 1 and 7
         ) as semana_1,
         count(d.dia) filter (
           where d.dia - (u.created_at at time zone 'Europe/Madrid')::date between 8 and 14
         ) as semana_2
  from auth.users u
  left join dias d on d.user_id = u.id
  group by u.id, u.created_at
)
select case when alta < date '2026-12-28' then 'antes' else 'después' end as grupo,
       count(*) as cuentas,
       count(*) filter (where dias > 0) as hicieron_algo,
       count(*) filter (where dias > 1) as dos_dias_o_mas,
       count(*) filter (where edad > 7) as con_semana_1_cerrada,
       count(*) filter (where edad > 7 and semana_1 > 0) as volvieron_semana_1,
       count(*) filter (where edad > 14) as con_semana_2_cerrada,
       count(*) filter (where edad > 14 and semana_2 > 0) as volvieron_semana_2
from cuentas
group by 1;
```

Límites:

- Quien lee sin cuenta no aparece. Todo se queda en su dispositivo.
- De los ejercicios clásicos (`exercise_progress`) solo se guarda el último día de cada uno, así
  que el grupo de antes puede salir algo peor de lo que fue.
- Con menos de unas 30 cuentas por grupo la diferencia es una pista, no una prueba.

Resultado del 28 de diciembre de 2026, antes de publicar, con la cuenta del propietario incluida:

| Grupo | Cuentas | Hicieron algo | Dos días o más | Volvieron en la semana 1 | Volvieron en la semana 2 |
| ----- | ------- | ------------- | -------------- | ------------------------ | ------------------------ |
| antes | 19      | 10            | 3              | 2 de 17                  | 1 de 14                  |
