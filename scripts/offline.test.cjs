const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function harness(incomplete = false) {
  const events = {},
    stored = new Map(),
    removed = [];
  let shown,
    opened,
    windows = [],
    active = false,
    online = true;
  const worker = fs
    .readFileSync(require.resolve('./worker.template'), 'utf8')
    .replace('BUILD_ASSETS', JSON.stringify(['/index.html', '/app.js']));
  const scope = {
    setTimeout: () => {},
    URL,
    Response,
    self: {
      location: { origin: 'https://lectorapp.space' },
      addEventListener: (name, fn) => (events[name] = fn),
      skipWaiting: () => {
        active = true;
      },
      registration: { showNotification: async (title, options) => (shown = [title, options.body]) },
      clients: {
        claim() {},
        matchAll: async () => windows,
        openWindow: (url) => (opened = url),
      },
    },
    caches: {
      open: async () => ({ put: (key, v) => stored.set(key, v), match: (key) => stored.get(key) }),
      keys: () => ['lectorapp-shell-old', 'lectorapp-shell-BUILD_ID', 'unrelated'],
      delete: (key) => removed.push(key),
    },
    fetch: async (key) => {
      if (!online) throw Error('offline');
      return new Response(String(key), {
        headers: {
          'content-type':
            incomplete || key === '/index.html' ? 'text/html' : 'application/javascript',
        },
      });
    },
  };
  vm.runInNewContext(worker, scope);
  function run(name, request, notification) {
    let output;
    const set = (p) => {
      output = p;
    };
    events[name]({ request, notification, waitUntil: set, respondWith: set });
    return output;
  }
  return {
    run,
    removed,
    stored,
    active: () => active,
    shown: () => shown,
    opened: () => opened,
    tabs: (list) => {
      windows = list;
    },
    off: () => {
      online = false;
    },
    get: (url, mode = 'cors', method = 'GET', headers = {}) =>
      run('fetch', {
        url: new URL(url, scope.self.location.origin).href,
        method,
        mode,
        headers: new Headers(headers),
      }),
  };
}

test('arranque sin red y actualización que solo retira versiones propias', async () => {
  const worker = harness();
  await worker.run('install');
  await worker.run('activate');
  assert.equal(worker.active(), true);
  assert.deepEqual(worker.removed, ['lectorapp-shell-old']);
  worker.off();
  assert.equal(
    await (await worker.get('/reader/123?mode=studio', 'navigate')).text(),
    '/index.html',
  );
  assert.equal(await (await worker.get('/app.js')).text(), '/app.js');
  assert.deepEqual([...worker.stored.keys()].sort(), ['/app.js', '/index.html']);
});

test('una actualización incompleta conserva el paquete anterior', async () => {
  const worker = harness(true);
  await assert.rejects(worker.run('install'), /Incomplete build/);
  assert.equal(worker.active(), false);
  assert.deepEqual(worker.removed, []);
});

test('no intercepta API, multimedia, peticiones privadas ni otros dominios', () => {
  const worker = harness();
  for (const args of [
    ['/api/account', 'navigate'],
    ['/auth/v1/token', 'navigate'],
    ['/app.js?token=private'],
    ['/app.js', 'cors', 'POST'],
    ['/app.js', 'cors', 'GET', { authorization: 'test' }],
    ['https://example.org/app.js'],
    ['/clases/intro.mp4'],
  ])
    assert.equal(worker.get(...args), undefined);
});

test('el aviso usa el texto guardado en el dispositivo y no interrumpe un ejercicio', async () => {
  const worker = harness();
  await worker.run('push');
  assert.deepEqual(worker.shown(), [
    'Tu lectura de hoy',
    'Tres minutos. La historia sigue donde la dejaste.',
  ]);
  worker.stored.set('/aviso', new Response('¿Quién sabe cómo se llama Marta?'));
  await worker.run('push');
  assert.equal(worker.shown()[1], '¿Quién sabe cómo se llama Marta?');
  let closed = 0,
    focused = 0;
  const tap = () => worker.run('notificationclick', undefined, { close: () => closed++ });
  worker.tabs([{ visibilityState: 'visible', focus: () => focused++ }]);
  await tap();
  assert.equal(worker.opened(), undefined);
  worker.tabs([{ visibilityState: 'hidden' }]);
  await tap();
  assert.equal(worker.opened(), '/hoy');
  assert.deepEqual([closed, focused], [2, 1]);
});
