import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { lessonAt, lessonTime, recall } from '../../constants/lessons';
import { coastChapters } from '../coastChallenges';

test('Memo enseña a recordar en Regreso a Bermeo con un ejemplo ajeno a la evaluación', () => {
  expect(lessonAt(1, 11)).toBe(recall);
  expect(lessonAt(1, 10)).not.toBe(recall);
  expect(lessonAt(1, 12)).not.toBe(recall);
  expect(lessonAt(2, 11)).not.toBe(recall);
  expect(recall.guide.toLowerCase()).toBe(coastChapters[11]?.guide);
  for (const q of coastChapters[11]!.questions) {
    for (const i of q.solution) {
      expect(recall.transcript.toLowerCase()).not.toContain(q.choices[i].toLowerCase());
    }
  }
});

test('la recuperación tiene un intervalo propio antes de mostrar la respuesta', () => {
  const at = (label: string) => recall.chapters.find((c) => c.label === label)!.at;
  expect(at('Comprueba') - at('Sin mirar')).toBeGreaterThan(6);
  expect(lessonTime(recall.seconds)).toBe('0:52');
  expect(recall.transcript).toContain('¿Qué guardó Nora?');
  expect(recall.transcript).toContain('Una brújula, bajo el banco del muelle.');
});

test('el vídeo y la portada locales son archivos reproducibles, con inicio progresivo', () => {
  const asset = (path: string) => readFileSync(join(__dirname, '../../public', path));
  const film = asset(recall.src);
  expect(film.toString('ascii', 4, 8)).toBe('ftyp');
  expect(film.indexOf('moov')).toBeGreaterThan(0);
  expect(film.indexOf('moov')).toBeLessThan(film.indexOf('mdat'));
  expect(asset(recall.poster!).readUInt16BE(0)).toBe(0xffd8);
});
