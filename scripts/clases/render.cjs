/* global __dirname */
// node scripts/clases/render.cjs [slug …] [--sheet dir]
// Renders the Academy films from constants/courseScripts.ts. Needs Playwright and ffmpeg.
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');

const FPS = 30;
const root = path.join(__dirname, '../..');
const out = path.join(root, 'public/clases');
const args = process.argv.slice(2);
const at = args.indexOf('--sheet');
const sheet = at >= 0 ? args.splice(at, 2)[1] : undefined;
const stamp = (t) => new Date(Math.round(t * 1000)).toISOString().slice(11, 23);

(async () => {
  const { courseScripts, timing } = await import(path.join(root, 'constants/courseScripts.ts'));
  const { modules, course } = await import(path.join(root, 'constants/course.ts'));
  const slugs = args.length ? args : Object.keys(courseScripts);
  const browser = await chromium.launch();
  const fonts = [400, 500, 700].map((w) => {
    const file = { 400: '400Regular', 500: '500Medium', 700: '700Bold' }[w];
    const data = fs.readFileSync(path.join(root, `node_modules/@expo-google-fonts/lexend/${file}/Lexend_${file}.ttf`));
    return `@font-face{font-family:Lexend;font-weight:${w};src:url(data:font/ttf;base64,${data.toString('base64')})}`;
  });
  async function film(slug) {
    const lesson = course[slug];
    const { cues, seconds } = timing(slug);
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => { throw e; });
    await page.goto('file://' + path.join(__dirname, 'film.html'));
    await page.addStyleTag({ content: fonts.join('') });
    await page.evaluate(() => Promise.all([400, 500, 700].map((w) => document.fonts.load(w + ' 40px Lexend'))));
    await page.evaluate((x) => window.start(x), { slug, title: [lesson.title, lesson.hook], module: modules[lesson.module].tone, cues, seconds });
    const shot = async (t, options) => {
      await page.evaluate((x) => window.seek(x), t);
      return page.screenshot({ type: 'jpeg', quality: 94, ...options });
    };
    if (sheet) {
      for (const [i, cue] of cues.entries()) {
        const end = cues[i + 1]?.at ?? seconds;
        await shot(cue.at + (end - cue.at) * 0.86, { path: path.join(sheet, `${slug}-${i}.jpg`), quality: 80 });
      }
    } else {
      const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p', '-g', '60', '-movflags', '+faststart', path.join(out, slug + '.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let f = 0; f < seconds * FPS; f++) if (!ff.stdin.write(await shot(f / FPS))) await once(ff.stdin, 'drain');
      ff.stdin.end();
      const [code] = await once(ff, 'close');
      if (code) throw Error('ffmpeg ' + code);
      await shot(1.9, { path: path.join(out, slug + '.jpg'), quality: 82 });
      const vtt = cues.map((c, i) => `${stamp(c.at)} --> ${stamp((cues[i + 1]?.at ?? seconds) - 0.05)}\n${c.text}`);
      fs.writeFileSync(path.join(out, slug + '.vtt'), 'WEBVTT\n\n' + vtt.join('\n\n') + '\n');
    }
    await page.close();
    console.log(slug, seconds + ' s');
  }
  const queue = [...slugs];
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await film(queue.shift()); }));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
