/* global __dirname */
// Build-time only. Metro never needs to bundle the private scripts in a plan build.
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const dir = path.join(__dirname, '../constants/serials');

function readSource(file) {
  const text = fs.readFileSync(path.join(dir, file + '.ts'), 'utf8');
  const js = ts.transpileModule(text, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const exports = {};
  new Function('exports', 'require', js)(exports, readSource);
  return exports;
}

const { serials } = readSource('index');
const privateRows = [];
for (const [world, series] of Object.entries(serials)) {
  if (world === '1') continue;
  series.episodes = series.episodes.map((episode, index) => {
    if (index < 2) return episode;
    privateRows.push({ world: Number(world), episode: index + 1, body: episode });
    return {
      title: episode.title,
      story: '',
      transfer: '',
      tasks: episode.tasks.map(({ skill }) => ({ skill })),
    };
  });
}
if (privateRows.length !== 30) throw Error('Expected 30 server episodes');

exports.catalog = function () {
  const target = path.join(dir, 'catalog.generated.js');
  const source = 'exports.serials=' + JSON.stringify(serials) + ';\n';
  if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== source)
    fs.writeFileSync(target, source);
  return target;
};

exports.check = function (bundle) {
  if (!bundle.includes('lectorlab_episode')) throw Error('Reader missing');
  for (const { body } of privateRows) {
    for (const text of [body.story, body.tasks[0].ask]) {
      if (bundle.includes(text.slice(0, 40))) throw Error('Private episode in export');
    }
  }
};
if (require.main === module) {
  // Pipe to the migration runner, never into public/ or dist/.
  const payload = JSON.stringify(privateRows).replaceAll("'", "''");
  process.stdout.write(
    "insert into lectorlab.episodes(world,episode,body) select * from jsonb_to_recordset('" +
      payload +
      "'::jsonb) as e(world integer,episode integer,body jsonb) on conflict(world,episode) do update set body=excluded.body;\n",
  );
}
