# Prueba de la rutina diaria

La rutina solo aparece a quien abre `/hoy`. El resto sigue viendo el mapa. Para que sus
sesiones lleguen a la base de datos, cada participante necesita una cuenta: como invitado, todo
se queda en su dispositivo.

Regla: tres sesiones bien entendidas suben un nivel y dos malas seguidas bajan uno. Cada nivel
añade una escena. Las sesiones 7 y 14 son una prueba de lectura con un texto nuevo.

El calentamiento lo marca la app según el día: tabla de números (lunes y jueves), frases fugaces
(martes, viernes y domingo) y caza la palabra (miércoles y sábado). Se repite cada semana para poder
comparar marcas, y solo se comparan marcas del mismo ejercicio y nivel.

La lectura puede ser libre o con guía. La guía empieza en el ritmo de la primera lectura. Sube 10
palabras por minuto si se entendió el texto, no sube el día en que el texto se alarga y baja 20 si
se falló más de la mitad. El lector puede cambiarla en cualquier momento, entre 80 y 400. Las
pruebas de las sesiones 7 y 14 son siempre libres, para que sus ritmos se puedan comparar.

Las imágenes de `assets/routine` enseñan algo que el lector ya ha leído, nunca la escena siguiente.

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
