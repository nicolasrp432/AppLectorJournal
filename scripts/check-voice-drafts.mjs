// Run with node scripts/check-voice-drafts.mjs. No microphone or credentials.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
const js=await readFile(new URL('../lib/localVoice.js',import.meta.url),'utf8')
  .catch(()=>readFile(new URL('../public/alumno/local-voice.js',import.meta.url),'utf8'));
const records=new Map();
const localStorage={
  get length(){return records.size},
  key:i=>[...records.keys()][i],getItem:k=>records.get(k)??null,
  setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)
};
const box={localStorage,setTimeout,clearTimeout};
const start=js.indexOf('function voiceField('),end=js.indexOf('function openVoiceSheet(');
assert.ok(start>0&&end>start);
runInNewContext(js.slice(start,end),box);
const open=(user='reader',book='a',report=()=>{})=>box.voiceJournal(user,book,'app',null,report);
function recover(j){return new Promise(resolve=>j.read((text,ms)=>resolve({text,ms})))}
const first=open();
await recover(first);
first.save('Lee',1400);first.save('Leer con calma.',2120);first.end();
assert.deepEqual(await recover(open()),{text:'Leer con calma.',ms:2120});
assert.equal((await recover(open('other'))).text,'');
assert.equal((await recover(open('reader','b'))).text,'');
let notice='';
const resumed=open(),other=open('reader','a',m=>{notice=m});
await recover(resumed);await recover(other);
resumed.save('Corregido.',3000);
other.save('Texto antiguo',3100);
assert.match(notice,/otra pestaña/);
assert.equal((await recover(open())).text,'Corregido.');
resumed.clear();
assert.equal((await recover(open())).text,'');
const expired=open();await recover(expired);expired.save('Texto de prueba',1300);
for(const [k,v] of records)records.set(k,JSON.stringify({...JSON.parse(v),at:Date.now()-8*86400000}));
assert.equal((await recover(open())).text,'');
assert.equal(records.size,0);
const relay=req=>Promise.resolve(box.classroomDraft('reader',req));
const sheet=()=>box.voiceJournal('reader','a','academy',relay,()=>{});
const linked=sheet();await recover(linked);linked.save('Academia',5120);
assert.equal((await recover(open())).text,'');
assert.equal((await recover(sheet())).text,'Academia');
localStorage.setItem=()=>{throw Error('quota')};
const blocked=open('reader','a',m=>{notice=m});
await recover(blocked);blocked.save('No cabe',800);
assert.match(notice,/No se pudo guardar/);
console.log('Recuperación, reloj, aislamiento, conflictos, caducidad, aula y cuota OK');
