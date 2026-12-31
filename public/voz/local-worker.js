// Spanish only. Single-threaded SIMD, no cross-origin isolation required.
// TinyASR web ABI, adapted for LectorLab. See NOTICE.txt.
let api, modelHandle, session, fixed=[], pending=[], last='', prefix='', samples=0, quiet=0;
const sizes={engine:885977,es1:16100921,es2:16100920,vad:1936861};
const total=Object.values(sizes).reduce((a,b)=>a+b,0);
let loaded=0, notified=-1, downloading=false;
function progress(n){
  loaded+=n;
  const pct=Math.min(100,Math.floor(loaded*100/total));
  if(downloading && pct!==notified){
    notified=pct;
    postMessage({type:'progress',pct});
  }
}
let assets={};
async function bytes(name) {
  // Safari private sessions may have no working Cache Storage in a worker.
  // Keep the compressed model (never the microphone stream) in the page too.
  if(assets[name]?.size===sizes[name]){
    const data=await assets[name].arrayBuffer();
    progress(data.byteLength);
    return data;
  }
  const url='/voz/es-v1/'+name+'.bin';
  let cache;
  try {cache=await caches.open('lector-voice-es-v1')}catch{}
  const saved=await cache?.match(url).catch(()=>null);
  if(saved){
    const data=await saved.arrayBuffer();
    if(data.byteLength===sizes[name]){
      progress(data.byteLength);
      if(self.postMessage)postMessage({type:'asset',name,file:new Blob([data])});
      return data;
    }
    await cache.delete(url).catch(()=>{});
  }
  downloading=true;
  const response=await fetch(url,{credentials:'same-origin',redirect:'error'});
  if(!response.ok || response.headers.get('content-type')?.includes('text/html'))throw Error('asset');
  const data=new Uint8Array(sizes[name]);
  let pos=0;
  if(response.body?.getReader){
    const reader=response.body.getReader();
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      data.set(value,pos);pos+=value.length;progress(value.length);
    }
  }else{
    const b=await response.arrayBuffer();
    data.set(new Uint8Array(b));pos=b.byteLength;progress(pos);
  }
  if(pos!==sizes[name])throw Error('incomplete');
  const file=new Blob([data]);
  if(self.postMessage)postMessage({type:'asset',name,file});
  if(cache)await cache.put(url,new Response(file)).catch(()=>{});
  return data.buffer;
}
async function unpack(parts){
  const stream=new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
function put(data){
  const addr=api.tinyasr_alloc(data.length);
  new Uint8Array(api.memory.buffer,addr,data.length).set(data);
  return addr;
}
function decode(ptr){
  if(!ptr)return [];
  const bytes=new Uint8Array(api.memory.buffer);
  const end=bytes.indexOf(0,ptr);
  if(end<0)throw Error('output');
  return JSON.parse(new TextDecoder().decode(bytes.subarray(ptr,end)));
}
async function init(){
  const binary=await bytes('engine');
  if(!WebAssembly.validate(binary))throw Error('wasm');
  const {instance}=await WebAssembly.instantiate(binary,{env:{now:()=>performance.now()/1000}});
  api=instance.exports;
  const model=await unpack(await Promise.all([bytes('es1'),bytes('es2')]));
  const vad=await unpack([await bytes('vad')]);
  const m=put(model), v=put(vad), err=api.tinyasr_alloc(512);
  const ptr=api.tinyasr_load(m,model.length,v,vad.length,err,512);
  api.tinyasr_dealloc(m,model.length); api.tinyasr_dealloc(v,vad.length);
  if(!ptr)throw Error('model');
  modelHandle=ptr;
  api.tinyasr_dealloc(err,512);
  openSegment();
  postMessage({type:'ready'});
}
function openSegment(){
  samples=quiet=0;
  fixed=[]; pending=[];
  const err=api.tinyasr_alloc(512);
  const es=put(new Uint8Array([101,115,0]));
  session=api.tinyasr_session_new(modelHandle,es,api.tinyasr_clock(),1,0,err,512);
  api.tinyasr_dealloc(es,3); api.tinyasr_dealloc(err,512);
  if(!session)throw Error('session');
}
function emit(events,done=false){
  for(const event of events){
    if(event.type==='partial') pending=event.open.concat(event.tail);
    if(event.type==='replace'){fixed=event.words;pending=[]}
    if(event.type==='commit'){fixed.push(...event.words);pending=[]}
  }
  if(!done && !events.length)return;
  const part=fixed.concat(pending).map((w,i)=>(i&&!w.join?' ':'')+w.text).join('').trim();
  const text=[prefix,part].filter(Boolean).join(' ')||last;
  if(done||text!==last)postMessage({type:done?'done':'partial',text});
  last=text;
}
self.onmessage=async({data})=>{
  try{
    if(data.type==='warm'){
      assets=data.assets||{};
      // Fetch only the compressed public files. Do not initialize a recognizer.
      await bytes('engine');
      await Promise.all([bytes('es1'),bytes('es2')]);
      await bytes('vad');
      postMessage({type:'warmed'});
      return;
    }
    if(data==='init'||data.type==='init'){
      assets=data.assets||{};
      return await init();
    }
    if(data==='end'){
      emit(decode(api.tinyasr_session_finish(session)),true);
      api.tinyasr_session_free(session);
      return;
    }
    const p=api.tinyasr_alloc(data.byteLength);
    new Float32Array(api.memory.buffer,p,data.length).set(data);
    emit(decode(api.tinyasr_session_push(session,p,data.length)));
    api.tinyasr_dealloc(p,data.byteLength);
    samples+=data.length;
    // Rotate only at a natural boundary, never cut off a word to meet a timer.
    if(samples>=16000*45){
      quiet=(!pending.length && !data.some(x=>Math.abs(x)>.012))?quiet+data.length:0;
      if(quiet>=16000){
        emit(decode(api.tinyasr_session_finish(session)));
        api.tinyasr_session_free(session);
        prefix=last;
        openSegment();
      }
    }
  }catch{postMessage({type:'failure'})}
};
