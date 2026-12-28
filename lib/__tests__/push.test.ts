import { noteForReminder, pushSupport, reminderHour, removeReminder, setReminder } from '../push';

const mockRpc = jest.fn();
const mockGone = jest.fn();
let mockRow: { hour: number } | null = null;
jest.mock('react-native', () => ({ Platform: { OS: 'web' } }));
jest.mock('../supabase', () => ({
  supabase: {
    rpc: (...args: unknown[]) => mockRpc(...args),
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: mockRow, error: null }) }) }),
      delete: () => ({ eq: mockGone }),
    }),
  },
}));
const key = Uint8Array.from([4, 250, 251, 252]);
const published = Buffer.from(key).toString('base64url');
let sub: any;
let push: any;
const g = globalThis as any;
const device = (extra: object = {}) =>
  Object.defineProperty(g, 'navigator', {
    configurable: true,
    value: {
      userAgent: 'Chrome',
      serviceWorker: { getRegistration: async () => ({ pushManager: push }) },
      ...extra,
    },
  });
const make = (k: Uint8Array) => ({
  endpoint: 'https://fcm.googleapis.com/x',
  options: { applicationServerKey: k.buffer },
  unsubscribe: jest.fn(async () => {
    sub = null;
  }),
});
beforeEach(() => {
  sub = null;
  mockRow = null;
  mockRpc.mockReset().mockImplementation(async (name) => ({
    data: name === 'push_public_key' ? published : null,
    error: null,
  }));
  mockGone.mockReset().mockResolvedValue({});
  push = {
    getSubscription: async () => sub,
    subscribe: jest.fn(async (o: any) => (sub = make(o.applicationServerKey))),
  };
  g.window = { PushManager: 1, Notification: 1 };
  g.Notification = { permission: 'default', requestPermission: async () => 'granted' };
  g.caches = { delete: jest.fn(), open: jest.fn() };
  device();
});
it('asks for permission first and saves the hour with the zone of the device', async () => {
  expect(await setReminder(21)).toBe('on');
  expect([...push.subscribe.mock.calls[0][0].applicationServerKey]).toEqual([...key]);
  expect(mockRpc).toHaveBeenLastCalledWith('save_push_reminder', {
    p_endpoint: 'https://fcm.googleapis.com/x',
    p_hour: 21,
    p_zone: expect.any(String),
  });
  await setReminder(8);
  expect(push.subscribe).toHaveBeenCalledTimes(1);
});
it('does nothing without permission', async () => {
  g.Notification.requestPermission = async () => 'denied';
  expect(await setReminder(21)).toBe('refused');
  expect(mockRpc).not.toHaveBeenCalled();
});
it('replaces an address made for another key', async () => {
  const old = (sub = make(Uint8Array.from([4, 1, 1, 1])));
  await setReminder(21);
  expect(old.unsubscribe).toHaveBeenCalled();
  expect(push.subscribe).toHaveBeenCalledTimes(1);
});
it('reports the hour only when this account owns it, and forgets it on request', async () => {
  expect(await reminderHour()).toBeNull();
  const current = (sub = make(key));
  expect(await reminderHour()).toBeNull();
  mockRow = { hour: 9 };
  expect(await reminderHour()).toBe(9);
  await removeReminder();
  expect(current.unsubscribe).toHaveBeenCalled();
  expect(mockGone).toHaveBeenCalledWith('endpoint', 'https://fcm.googleapis.com/x');
});
it('knows which devices need the app installed first', () => {
  expect(pushSupport()).toBe('ready');
  g.Notification.permission = 'denied';
  expect(pushSupport()).toBe('blocked');
  g.window = {};
  expect(pushSupport()).toBe('none');
  device({ userAgent: 'iPhone' });
  expect(pushSupport()).toBe('install');
  noteForReminder('x');
  expect(g.caches.open).not.toHaveBeenCalled();
});
