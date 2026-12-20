import { deviceFor, useInstall } from '../install';

it('identifies touch-enabled iPads even in desktop browsing mode', () => {
  expect(deviceFor('iPhone', 5)).toBe('ios');
  expect(deviceFor('Macintosh', 5)).toBe('ios');
  expect(deviceFor('Macintosh', 0)).toBe('desktop');
  expect(deviceFor('Android 15', 5)).toBe('android');
});

const offer = (outcome: 'accepted' | 'dismissed') => ({
  preventDefault: jest.fn(),
  prompt: jest.fn(async () => undefined),
  userChoice: Promise.resolve({ outcome }),
});
beforeEach(() => useInstall.setState({ status: 'manual' }));
it('only prompts on demand, consumes an offer once and preserves the manual route on dismissal', async () => {
  const event = offer('dismissed');
  useInstall
    .getState()
    .offer(event as unknown as Parameters<ReturnType<typeof useInstall.getState>['offer']>[0]);
  expect(event.prompt).not.toHaveBeenCalled();
  await Promise.all([useInstall.getState().request(), useInstall.getState().request()]);
  expect(event.prompt).toHaveBeenCalledTimes(1);
  expect(useInstall.getState().status).toBe('manual');
});
it('does not replace an installation confirmation with the earlier acceptance state', async () => {
  const event = offer('accepted');
  useInstall
    .getState()
    .offer(event as unknown as Parameters<ReturnType<typeof useInstall.getState>['offer']>[0]);
  const pending = useInstall.getState().request();
  useInstall.getState().installed();
  await pending;
  expect(useInstall.getState().status).toBe('installed');
});
