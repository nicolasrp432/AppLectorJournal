/* global __dirname */
// Prueba el código Deno directamente desde los fuentes. Solo se simulan las
// fronteras de red con Supabase y Gemini. No requiere claves ni genera consumo.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function runtime() {
  let handler;
  const env = {
    SUPABASE_URL: 'https://test.invalid', SUPABASE_ANON_KEY: 'public-test',
    GEMINI_API_KEY: 'private-test', ALLOWED_ORIGINS: 'https://app.invalid',
  };
  const state = {quota:'ok', calls:0, reservations:0, status:200, env};
  const userToken = 'session-test';
  const client = (_url, _key, options) => ({
    auth: {getUser: async token => {
      state.valid = token === userToken && options.global.headers.Authorization === 'Bearer ' + token;
      return {data:{user:state.valid ? {id:'reader'} : null}};
    }},
    rpc: async (name, args) => {
      state.reservations++;
      state.rpc = [name, args];
      return {data:state.quota,error:state.quota === null ? {message:'database'} : null};
    },
  });
  const provider = async (url, opts) => {
    state.calls++;
    state.model = {url, headers:opts.headers, payload:JSON.parse(opts.body)};
    if (!state.status) throw Error(env.GEMINI_API_KEY);
    if (state.status !== 200) return Response.json({error:env.GEMINI_API_KEY},{status:state.status});
    return Response.json({candidates:[{finishReason:'STOP',content:{parts:[
      {thought:true,text:'interno'},{text:'¿Qué ha cambiado?'},
    ]}}]});
  };
  function load(name) {
    const source = fs.readFileSync(path.join(__dirname,'../supabase/functions',name),'utf8');
    const js = ts.transpileModule(source,{compilerOptions:{
      target:ts.ScriptTarget.ES2022, module:ts.ModuleKind.CommonJS,
    }}).outputText;
    const exports = {};
    function resolve(specifier) {
      if (specifier.endsWith('/http/server.ts')) return {serve:cb=>{handler=cb;}};
      if (specifier.startsWith('https://esm.sh/@supabase/supabase-js@')) return {createClient:client};
      if (specifier === '../_shared/guard.ts') return load('_shared/guard.ts');
      if (specifier === './tutor.ts') return load('ai-chat/tutor.ts');
      throw Error('Importación inesperada');
    }
    new Function('require','exports','fetch','Deno',js)(resolve,exports,provider,{env:{get:k=>env[k]}});
    return exports;
  }
  load('ai-chat/index.ts');
  state.run = async (status, {method='POST', token=userToken, body=JSON.stringify({
    messages:[{role:'user',text:'¿Cómo empiezo?'}],context:{exerciseId:'audio',step:'lab'},
  })}={}) => {
    const headers = {origin:'https://app.invalid'};
    if (token) headers.authorization='Bearer '+token;
    const res = await handler(new Request('https://test.invalid',{method,headers,body:method==='POST'?body:undefined}));
    assert.equal(res.status,status);
    assert.equal(res.headers.get('access-control-allow-origin'),'https://app.invalid');
    const raw=await res.text();
    assert.ok(!raw.includes('private-test') && !raw.includes('interno'));
    return raw;
  };
  return state;
}

test('el tutor autentica antes de procesar preguntas y medir cuota', async () => {
  const s=runtime();
  await s.run(200,{method:'OPTIONS',token:null});
  await s.run(405,{method:'GET'});
  await s.run(401,{token:null,body:'{'});
  await s.run(401,{token:'expired'});
  await s.run(400,{body:'{'});
  await s.run(400,{body:'{}'});
  await s.run(413,{body:'á'.repeat(16500)});
  delete s.env.GEMINI_API_KEY;
  await s.run(503);
  assert.equal(s.reservations,0);
  assert.equal(s.calls,0);
});

test('la cuota falla de forma segura, sin filtrar errores de Gemini ni volver a cobrar',async()=>{
  const s=runtime();
  s.quota='denied'; await s.run(402);
  s.quota='day'; assert.match(await s.run(429),/diario/);
  s.quota=true; await s.run(503);
  s.quota='hour'; await s.run(429);
  s.quota=null; await s.run(503);
  assert.equal(s.calls,0);
  s.quota='ok';
  s.status=500; await s.run(503);
  s.status=0; await s.run(503);
  s.status=200;
  assert.deepEqual(JSON.parse(await s.run(200)),{text:'¿Qué ha cambiado?'});
  assert.equal(s.reservations,8);
  assert.equal(s.calls,3);
  assert.deepEqual(s.rpc,['lectorlab_tutor_access',undefined]);
  assert.ok(!s.model.url.includes(s.env.GEMINI_API_KEY));
  assert.equal(s.model.headers['x-goog-api-key'],s.env.GEMINI_API_KEY);
  assert.match(s.model.payload.systemInstruction.parts[0].text,/Práctica adicional/);
});
