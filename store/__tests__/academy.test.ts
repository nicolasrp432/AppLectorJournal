import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { academyLessons, attention, blocks, lessonAt, recall } from '../../constants/lessons';
import { useAcademy, useAcademyStorage } from '../useAcademy';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(async () => {
  await useAcademy.persist.rehydrate();
  useAcademy.setState({ readers: {} });
});

test('la clase de atención comparte identidad entre la ruta y la academia', () => {
  expect(lessonAt(3, 4)).toBe(attention);
  expect(lessonAt(3, 5)).not.toBe(attention);
  expect(academyLessons.map(({ lesson }) => lesson)).toEqual(
    expect.arrayContaining([blocks, attention, recall]),
  );
  expect(attention.transcript).toContain('salvo los sábados');
  expect(attention.chapters.map((c) => c.label)).toEqual([
    'La técnica',
    'El objetivo',
    'Lee el aviso',
    'Comprueba',
    'Otro caso',
    'Tu turno',
  ]);
  const film = readFileSync(join(__dirname, '../../public', attention.src));
  expect(film.toString('ascii', 4, 8)).toBe('ftyp');
  const moov = film.indexOf('moov');
  expect(moov).toBeGreaterThan(0);
  expect(moov).toBeLessThan(film.indexOf('mdat'));
  expect(readFileSync(join(__dirname, '../../public', attention.poster!)).readUInt16BE(0)).toEqual(
    0xffd8,
  );
});

test('el marcador y la posición se conservan por clase y lector, también al recargar', async () => {
  const { toggle, checkpoint } = useAcademy.getState();
  toggle('guest', attention);
  checkpoint('guest', attention, 12.9);
  checkpoint('ana', attention, 28);
  toggle('ana', blocks);
  await useAcademy.persist.rehydrate();
  const { readers } = useAcademy.getState();
  expect(readers.guest).toEqual({ [attention.src]: { favorite: true, second: 12 } });
  expect(readers.ana).toEqual({
    [attention.src]: { favorite: false, second: 28 },
    [blocks.src]: { favorite: true, second: 0 },
  });
  toggle('guest', attention);
  expect(useAcademy.getState().readers.guest[attention.src]).toEqual({
    favorite: false,
    second: 12,
  });
  expect(AsyncStorage.setItem).toHaveBeenCalledWith(
    'lectorapp:academia:v1',
    expect.stringContaining(attention.src),
  );
});

test('permite completar y volver al inicio sin guardar valores inválidos', () => {
  const { checkpoint } = useAcademy.getState();
  const position = () => useAcademy.getState().readers.ana[recall.src].second;
  checkpoint('ana', recall, recall.seconds + 1);
  expect(position()).toBe(recall.seconds);
  checkpoint('ana', recall, Number.NaN);
  checkpoint('ana', recall, -1);
  expect(position()).toBe(recall.seconds);
  checkpoint('ana', recall, 0);
  expect(position()).toBe(0);
});

test('con el almacenamiento lleno sigue en memoria y avisa', async () => {
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('QuotaExceededError'));
  useAcademy.getState().toggle('guest', recall);
  await Promise.resolve();
  expect(useAcademyStorage.getState().unavailable).toBe(true);
  expect(useAcademy.getState().readers.guest[recall.src].favorite).toBe(true);
});
