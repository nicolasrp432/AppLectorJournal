/* global __dirname */
// Uploads the films of public/clases to Cloudflare R2 and writes their names for the app.
// CLOUDFLARE_ACCOUNT_ID=… CLOUDFLARE_API_TOKEN=… node scripts/clases/subir.cjs [--limpia]
// Films already there are skipped. --limpia also deletes the versions no longer in use.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.join(__dirname, '../..');
const folder = path.join(root, 'public/clases');
const list = path.join(root, 'constants/filmFiles.json');
// In Europe, like most readers. R2 fixes the place of a name forever, so moving means a new one.
const bucket = 'lectorapp-videos-eu';
// R2 is free up to 10 GB for the whole account. Stop long before that.
const limit = 2e9;

function films() {
  return fs
    .readdirSync(folder)
    .filter((f) => f.endsWith('.mp4'))
    .sort()
    .map((f) => {
      const bytes = fs.readFileSync(path.join(folder, f));
      const slug = f.slice(0, -4);
      const hash = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 10);
      return { slug, name: slug + '-' + hash + '.mp4', bytes };
    });
}

async function main() {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!account || !token) throw Error('Faltan CLOUDFLARE_ACCOUNT_ID y CLOUDFLARE_API_TOKEN');
  const base = `https://api.cloudflare.com/client/v4/accounts/${account}/r2/buckets/${bucket}/objects`;
  const call = async (url, options = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: { Authorization: 'Bearer ' + token, ...options.headers },
    });
    const body = await res.json();
    if (!body.success) throw Error(res.status + ' ' + JSON.stringify(body.errors));
    return body;
  };

  const stored = new Map();
  for (let cursor = ''; cursor !== undefined; ) {
    const page = await call(
      base + '?per_page=1000' + (cursor && '&cursor=' + encodeURIComponent(cursor)),
    );
    for (const o of page.result) stored.set(o.key, Number(o.size));
    cursor = page.result_info?.is_truncated ? page.result_info.cursor : undefined;
  }
  const all = films();
  const missing = all.filter((f) => stored.get(f.name) !== f.bytes.length);
  const total = [...stored.values(), ...missing.map((f) => f.bytes.length)].reduce(
    (a, b) => a + b,
    0,
  );
  if (total > limit)
    throw Error(`Quedarían ${(total / 1e9).toFixed(2)} GB guardados. No se sube nada.`);

  for (const { name, bytes } of missing) {
    await call(base + '/' + name, {
      method: 'PUT',
      headers: { 'Content-Type': 'video/mp4' },
      body: bytes,
    });
    console.log('subido', name);
  }
  if (process.argv.includes('--limpia')) {
    const used = new Set(all.map((f) => f.name));
    for (const key of stored.keys()) {
      if (used.has(key)) continue;
      await call(base + '/' + encodeURIComponent(key), { method: 'DELETE' });
      console.log('borrado', key);
    }
  }
  const names = Object.fromEntries(all.map((f) => [f.slug, f.name]));
  fs.writeFileSync(list, JSON.stringify(names, null, 2) + '\n');
  console.log(
    `${all.length} vídeos, ${missing.length} nuevos, ${(total / 1e9).toFixed(2)} GB en total`,
  );
}

module.exports = { films };
if (require.main === module)
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
