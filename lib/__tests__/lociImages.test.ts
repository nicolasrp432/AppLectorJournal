const mockSign = jest.fn();
jest.mock('../supabase', () => ({
  supabase: { storage: { from: () => ({ createSignedUrls: mockSign }) } },
}));
// eslint-disable-next-line import/first
import { imageError, isStoredPath, signImages } from '../lociImages';

beforeEach(() => mockSign.mockReset());

it('distingue una ruta de Storage de una imagen antigua', () => {
  expect(isStoredPath('uid/memoria.jpg')).toBe(true);
  expect(isStoredPath('https://ejemplo.org/a.jpg')).toBe(false);
  expect(isStoredPath('data:image/png;base64,AAAA')).toBe(false);
  expect(isStoredPath(null)).toBe(false);
});

it('firma solo las rutas privadas, sin repetir', async () => {
  mockSign.mockResolvedValue({ data: [{ path: 'u/1.jpg', signedUrl: 'https://firma/1' }, { path: 'u/2.jpg', signedUrl: null }] });
  const urls = await signImages(['u/1.jpg', 'u/1.jpg', 'u/2.jpg', 'https://ejemplo.org/a.jpg', undefined]);
  expect(mockSign.mock.calls[0][0]).toEqual(['u/1.jpg', 'u/2.jpg']);
  expect([...urls]).toEqual([['u/1.jpg', 'https://firma/1']]);
});

it('no llama a Storage si no hay nada que firmar', async () => {
  expect((await signImages([null, 'https://ejemplo.org/a.jpg'])).size).toBe(0);
  expect(mockSign).not.toHaveBeenCalled();
});

it('muestra el aviso de cupo y oculta los demás errores', () => {
  expect(imageError('Edge Function falló con estado 429: Has usado tu cupo de IA de hoy.')).toMatch(/^Has usado tu cupo de IA de hoy\. Tu escena/);
  expect(imageError('Edge Function falló con estado 500: detalle interno')).toBe('No se pudo crear la imagen. Inténtalo de nuevo más tarde.');
});
