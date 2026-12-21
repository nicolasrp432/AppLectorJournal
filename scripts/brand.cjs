// Run with node scripts/brand.cjs. Use the same path data as the in-app vector.
const fs = require('node:fs');
const { base, leaves } = require('../constants/mark.json');
const init = require('canvaskit-wasm');
async function renderBrand() {
  const kit = await init();
  function write(file, size, kind = 'solid') {
    const surface = kit.MakeSurface(size, size);
    const c = surface.getCanvas();
    const paint = new kit.Paint();
    paint.setAntiAlias(true);
    c.clear(kit.TRANSPARENT);
    c.scale(size / 100, size / 100);
    if (['solid', 'mask', 'tile', 'favicon'].includes(kind)) {
      paint.setColor(kit.parseColorString(base));
      const radius = kind === 'tile' || kind === 'favicon' ? 23 : 0;
      c.drawRRect(kit.RRectXY(kit.XYWHRect(0, 0, 100, 100), radius, radius), paint);
    }
    const scale =
      kind === 'mask' ? 0.87 : kind === 'foreground' ? 0.78 : kind === 'favicon' ? 1.1 : 1;
    c.translate(50, 50);
    c.scale(scale, scale);
    c.translate(-51, -47);
    for (const [fill, d] of leaves) {
      paint.setColor(kit.parseColorString(kind === 'mono' ? '#FFFFFF' : fill));
      const path = kit.Path.MakeFromSVGString(d);
      c.drawPath(path, paint);
      path.delete();
    }
    surface.flush();
    const snapshot = surface.makeImageSnapshot();
    fs.writeFileSync(file, snapshot.encodeToBytes());
    snapshot.delete();
    paint.delete();
    surface.dispose();
  }
  write('assets/icon.png', 1024);
  write('assets/splash-icon.png', 512, 'tile');
  write('assets/favicon.png', 64, 'favicon');
  write('assets/adaptive-icon.png', 1024, 'foreground');
  write('assets/notification.png', 96, 'mono');
  write('public/install/apple-180.png', 180);
  write('public/install/app-192.png', 192, 'tile');
  write('public/install/app-512.png', 512, 'tile');
  write('public/install/maskable-512.png', 512, 'mask');
}
renderBrand().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
