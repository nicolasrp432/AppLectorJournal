import { accountLogin, afterLogin, nextBenefit, readAccount } from '../lectorlab';
const free = {
  account_id: 'A',
  verified: true,
  origin: 'free',
  expires_at: null,
  book_available: false,
  trial_available: true,
} as const;
test('mantiene el regreso a cuenta solo durante el acceso y nunca recibe URLs', () => {
  jest.useFakeTimers();
  try {
    accountLogin();
    expect(afterLogin()).toBe('/cuenta');
    jest.advanceTimersByTime(900001);
    expect(afterLogin()).toBe('/(tabs)/ruta');
    accountLogin();
    accountLogin(false);
    expect(afterLogin()).toBe('/(tabs)/ruta');
  } finally {
    jest.useRealTimers();
  }
});
test('descarta permisos de otra cuenta, fuentes desconocidas y meses sin caducidad válida', () => {
  expect(readAccount(free, 'B')).toBeNull();
  for (const patch of [
    { origin: 'book' },
    { origin: 'trial', expires_at: 'mal' },
    { origin: 'root' },
    { verified: 1 },
  ]) {
    expect(readAccount({ ...free, ...patch }, 'A')).toBeNull();
  }
  expect(readAccount(free, 'A')).toEqual(free);
});
test('prioriza el libro y reserva el regalo mientras haya un acceso vigente', () => {
  expect(nextBenefit(free)).toBe('trial');
  const book = { ...free, book_available: true };
  expect(nextBenefit(book)).toBe('book');
  expect(nextBenefit({ ...book, verified: false })).toBeNull();
  for (const origin of ['book', 'subscription', 'trial'] as const)
    expect(nextBenefit({ ...book, origin })).toBeNull();
});
