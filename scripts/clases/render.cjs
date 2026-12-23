/* global __dirname */
// node scripts/clases/render.cjs [slug …] [--sheet dir] [--work dir] [--posters]
// Draws the Academy films, mixes their sound and writes video, poster and captions to
// public/clases. Needs Playwright, ffmpeg and the sounds of sonido.py. See README.md.
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const FPS = 30, PAGES = 4;
const root = path.join(__dirname, '../..');
const out = path.join(root, 'public/clases');
const args = process.argv.slice(2);
const take = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const posters = args.includes('--posters') && args.splice(args.indexOf('--posters'), 1);
const sheet = take('--sheet'), work = take('--work') ?? path.join(os.tmpdir(), 'clases');
const stamp = (t) => new Date(Math.round(t * 1000)).toISOString().slice(11, 23);
const json = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));

// How loud the voice is in each frame, from 0 to 1. The guides move with it.
function loudness(slug) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(__dirname, `voz/${slug}.opus`), '-ac', '1', '-ar', '12000', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  const a = new Float32Array(raw.buffer, raw.byteOffset, raw.length >> 2), n = 12000 / FPS, level = [];
  let v = 0;
  for (let i = 0; i < a.length; i += n) { let e = 0; for (let k = i; k < Math.min(a.length, i + n); k++) e += a[k] * a[k]; v += (Math.min(1, Math.sqrt(e / n) * 9) - v) * 0.55; level.push(+v.toFixed(3)); }
  return level;
}

