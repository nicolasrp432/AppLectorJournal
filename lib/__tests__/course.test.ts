import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { academyLessons, academyModules, findLesson, nextLesson } from '../../constants/lessons';

const file = (src: string) => join(__dirname, '../../public', src);

test('el curso va de la historia al máximo, sin repetir clases ni dejar módulos vacíos', () => {
  expect(academyModules.map((m) => m.id)).toEqual(['origen', 'ojos', 'bases', 'mejor', 'maximo']);
  expect(academyModules.flatMap((m) => m.lessons)).toEqual(academyLessons);
  expect(academyModules.every((m) => m.lessons.length >= 2)).toBe(true);
  expect(new Set(academyLessons.map((l) => l.slug)).size).toBe(16);
  expect(new Set(academyLessons.map((l) => l.lesson.src)).size).toBe(16);
  expect(nextLesson(academyLessons[0].slug)).toBe(academyLessons[1]);
  expect(nextLesson(academyLessons[15].slug)).toBeUndefined();
  expect(findLesson('no-existe')).toBeUndefined();
});

test.each(academyLessons.map((l) => [l.slug, l] as const))(
  '%s tiene película, portada, guion y una comprobación con respuesta',
  (_, { lesson }) => {
    const film = readFileSync(file(lesson.src));
    expect(film.toString('ascii', 4, 8)).toBe('ftyp');
    // The index comes first, so the film starts before it has finished downloading.
    expect(film.indexOf('moov')).toBeLessThan(film.indexOf('mdat'));
    const header = film.indexOf('mvhd') + 4;
    const duration = film.readUInt32BE(header + 16) / film.readUInt32BE(header + 12);
    expect(Math.abs(duration - lesson.seconds)).toBeLessThan(1.1);
    // The voice, the music and the effects travel inside the film.
    expect(film.includes('mp4a')).toBe(true);
    expect(statSync(file(lesson.poster!)).size).toBeGreaterThan(5000);
    for (const cover of ['.webp', '-grande.webp'])
      expect(statSync(file(lesson.src.replace('.mp4', cover))).size).toBeGreaterThan(5000);

    const starts = lesson.cues!.map((c) => c.at);
    expect(starts[0]).toBe(0);
    expect([...starts].sort((a, b) => a - b)).toEqual(starts);
    expect(starts.at(-1)).toBeLessThan(lesson.seconds);
    for (const chapter of lesson.chapters) expect(starts).toContain(chapter.at);
    for (const cue of lesson.cues!) expect(lesson.transcript).toContain(cue.text);

    const { choices, correct, why } = lesson.check!;
    expect(new Set(choices).size).toBe(3);
    expect(choices[correct]).toBeTruthy();
    expect(why.length).toBeGreaterThan(20);
    const vtt = readFileSync(file(lesson.captions!), 'utf8');
    expect(vtt.startsWith('WEBVTT')).toBe(true);
    expect(vtt.match(/-->/g)).toHaveLength(lesson.cues!.length);
  },
);
