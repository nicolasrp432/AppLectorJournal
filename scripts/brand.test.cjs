const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.dirname(require.resolve('../app.json'));

function checkSquare(file, size) {
  const png = fs.readFileSync(path.join(root, file));
  assert.equal(png.toString('ascii', 1, 4), 'PNG');
  assert.equal(png.readUInt32BE(16), size, file);
  assert.equal(png.readUInt32BE(20), size, file);
}

test('Los iconos instalables coinciden con los tamaños del manifiesto', () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, 'public/manifest.webmanifest'), 'utf8'),
  );
  for (const { src, sizes } of manifest.icons) checkSquare('public' + src, parseInt(sizes, 10));
  assert.ok(manifest.icons.some((icon) => icon.purpose === 'maskable'));
  checkSquare('public/install/apple-180.png', 180);
});

test('El icono, la notificación, la carga y el favicon usan sus propias escalas', () => {
  const { expo } = require('../app.json');
  checkSquare(expo.icon, 1024);
  checkSquare(expo.android.adaptiveIcon.foregroundImage, 1024);
  checkSquare(expo.plugins.find((p) => p[0] === 'expo-notifications')[1].icon, 96);
  checkSquare(expo.splash.image, 512);
  checkSquare(expo.web.favicon, 64);
});
