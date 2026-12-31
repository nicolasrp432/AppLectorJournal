const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

module.exports = function generate(dist, entry) {
  const files = ['/index.html', entry, '/manifest.webmanifest', '/lector.png'];
  for (const dir of ['install', 'assets/assets', 'fonts']) {
    const names = fs.readdirSync(path.join(dist, dir), { recursive: true });
    for (const name of names.sort()) {
      if (
        /\.(png|jpe?g|webp|svg)$/i.test(name) ||
        /^(Ionicons|MaterialCommunityIcons|Lexend_(400Regular|500Medium|700Bold)|Nunito_(700Bold|800ExtraBold|900Black))\..*\.ttf$/.test(
          name,
        )
      )
        files.push('/' + dir + '/' + name.split(path.sep).join('/'));
    }
  }
  // Keep the existing empty-payload daily reminder on its own VAPID subscription.
  fs.mkdirSync(path.join(dist, 'peter'), {recursive:true});
  fs.copyFileSync(require.resolve('./peter.worker.js'),path.join(dist,'peter','sw.js'));
  const template = fs.readFileSync(require.resolve('./worker.template'), 'utf8');
  const hash = crypto.createHash('sha256').update(template);
  for (const file of files) hash.update(file).update(fs.readFileSync(path.join(dist, file)));
  const source = template
    .replace('BUILD_ID', hash.digest('hex'))
    .replace('BUILD_ASSETS', JSON.stringify(files));
  fs.writeFileSync(path.join(dist, 'sw.js'), source);
};