(async () => {
  fs.mkdirSync(work, { recursive: true });
  const { courseScripts } = await import(path.join(root, 'constants/courseScripts.ts'));
  const times = json('constants/filmTimes.json'), spoken = json('scripts/clases/voz/palabras.json'), mark = json('constants/mark.json');
  const { films } = json('scripts/clases/laminas.json');
  // A film can have its own tune. The rest share the one of their colour.
  const music = {
    'mundo-despertar': 'puerto', 'mundo-ritmo': 'anden', 'mundo-concentracion': 'bosque', 'mundo-conexiones': 'biblioteca', 'mundo-dominio': 'observatorio',
    'ej-schulte': 'tabla', 'ej-intruso': 'detective', 'ej-figuras': 'dibujo', 'ej-cambio-de-regla': 'pronostico', 'ej-punto-central': 'luna', 'ej-radar': 'radar',
    'ej-pausa': 'cuencos', 'ej-ritmo': 'escobillas', 'ej-ritmo-y-detalle': 'recado', 'ej-comprension': 'colada', 'ej-bandeja': 'bazar', 'ej-cadena': 'eslabones', 'ej-reto-combinado': 'estadio',
    'ej-panaderia': 'horno', 'ej-ferry': 'ferry', 'ej-butacas': 'rotativa', 'ej-tazas': 'loza', 'ej-azotea': 'bossa', 'ej-zumbido': 'taller', 'ej-traje': 'estacion',
  };
  const section = (slug) => (slug.startsWith('mundo-') ? 'La ruta' : slug.startsWith('ej-') ? 'Ejercicios' : 'Academia');
  const slugs = args.length ? args : Object.keys(courseScripts);
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const fonts = Object.entries({ 400: '400Regular', 500: '500Medium', 700: '700Bold' }).map(([w, file]) => {
    const data = fs.readFileSync(path.join(root, `node_modules/@expo-google-fonts/lexend/${file}/Lexend_${file}.ttf`));
    return `@font-face{font-family:Lexend;font-weight:${w};src:url(data:font/ttf;base64,${data.toString('base64')})}`;
  });
  async function open(slug) {
    const { starts, seconds } = times[slug], lines = courseScripts[slug];
    const cues = lines.map(([text], i) => ({ at: starts[i], text })), chapters = lines.flatMap(([, label], i) => (label ? [{ at: starts[i], label }] : []));
    const module = films[slug][0];
    const plates = Object.fromEntries('abcde'.split('').flatMap((k) => { const f = path.join(__dirname, `laminas/${slug}-${k}.webp`); return fs.existsSync(f) ? [[k, 'data:image/webp;base64,' + fs.readFileSync(f, 'base64')]] : []; }));
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => { console.error(slug, e); process.exitCode = 1; });
    await page.goto('file://' + path.join(__dirname, 'film.html'));
    await page.addStyleTag({ content: fonts.join('') });
    await page.evaluate(() => Promise.all([400, 500, 700].map((w) => document.fonts.load(w + ' 40px Lexend'))));
    const plan = await page.evaluate((x) => window.start(x), { slug, title: [lines[0][0]], module, cues, chapters, seconds, voice: spoken[slug], level: loudness(slug), plates, mark, section: section(slug) });
    const shot = async (t, options) => { await page.evaluate((x) => window.seek(x), t); return page.screenshot({ type: 'jpeg', quality: 93, timeout: 180000, ...options }); };
    return { page, plan, shot, cues, seconds, module };
  }
  async function stills(slug) {
    const { page, plan, shot } = await open(slug);
    for (const [i, [a, b]] of plan.shots.entries()) await shot(a + (b - a) * 0.8, { path: path.join(sheet, `${slug}-${String(i).padStart(2, '0')}.jpg`), quality: 80 });
    await page.close(); console.log(slug, plan.shots.length, 'planos');
  }
  // The end of the first shot, when the whole title has been said.
  async function poster(slug) {
    const film = await open(slug);
    await film.shot(film.plan.shots[0][1] - 0.12, { path: path.join(out, slug + '.jpg'), quality: 82 }); await film.page.close();
    return film;
  }
  // A film is drawn in slices, so four pages can share one lesson.
  async function slice(job) {
    const { slug, i, from, to } = job, file = path.join(work, `${slug}.${i}.mp4`);
    const { page, shot, plan, module, seconds } = await open(slug);
    if (!i) fs.writeFileSync(path.join(work, slug + '.json'), JSON.stringify({ ...plan, module, music: music[slug] ?? module, seconds }));
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '12', '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = from; f < to; f++) if (!ff.stdin.write(await shot(f / FPS))) await once(ff.stdin, 'drain');
    ff.stdin.end(); const [code] = await once(ff, 'close'); if (code) throw Error('ffmpeg ' + code);
    await page.close();
    if (--job.film.left === 0) await finish(slug, job.film.n);
  }
  async function finish(slug, n) {
    const base = path.join(out, slug), mix = path.join(work, slug + '.wav'), { cues, seconds } = await poster(slug);
    execFileSync('python3', [path.join(__dirname, 'mezcla.py'), slug, work], { stdio: 'inherit' });
    const list = path.join(work, slug + '.txt'); fs.writeFileSync(list, Array.from({ length: n }, (_, i) => `file '${slug}.${i}.mp4'`).join('\n'));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-i', mix, '-map', '0:v', '-map', '1:a', '-vf', 'hqdn3d=1.5:1.5:5:5', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p', '-g', '90', '-c:a', 'aac', '-b:a', '112k', '-shortest', '-movflags', '+faststart', base + '.mp4'], { stdio: 'inherit' });
    const vtt = cues.map((c, i) => `${stamp(c.at)} --> ${stamp((cues[i + 1]?.at ?? seconds) - 0.05)}\n${c.text}`);
    fs.writeFileSync(base + '.vtt', 'WEBVTT\n\n' + vtt.join('\n\n') + '\n');
    for (let i = 0; i < n; i++) fs.unlinkSync(path.join(work, `${slug}.${i}.mp4`));
    console.log(slug, seconds + ' s', (fs.statSync(base + '.mp4').size / 1e6).toFixed(1) + ' MB');
  }
  const jobs = posters ? slugs.map((slug) => () => poster(slug)) : sheet ? slugs.map((slug) => () => stills(slug).catch((e) => { console.error(e.message.split('\n')[0]); process.exitCode = 1; })) : slugs.flatMap((slug) => {
    const total = Math.round(times[slug].seconds * FPS), n = PAGES, film = { left: n, n };
    return Array.from({ length: n }, (_, i) => () => slice({ slug, i, film, from: Math.round((total * i) / n), to: Math.round((total * (i + 1)) / n) }));
  });
  await Promise.all(Array.from({ length: PAGES }, async () => { while (jobs.length) await jobs.shift()(); }));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
