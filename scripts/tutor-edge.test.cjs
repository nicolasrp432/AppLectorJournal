/* global __dirname */
// Prueba el código Deno directamente desde los fuentes. Solo se simulan las
// fronteras de red con Supabase y Cloudflare. No requiere claves ni genera consumo.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function runtime(entry = 'ai-chat') {
  let handler;
  const modules = {};
  const env = {
    SUPABASE_URL: 'https://test.invalid', SUPABASE_ANON_KEY: 'public-test',
    CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32), CLOUDFLARE_AI_TOKEN: 'private-test', ALLOWED_ORIGINS: 'https://app.invalid',
  };
  const state = {quota:'ok', calls:0, reservations:0, logs:[], status:200, env, finish:'stop', reply:'¿Qué ha cambiado?'};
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
    from: table => ({
      select: () => ({eq: () => ({maybeSingle: async () => ({data:state.memory ?? null})})}),
      update: values => ({eq: (_column, id) => ({select: async () => {
        state.saved = [table, id, values];
        return {data:[{id}]};
      }})}),
    }),
    storage: {from: bucket => ({
      upload: async (file, bytes, opts) => {
        state.upload = {bucket, file, text:new TextDecoder().decode(bytes), ...opts};
        return {error:state.full ? {message:'storage'} : null};
      },
      createSignedUrl: async file => ({data:{signedUrl:'https://test.invalid/firmada/' + file}}),
    })},
  });
  const provider = async (url, opts) => {
    state.calls++;
    state.model = {url, headers:opts.headers, payload:JSON.parse(opts.body)};
    if (!state.status) throw Error(env.CLOUDFLARE_AI_TOKEN);
    if (state.status !== 200) return Response.json({error:env.CLOUDFLARE_AI_TOKEN},{status:state.status});
    if (url.includes('/ai/run/')) return Response.json({result:{image:'aW1hZ2Vu'},success:true});
    return Response.json({choices:[{finish_reason:state.finish,message:{
      content:state.reply, reasoning_content:'interno',
    }}]});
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
      const shared = /^\.(?:\.\/_shared)?\/(ai|guard|serve|tasks)\.ts$/.exec(specifier);
      if (shared) return modules[shared[1]] ??= load('_shared/'+shared[1]+'.ts');
      if (specifier === './tutor.ts') return load('ai-chat/tutor.ts');
      throw Error('Importación inesperada');
    }
    new Function('require','exports','fetch','Deno','console',js)(resolve,exports,provider,{env:{get:k=>env[k]}},{warn:(...args)=>state.logs.push(args.join(' '))});
    return exports;
  }
  load(entry+'/index.ts');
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
  delete s.env.CLOUDFLARE_AI_TOKEN;
  await s.run(503);
  assert.equal(s.reservations,0);
  assert.equal(s.calls,0);
});

test('la cuota falla de forma segura, sin filtrar errores del proveedor ni volver a cobrar',async()=>{
  const s=runtime();
  s.quota='denied'; await s.run(402);
  s.quota='day'; assert.match(await s.run(429),/diario/);
  s.quota='global'; assert.match(await s.run(429),/cupo común/);
  s.quota=true; await s.run(503);
  s.quota='hour'; await s.run(429);
  s.quota=null; await s.run(503);
  assert.equal(s.calls,0);
  s.quota='ok';
  s.status=500; await s.run(503);
  s.status=0; await s.run(503);
  s.status=200;
  assert.deepEqual(JSON.parse(await s.run(200)),{text:'¿Qué ha cambiado?'});
  assert.equal(s.reservations,9);
  assert.equal(s.calls,3);
  assert.deepEqual(s.rpc,['lectorlab_tutor_access',undefined]);
  assert.equal(s.model.url,`https://api.cloudflare.com/client/v4/accounts/${'a'.repeat(32)}/ai/v1/chat/completions`);
  assert.equal(s.model.headers.Authorization,'Bearer private-test');
  assert.equal(s.model.payload.model,'@cf/google/gemma-4-26b-a4b-it');
  assert.deepEqual(s.model.payload.chat_template_kwargs,{enable_thinking:false});
  assert.match(s.model.payload.messages[0].content,/Práctica adicional/);
  assert.ok(!s.logs.join().includes('private-test'));
  s.finish='length'; await s.run(502);
});

