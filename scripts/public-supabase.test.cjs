const { Buffer } = require('node:buffer');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {publicConfig,verifyBundle} = require('./public-supabase.cjs');
const url = 'https://reader.example';
const key = 'sb_publishable_test';
const env = { EXPO_PUBLIC_SUPABASE_URL:url, EXPO_PUBLIC_SUPABASE_ANON_KEY:key };
const jwt = role=>'eyJhbGciOiJIUzI1NiJ9.'+Buffer.from(JSON.stringify({role})).toString('base64url')+'.test';

test('admite publishable y la antigua clave anon',()=>{
  assert.equal(publicConfig(env).key,key);
  const old = jwt('anon');
  assert.equal(publicConfig({...env,EXPO_PUBLIC_SUPABASE_ANON_KEY:old}).key,old);
});
test('rechaza claves privilegiadas y evita imprimir valores',()=>{
  for (const bad of [jwt('service_role'),'sb_secret_'+'X'.repeat(22),'invalid']) {
    assert.throws(()=>publicConfig({...env,EXPO_PUBLIC_SUPABASE_ANON_KEY:bad}),
      err=>err.message.includes('publishable')&&!err.message.includes(bad));
  }
});
test('conserva el modo local y detecta configuración parcial',()=>{
  assert.equal(publicConfig({}),null);
  for (const wrong of ['',url+'/private','http://reader.example','https://user:pass@reader.example']) {
    assert.throws(()=>publicConfig({...env,EXPO_PUBLIC_SUPABASE_URL:wrong}));
  }
});
test('verifica la exportación, incluso en directorios anidados',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lectorapp-export-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  fs.mkdirSync(path.join(dir,'assets'));
  const file=path.join(dir,'assets','app.js');
  fs.writeFileSync(file,url);
  assert.throws(()=>verifyBundle(dir,env),/no coincide/);
  fs.writeFileSync(file,url+' '+key);
  verifyBundle(dir,env);
  fs.writeFileSync(path.join(dir,'index.html'),'sb_secret_'+'X'.repeat(22));
  assert.throws(()=>verifyBundle(dir,env),/clave privada/);
});
