import { blocks, lessonAt, lessonTime } from '../../constants/lessons';

test('la clase solo acompaña los pasos de lectura por bloques', () => {
  const steps: string[] = [];
  for (let world = 1; world <= 6; world++)
    for (let n = 1; n <= 12; n++) {
      if (lessonAt(world, n) === blocks) steps.push(world + '-' + n);
    }
  expect(steps).toEqual(['1-8', '2-1']);
});

test('la clase tiene capítulos navegables dentro del vídeo', () => {
  expect(blocks.chapters[0].at).toBe(0);
  blocks.chapters.forEach(({ at }, i) => {
    expect(at).toBeGreaterThan(blocks.chapters[i - 1]?.at ?? -1);
    expect(at).toBeLessThan(blocks.seconds);
  });
  expect(lessonTime(blocks.seconds)).toBe('0:24');
  expect(lessonTime(65)).toBe('1:05');
});
