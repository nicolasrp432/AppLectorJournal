# IA con Cloudflare Workers AI

Las seis funciones `ai-*` usan Cloudflare Workers AI: Gemma 4 26B para los textos y FLUX.1 schnell para las imágenes. En una cuenta con plan Workers Free, las peticiones fallan al superar 10.000 neurons al día. Con Workers Paid, el exceso se cobra.

## Antes de publicar

1. Comprobar en Cloudflare que la cuenta tiene el plan Workers Free.
2. Crear un token con permiso exclusivo para Workers AI.
3. Medir la calidad en español (ver más abajo) y revisar el resultado a mano.
4. Las imágenes empiezan apagadas. Aclarar las condiciones de FLUX antes de activarlas con `update lectorlab.ai_limits set daily_images = 15;`

### Imágenes de los palacios propios

El lector las pide una a una con «Crear imagen». `ai-loci-images` recibe solo `memoryId`, lee la escena con los permisos del lector, la dibuja y guarda el archivo en el bucket privado `loci` (`{usuario}/{memoria}.jpg`). `loci_memories.image_url` guarda esa ruta, y la app pide enlaces firmados de siete días.

Orden para publicarlo: migración `20261223120000_loci_images.sql`, función `ai-loci-images`, web y, por último, `daily_images`. La web nueva lee la columna `position`, así que no puede ir antes que la migración.

## Orden de publicación

Las funciones rechazan la petición si falta la migración o un secreto, así que el orden importa.

1. Aplicar `supabase/migrations/20261223010000_ai_daily_budget.sql`. Es compatible con las funciones anteriores.
2. Guardar los secretos `CLOUDFLARE_ACCOUNT_ID` y `CLOUDFLARE_AI_TOKEN`.
3. Desplegar `ai-chat`, `ai-questions`, `ai-analyze-reading`, `ai-flashcards`, `ai-loci-split` y `ai-loci-images`.
4. Publicar la web el mismo día. Incluye la política de privacidad y el aviso del tutor.
5. Borrar el secreto `GEMINI_API_KEY` cuando todo funcione.

Para volver atrás, desplegar las funciones anteriores y restaurar los textos de privacidad.

## Límites

La tabla `lectorlab.ai_limits` guarda los topes. Se cambian con un `update`, sin desplegar.

| Columna | Valor | Qué limita |
| --- | --- | --- |
| `daily_neurons` | 9000 | Reserva diaria de toda la app |
| `tutor_reserve` | 1500 | Parte del total que solo usa el tutor |
| `daily_images` | 0 | Imágenes al día en toda la app. Empiezan apagadas |
| `reader_neurons` | 1500 | Reserva diaria por cuenta |
| `reader_images` | 5 | Imágenes al día por cuenta |

Cada llamada reserva una estimación fija, no el consumo real. Una imagen de FLUX.1 schnell de 1024 × 1024 gastó 172,8 neurons en la prueba del 23 de diciembre de 2026, así que reserva 175. Si cambian el modelo, el tamaño o los pasos, hay que medirlo otra vez. Comparar `lectorlab.ai_days` con el panel de Cloudflare durante los primeros días y ajustar los costes de `lectorapp_ai_access`. El día cambia a las 00:00 UTC.

## Escenas fijas de los palacios

Los palacios de ejemplo, la lección y el recorrido clásico de la casa usan 33 imágenes incluidas en `assets/loci`. No gastan cupo. `docs/loci-escenas.json` guarda el texto con el que se generó cada una con FLUX.1 schnell. Las claves están en `constants/lociScenes.ts`.

## Medir la calidad en español

Guardar las claves en un archivo que no se suba a Git, por ejemplo `.env.ia`, y ejecutar:

```bash
node --env-file=.env.ia scripts/compare-ai.cjs
```

Usa textos de `constants/passages.ts`, nunca datos de lectores. Con `GEMINI_API_KEY` añade Gemini a la comparación. El resultado se guarda en `comparacion-ia.md` para revisarlo a mano.

## Cambiar de modelo

Cloudflare retira modelos con poco aviso. Los secretos `AI_TEXT_MODEL` y `AI_IMAGE_MODEL` cambian el modelo sin desplegar. Repetir antes la comparación.
