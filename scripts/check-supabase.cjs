// Ejecutar con node --env-file=.env scripts/check-supabase.cjs
// Sin cuentas, lecturas de filas ni llamadas al modelo de IA.
const {publicConfig} = require('./public-supabase.cjs');

async function check() {
  const config = publicConfig(process.env);
  if (!config) throw Error('Falta la configuración de Expo.');
  const headers = { apikey: config.key };
  async function get(path, method='GET') {
    return fetch(config.url+path,{method,headers,redirect:'error',signal:AbortSignal.timeout(15000)});
  }
  const [settings,keys,events,tutor,unauthenticated] = await Promise.all([
    get('/auth/v1/settings'),get('/auth/v1/.well-known/jwks.json'),
    get('/rest/v1/mission_events?select=id&limit=0'),get('/functions/v1/ai-chat','OPTIONS'),
    get('/functions/v1/ai-chat','POST'),
  ]);
  const authReady = settings.ok && typeof (await settings.json()).external === 'object';
  const jwks = keys.ok && Array.isArray((await keys.json()).keys);
  const eventCode = !events.ok && (await events.json().catch(()=>({}))).code;
  const privateTable = (events.status===401 || events.status===403) && eventCode==='42501';
  console.log('Auth',authReady?'OK':'revisar');
  console.log('JWKS',jwks?'OK':'revisar');
  console.log('mission_events',eventCode==='PGRST205'?'pendiente de migración o caché de esquema':
    privateTable?'sin permiso de lectura como invitado':'revisar permisos y esquema');
  console.log('ai-chat OPTIONS',tutor.status);
  console.log('ai-chat sin sesión',unauthenticated.status===401?'rechazado correctamente':'revisar, HTTP '+unauthenticated.status);
  console.log('Pendiente de prueba autenticada con dos clientes y una pregunta al tutor.');
  if (!authReady || !jwks || !privateTable || !tutor.ok || unauthenticated.status!==401) process.exitCode = 1;
}
check().catch(()=>{
  console.error('Comprueba la red y las dos variables públicas de Expo.');
  process.exitCode=1;
});
