const test = require('node:test');
const assert = require('node:assert/strict');

const key = 'la-promesa-0123456789.mp4';
const film = new TextEncoder().encode('0123456789');

async function ask(path, headers = {}, method = 'GET') {
  const { default: worker } = await import('./clases/videos/worker.mjs');
  const reads = [];
  const entry = { size: film.length, httpEtag: '"abc"' };
  const FILMS = {
    async head(k) {
      reads.push(k);
      return k === key ? entry : null;
    },
    async get(k, options) {
      reads.push(k);
      if (k !== key) return null;
      const m = options?.range.get('range').match(/^bytes=(\d+)-(\d*)$/);
      if (!m) return { ...entry, body: film };
      const offset = Number(m[1]);
      if (offset >= film.length) throw Error('get: The requested range is not satisfiable (10039)');
      const length = Math.min(film.length - 1, Number(m[2] || film.length)) - offset + 1;
      return { ...entry, range: { offset, length }, body: film.subarray(offset, offset + length) };
    },
  };
  const request = new Request('https://videos.example' + path, { method, headers });
  return { res: await worker.fetch(request, { FILMS }), reads };
}

test('entrega el vídeo entero o el trozo que pide el reproductor', async () => {
  const { res } = await ask('/' + key);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'video/mp4');
  assert.match(res.headers.get('cache-control'), /immutable/);
  assert.equal(await res.text(), '0123456789');

  // Safari starts with these two bytes and refuses to play without a 206.
  const probe = (await ask('/' + key, { Range: 'bytes=0-1' })).res;
  assert.equal(probe.status, 206);
  assert.equal(probe.headers.get('content-range'), 'bytes 0-1/10');
  assert.equal(await probe.text(), '01');

  const past = (await ask('/' + key, { Range: 'bytes=99-' })).res;
  assert.equal(past.status, 416);
  assert.equal(past.headers.get('content-range'), 'bytes */10');

  const head = (await ask('/' + key, {}, 'HEAD')).res;
  assert.equal(head.headers.get('content-length'), '10');
  assert.equal(await head.text(), '');
});

test('no lee el almacén por direcciones ajenas ni permite escribir', async () => {
  for (const [path, method, status] of [
    ['/', 'GET', 404],
    ['/la-promesa.mp4', 'GET', 404],
    ['/wp-login.php', 'GET', 404],
    ['/' + key, 'PUT', 405],
    ['/' + key, 'DELETE', 405],
  ]) {
    const { res, reads } = await ask(path, {}, method);
    assert.equal(res.status, status);
    assert.deepEqual(reads, []);
  }
  assert.equal((await ask('/otra-0123456789.mp4')).res.status, 404);
});
