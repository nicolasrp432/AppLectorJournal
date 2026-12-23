import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import filmFiles from '../../constants/filmFiles.json';
import { academyLessons, exerciseFilms, worldOpeners } from '../../constants/lessons';

const folder = join(__dirname, '../../public/clases');

test('Cloudflare sirve la misma versión de cada vídeo que guarda la web', () => {
  const local = readdirSync(folder).filter((f) => f.endsWith('.mp4'));
  // If this fails, a film was rendered again and scripts/clases/subir.cjs has not run.
  expect(filmFiles).toEqual(
    Object.fromEntries(
      local.map((f) => {
        const hash = createHash('sha256')
          .update(readFileSync(join(folder, f)))
          .digest('hex');
        return [f.slice(0, -4), f.replace('.mp4', '-' + hash.slice(0, 10) + '.mp4')];
      }),
    ),
  );
  const lessons = [
    ...academyLessons.map((l) => l.lesson),
    ...Object.values(worldOpeners),
    ...Object.values(exerciseFilms),
  ];
  for (const lesson of lessons)
    expect(lesson!.hosted).toMatch(/^https:\/\/[\w.-]+\/[a-z0-9-]+-[0-9a-f]{10}\.mp4$/);
});
