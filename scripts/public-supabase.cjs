const { Buffer } = require('node:buffer');
const fs = require('node:fs');
const path = require('node:path');

function publicConfig(env) {
  const url = env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  const key = env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url && !key) return null;
  if (!url || !key) throw Error('Configuración pública de Supabase incompleta.');
  let host;
  try { host = new URL(url); } catch { throw Error('URL de Supabase incorrecta.'); }
  if (host.username || host.password || host.search || host.hash || host.pathname !== '/' ||
      !(host.protocol === 'https:' || (host.protocol === 'http:' && ['localhost','127.0.0.1'].includes(host.hostname)))) {
    throw Error('Comprueba la URL pública de Supabase.');
  }
  let anon = false;
  if (/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(key)) {
    // Solo comprobamos que la clave antigua sea pública. La sesión la valida el servidor.
    try { anon = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString('utf8')).role === 'anon'; }
    catch { anon = false; }
  }
  if (!anon && !/^sb_publishable_[\w-]+$/.test(key)) {
    throw Error('Expo solo admite una clave publishable o anon. Revisa las variables públicas.');
  }
  return {url:host.origin,key};
}

function verifyBundle(directory, env) {
  const config = publicConfig(env);
  let foundUrl = false;
  let foundKey = false;
  function inspect(dir) {
    for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
      const file = path.join(dir,entry.name);
      if (entry.isDirectory()) inspect(file);
      if (!entry.isFile() || !/\.(?:html|js|mjs|map|json)$/.test(file)) continue;
      const content = fs.readFileSync(file, 'utf8');
      if (/sb_secret_[a-zA-Z0-9_-]{16,}/.test(content)) {
        throw Error('Se detectó una clave privada de Supabase en el contenido web. Exportación detenida.');
      }
      if (config && entry.name.endsWith('.js')) {
        foundUrl ||= content.includes(config.url);
        foundKey ||= content.includes(config.key);
      }
    }
  }
  inspect(directory);
  if (!config) return;
  if (!foundUrl || !foundKey) throw Error('El cliente exportado no coincide con la configuración de Supabase.');
  console.log('Supabase: configuración pública verificada en la exportación web.');
}

module.exports = {publicConfig,verifyBundle};
