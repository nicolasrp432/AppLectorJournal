/**
 * post-export.js
 * Copies dist/index.html → dist/404.html after Expo Web export.
 * This is the industry-standard SPA fallback for static hosts:
 * when the server can't find a matching file, it serves 404.html,
 * which contains the full SPA — letting the client router take over.
 */
const fs = require('fs');
const path = require('path');

const dist = path.join(__dirname, 'dist');
const src = path.join(dist, 'index.html');
const dst = path.join(dist, '404.html');

if (fs.existsSync(src)) {
  // Some static hosts exclude node_modules paths even inside Expo's exported assets.
  // Emit the fonts at first-class URLs and preload the icons before hydration.
  const crypto = require('node:crypto');
  const folder = path.join(dist, 'fonts');
  fs.mkdirSync(folder, { recursive: true });
  const preload = new Set();
  let html = fs.readFileSync(src, 'utf8').replace('lang="en"', 'lang="es"');
  const entry = html.match(/src="(\/_expo\/static\/js\/web\/entry-[\w-]+\.js)"/)?.[1];
  if (!entry) throw Error('Expo entry missing');
  const script = path.join(dist, entry);
  const bundle = fs
    .readFileSync(script, 'utf8')
    .replace(/\/assets\/node_modules\/[\w@./-]+\.ttf/g, (url) => {
      const file = path.basename(url);
      fs.copyFileSync(path.join(dist, url), path.join(folder, file));
      if (/^(Ionicons|MaterialCommunityIcons|Lexend_700Bold)\./.test(file)) preload.add(file);
      return '/fonts/' + file;
    });
  if (![...preload].some((file) => file.startsWith('Ionicons.'))) throw Error('Missing Ionicons');
  if (process.env.EXPO_PUBLIC_LECTORLAB_PLANS === 'pilot') {
    require('./scripts/serial-catalog.cjs').check(bundle);
  }
  const hashed =
    '/_expo/static/js/web/entry-' +
    crypto.createHash('sha256').update(bundle).digest('hex').slice(0, 32) +
    '.js';
  fs.writeFileSync(path.join(dist, hashed), bundle);
  if (entry !== hashed) fs.unlinkSync(script);
  fs.copyFileSync(path.join(__dirname, 'assets/favicon.png'), path.join(dist, 'lector.png'));
  // A new icon URL lets installed apps pick up artwork changes. Keep legacy
  // URLs available to the previous shell until its offline cache is replaced.
  function versionedIcon(src) {
    const bytes = fs.readFileSync(path.join(dist, src));
    const key = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 10);
    const url = '/install/' + path.basename(src, '.png') + '-' + key + '.png';
    fs.writeFileSync(path.join(dist, url), bytes);
    return url;
  }
  const manifestPath = path.join(dist, 'manifest.webmanifest');
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'public/manifest.webmanifest'), 'utf8'));
  for (const icon of manifest.icons) icon.src = versionedIcon(icon.src);
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  html = html
    .replace(entry, hashed)
    .replace(
      '<link rel="icon" href="/favicon.ico" />',
      [
        '<link rel="icon" type="image/png" href="' + versionedIcon('/lector.png') + '" />',
        '<link rel="manifest" href="/manifest.webmanifest" />',
        '<link rel="apple-touch-icon" sizes="180x180" href="' + versionedIcon('/install/apple-180.png') + '" />',
        '<meta name="apple-mobile-web-app-title" content="LectorApp" />',
        '<meta name="apple-mobile-web-app-capable" content="yes" />',
        '<meta name="mobile-web-app-capable" content="yes" />',
        '<meta name="theme-color" content="#123E34" />',
        ...[...preload].map(
          (file) =>
            '<link rel="preload" as="font" type="font/ttf" crossorigin href="/fonts/' +
            file +
            '" />',
        ),
      ].join('\n'),
    );
  if (!html.includes('rel="manifest"') || !fs.existsSync(path.join(dist, 'manifest.webmanifest')))
    throw Error('Missing LectorApp manifest');
  // What the home page is for, for readers and crawlers that don't run the app.
  const about =
    'LectorApp entrena tu lectura, tu atención y tu memoria con clases, ejercicios y lecturas breves.';
  html = html
    .replace('</title>', '</title>\n<meta name="description" content="' + about + '" />')
    .replace(
      /<noscript>[\s\S]*?<\/noscript>/,
      '<noscript><h1>LectorApp</h1><p>' + about + '</p><p>Activa JavaScript para usarla.</p>' +
        '<p><a href="/privacidad">Política de privacidad</a> · <a href="/terminos">Términos</a></p></noscript>',
    );
  if (!html.includes('href="/privacidad"')) throw Error('Missing privacy link');
  fs.writeFileSync(src, html);
  // The legal pages are plain HTML, so point their stylesheet at the exported fonts.
  const sheet = path.join(dist, 'legal.css');
  const fonts = fs.readdirSync(folder);
  fs.writeFileSync(
    sheet,
    fs.readFileSync(sheet, 'utf8').replace(/\/fonts\/(Lexend_\w+)\.ttf/g, (_, name) => {
      const file = fonts.find((f) => f.startsWith(name + '.'));
      if (!file) throw Error('Missing font ' + name);
      return '/fonts/' + file;
    }),
  );
  require('./scripts/public-supabase.cjs').verifyBundle(dist, process.env);
  require('./scripts/offline.cjs')(dist, hashed);
  fs.copyFileSync(src, dst);
  console.log('✅ Copied index.html → 404.html (SPA fallback)');
} else {
  console.error('❌ dist/index.html not found — skipping 404.html copy');
  process.exit(1);
}
