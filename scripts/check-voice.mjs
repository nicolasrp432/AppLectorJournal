// Run from the repository root after prepare-voice.mjs. No microphone or network.
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
const root = (process.argv[2] || 'public') + '/voz/';
const source = await readFile(root+'local-worker.js','utf8');
const out=[], self={};
const sources=['engine','es1','es2','vad'].map(x=>'/voz/es-v1/'+x+'.bin');
runInNewContext(source, {
 self, WebAssembly, performance, TextDecoder, Blob, Response, DecompressionStream,
 postMessage:m=>{if(m.type!=='progress')out.push(m)},
 fetch:async url=>{
   assert.ok(sources.includes(url));
   return new Response(await readFile(root+url.slice(5)));
 }
});
await self.onmessage({data:'init'});
assert.equal(out.shift().type,'ready');
for(let i=0;i<30;i++)await self.onmessage({data:new Float32Array(640)});
await self.onmessage({data:'end'});
assert.equal(out.length,1);
assert.equal(out[0].type,'done');
assert.equal(out[0].text,'');
for(const rate of [44100,48000]){
 let Capture;
 const blocks=[];
 runInNewContext(await readFile(root+'capture.js','utf8'),{
  registerProcessor:(id,C)=>{Capture=C}, sampleRate:rate,
  AudioWorkletProcessor:class{port={postMessage:b=>blocks.push(b)}}
 });
 const mic=new Capture();
 const pcm=new Float32Array(rate);
 for(let i=0;i<rate;i+=128)mic.process([[pcm.subarray(i,i+128)]]);
 mic.port.onmessage();
 assert.equal(blocks.pop(),'end');
 assert.equal(blocks.reduce((sum,b)=>sum+b.length,0),16000);
}
console.log('TinyASR · sesión en español, silencio y remuestreo correctos');

const assets={};
async function startSession(offline, warm=false){
  const messages=[];
  const postMessage=m=>{
    if(m.type==='asset')assets[m.name]=m.file;
    else if(m.type!=='progress')messages.push(m.type);
  };
  const host={postMessage};
  runInNewContext(source,{self:host,WebAssembly,performance,TextDecoder,Blob,Response,DecompressionStream,postMessage,
    fetch:async url=>{
      if(offline)throw Error('Unexpected second download');
      assert.ok(sources.includes(url));
      return new Response(await readFile(root+url.slice(5)));
    }
  });
  await host.onmessage({data:{type:warm?'warm':'init',assets}});
  assert.deepEqual(messages,[warm?'warmed':'ready']);
}
await startSession(false,true);
assert.deepEqual(Object.keys(assets).sort(),['engine','es1','es2','vad']);
await startSession(true);
console.log('Segundo dictado sin otra descarga ni Cache Storage');

// Exercise multiple recognizer segments without sending or storing speech.
// The optional fixture is mono Float32 raw PCM at 16 kHz, supplied locally.
if(process.env.VOICE_TEST_PCM){
 const raw=await readFile(process.env.VOICE_TEST_PCM);
 const pcm=new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4);
 const silence=new Float32Array(640);
 const deliver=data=>self.onmessage({data});
 const log=[];
 const sandbox={self,WebAssembly,performance,TextDecoder,Blob,Response,DecompressionStream,postMessage:m=>log.push(m)};
 runInNewContext(source,sandbox);
 await deliver({type:'init',assets});
 assert.equal(log.shift().type,'ready');
 let prior='',frames=0;
 for(let pass=0;pass<3;pass++){
   const before=log.length;
   for(let i=0;i<pcm.length;i+=640){await deliver(pcm.slice(i,i+640));frames++}
   assert.ok(log.slice(before).some(m=>m.type==='partial'&&m.text.length>prior.length));
   if(pass<2)for(let i=0;i<46*25;i++){await deliver(silence);frames++}
   const latest=log.at(-1).text;
   assert.ok(latest.startsWith(prior));
   if(pass<2)prior=latest;
 }
 await deliver('end');
 assert.ok(frames>90*25);
 assert.equal(log.at(-1).type,'done');
 assert.ok(log.at(-1).text.startsWith(prior));
 assert.equal(log.filter(m=>m.type==='failure').length,0);
 console.log('Dictado continuo, silencios largos y texto parcial correctos');
}
