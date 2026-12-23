import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  academyLessons,
  exerciseFilms,
  lessonAt,
  worldOpeners,
  type Lesson,
} from '../../constants/lessons';

const asset = (path: string) => readFileSync(join(__dirname, '../../public', path));
const films = Object.entries({ ...worldOpeners, ...exerciseFilms }) as [string, Lesson][];

test('el primer paso del mundo abre con su vídeo y los demás no cambian', () => {
  expect(lessonAt(1, 1)).toBe(worldOpeners[1]);
  expect(lessonAt(1, 2)).toBeUndefined();
  expect(lessonAt(2, 1)?.title).toBe('Lee por bloques');
});

test.each(films)('el vídeo de %s se puede ver y seguir, y no entra en la Academia', (_, lesson) => {
  const film = asset(lesson.src);
  expect(film.toString('ascii', 4, 8)).toBe('ftyp');
  expect(film.indexOf('moov')).toBeLessThan(film.indexOf('mdat'));
  expect(film.includes('mp4a')).toBe(true);
  const header = film.indexOf('mvhd') + 4;
  const duration = film.readUInt32BE(header + 16) / film.readUInt32BE(header + 12);
  expect(Math.abs(duration - lesson.seconds)).toBeLessThan(1.1);
  expect(asset(lesson.poster!).readUInt16BE(0)).toBe(0xffd8);
  expect(asset(lesson.captions!).toString().match(/-->/g)).toHaveLength(lesson.cues!.length);
  expect(lesson.chapters.at(-1)?.label).toBe('Tu turno');
  expect(academyLessons.some((l) => l.lesson.src === lesson.src)).toBe(false);
});

test('El intruso deja pensar antes de descubrir el detalle añadido', () => {
  const [, question, reveal] = exerciseFilms.intruder!.cues!;
  expect(question.text).toContain('buzón');
  expect(reveal.text).toContain('no había ningún buzón');
  expect(reveal.at - question.at).toBeGreaterThan(5);
});