const questions = n => ({questions:Array.from({length:n},(_,i)=>({q:'¿Pregunta '+i+'?',opts:['uno','dos','tres','cuatro'],correct:0}))});
const cases = {
  'ai-questions': [{text:'Un texto',count:2}, questions(2), questions(1)],
  'ai-analyze-reading': [{text:'Un texto'}, {difficulty:'medio',explanation:'Frases largas',suggestedWpm:300}, {difficulty:'?'}],
  'ai-flashcards': [{text:'Un texto'}, {flashcards:[{front:'a',back:'b',hint:'c'}]}, {flashcards:[]}],
  'ai-loci-split': [{topic:'Historia',theme:'casa',rooms:['Sala']}, {concepts:[{room:'Sala',concept:'a',story:'b'}]}, {concepts:[]}],
};
for (const [fn, [input, good, bad]] of Object.entries(cases)) {
  test(fn+' reserva cupo, valida el JSON y no reintenta', async () => {
    const s=runtime(fn), body=JSON.stringify(input);
    await s.run(401,{token:null,body});
    await s.run(400,{body:'{}'});
    assert.equal(s.reservations,0);
    for (const quota of ['hour','reader','global']) { s.quota=quota; await s.run(429,{body}); }
    s.quota=null; await s.run(503,{body});
    assert.equal(s.calls,0);
    s.quota='ok'; s.reply='```json\n'+JSON.stringify(good)+'\n```';
    assert.deepEqual(JSON.parse(await s.run(200,{body})),good);
    assert.deepEqual(s.rpc,['lectorapp_ai_access',{p_fn:fn}]);
    assert.equal(s.model.payload.response_format.json_schema.name,'respuesta');
    s.reply=JSON.stringify(bad); await s.run(502,{body});
    s.reply='sin formato'; await s.run(502,{body});
    s.status=429; await s.run(503,{body});
    assert.equal(s.calls,4);
  });
}

test('los textos largos se recortan o se rechazan antes de gastar cupo', async () => {
  const text='palabra '.repeat(3000);
  const cards=runtime('ai-flashcards');
  await cards.run(413,{body:JSON.stringify({text})});
  assert.equal(cards.reservations,0);
  const analysis=runtime('ai-analyze-reading');
  analysis.reply=JSON.stringify(cases['ai-analyze-reading'][1]);
  await analysis.run(200,{body:JSON.stringify({text})});
  assert.ok(analysis.model.payload.messages[1].content.length<9000);
});

test('cada imagen es de una escena propia, usa una sola llamada y queda en privado', async () => {
  const s=runtime('ai-loci-images');
  const memoryId='00000000-0000-4000-8000-0000000000b1';
  const body=JSON.stringify({memoryId});
  await s.run(400,{body:JSON.stringify({memoryId:'../otra'})});
  // RLS no devuelve la fila de otra cuenta: ni cupo ni imagen.
  await s.run(404,{body});
  assert.equal(s.reservations,0);
  s.memory={user_id:'reader',room:'Sala',item:'reloj',story:''};
  s.quota='global'; await s.run(429,{body}); assert.equal(s.calls,0);
  s.quota='ok';
  assert.deepEqual(JSON.parse(await s.run(200,{body})),{url:`https://test.invalid/firmada/reader/${memoryId}.jpg`});
  assert.equal(s.calls,1);
  assert.match(s.model.url,/ai\/run\/@cf\/black-forest-labs\/flux-1-schnell$/);
  assert.match(s.model.payload.prompt,/sala, featuring reloj/);
  assert.deepEqual(s.upload,{bucket:'loci',file:`reader/${memoryId}.jpg`,text:'imagen',contentType:'image/jpeg',upsert:true});
  assert.deepEqual(s.saved,['loci_memories',memoryId,{image_url:`reader/${memoryId}.jpg`}]);
  s.saved=undefined; s.full=true;
  await s.run(500,{body});
  assert.equal(s.saved,undefined);
});

test('la comparación usa las mismas tareas que las funciones', () => {
  const {samples}=require('./compare-ai.cjs');
  assert.equal(samples().length,20);
});
