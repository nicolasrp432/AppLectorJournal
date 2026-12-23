# Los vídeos de LectorApp

Los 41 vídeos se generan con código: si cambia una palabra, una imagen o la música, se vuelve a renderizar solo esa clase.

| Archivo | Qué contiene |
| --- | --- |
| `constants/courseScripts.ts` | El guion: una entrada por frase, con el nombre del capítulo cuando empieza uno |
| `guion.js` | El montaje: los planos de cada frase, sobre qué palabra se corta, los rótulos y lo que se mueve dentro de cada lámina |
| `montaje.js` | El motor: cámara, agua, humo, lámparas, partículas, transiciones, texto y lista de efectos de sonido |
| `guion-app.js` | Lo mismo para los vídeos de la ruta y de los ejercicios |
| `scenes.js`, `graficos.js` | Los gráficos animados |
| `laminas/`, `laminas.json` | Las 166 ilustraciones y el texto con el que se pidieron |
| `voz/` | La narración y el momento exacto de cada palabra |
| `sonido.py` | La música, los ambientes y los efectos, creados desde cero |
| `mezcla.py` | La mezcla final: −16 LUFS, con la música por debajo de la voz |
| `constants/filmTimes.json` | Cuándo empieza cada frase. Lo escribe `voz.py` y lo leen la app y el render |

## Volver a renderizar

Hacen falta Playwright con Chromium, ffmpeg, fluidsynth con la fuente FluidR3 GM y Python con numpy, scipy y soundfile.

```sh
python3 scripts/clases/sonido.py /tmp/clases            # música y efectos, una sola vez
node scripts/clases/render.cjs la-promesa --work /tmp/clases
node scripts/clases/render.cjs --work /tmp/clases       # los 41, unas dos horas con 4 núcleos
node scripts/clases/render.cjs la-promesa --sheet /tmp/planos   # una imagen por plano, para revisar
```

Cada render escribe el `.mp4`, la portada `.jpg` y los subtítulos `.vtt` en `public/clases`. Las rutas no deben cambiar: son la clave de las posiciones y las clases favoritas guardadas.

## Subirlos a Cloudflare

La app reproduce los vídeos desde Cloudflare R2 y, si no responde, sigue en el mismo segundo con la copia de `public/clases`. Después de renderizar hay que subirlos, o la prueba `filmFiles` avisa:

```sh
CLOUDFLARE_ACCOUNT_ID=… CLOUDFLARE_API_TOKEN=… node scripts/clases/subir.cjs --limpia
```

Sube solo los que cambian, escribe sus nombres en `constants/filmFiles.json` y `--limpia` borra las versiones antiguas. Se detiene si el almacén fuera a pasar de 2 GB: R2 es gratis hasta 10 GB por cuenta. Dentro de un proxy, Node necesita `NODE_USE_ENV_PROXY=1`.

`videos/worker.mjs` es el Worker que los entrega. Se publica con `npx wrangler deploy` desde esa carpeta. En el plan gratuito de Workers hay 100.000 peticiones al día para toda la cuenta; al agotarse, los vídeos salen de la copia de la web.

## Vídeos fuera de la Academia

Los nombres que empiezan por `mundo-` abren un mundo de la ruta y los que empiezan por `ej-` explican un ejercicio. No están en `course.ts`: se colocan en `worldOpeners` y `exerciseFilms`, en `constants/lessons.ts`.

- La bienvenida de un mundo se ofrece encima de «Empezar» hasta terminar el primer paso y después en la lista de mundos. La de un ejercicio sale junto a «Ver ejemplo», nunca durante una ronda. En las historias del valle el vídeo cuenta la solución, así que solo aparece al terminar (`spoils`, en `ExerciseDemo`).
- El tono sale del primer dato de cada vídeo en `laminas.json`.
- Un vídeo puede llevar música propia: se compone en `sonido.py` y se asigna en `music`, en `render.cjs`. Añade las canciones nuevas al final de la lista para no alterar las anteriores.
- `PAUSE`, en `voz.py`, deja silencio después de una frase cuando quien mira tiene que pensar o buscar algo.

## Cambiar una voz

Graba las frases del guion en orden, saca la transcripción con tiempos y ejecuta `voz.py`. Los capítulos, los subtítulos y los cortes se ajustan solos. Si el montaje corta sobre una palabra que ya no se dice, el render se detiene y dice cuál.

La voz actual es «Laura» (español de España) de ElevenLabs, modelo `eleven_v4`.

## Portadas

`public/clases/<vídeo>.webp` (480 px) y `<vídeo>-grande.webp` (1280 px) son la lámina `a` de cada vídeo, reducida. Salen en la Academia y en el reproductor que se ve en la ruta y en los ejercicios (`FilmCard`). Si cambias esa lámina, vuelve a generarlas:

```sh
ffmpeg -y -i scripts/clases/laminas/la-promesa-a.webp -vf scale=480:270 -quality 80 public/clases/la-promesa.webp
ffmpeg -y -i scripts/clases/laminas/la-promesa-a.webp -vf scale=1280:720 -quality 82 public/clases/la-promesa-grande.webp
```
