// Spanish only. Single-threaded SIMD, no cross-origin isolation required.
// TinyASR web ABI, adapted for LectorLab. See NOTICE.txt.
let api, session, fixed=[], pending=[], last='';
async function bytes(name) {
  const url='/voz/es-v1/'+name+'.bin';
  let cache;
  try {cache=await caches.open('lector-voice-es-v1')}catch{}
  const saved=await cache?.match(url).catch(()=>null);
  const response=saved || await fetch(url,{credentials:'omit'});
  if(!response.ok || response.headers.get('content-type')?.includes('text/html')) throw Error('asset');
  if(!saved && cache) await cache.put(url,response.clone()).catch(()=>{});
  return response.arrayBuffer();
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
  const {instance}=await WebAssembly.instantiate(await bytes('engine'),{env:{now:()=>performance.now()/1000}});
  api=instance.exports;
  const model=await unpack(await Promise.all([bytes('es1'),bytes('es2')]));
  const vad=await unpack([await bytes('vad')]);
  const m=put(model), v=put(vad), err=api.tinyasr_alloc(512);
  const ptr=api.tinyasr_load(m,model.length,v,vad.length,err,512);
  api.tinyasr_dealloc(m,model.length); api.tinyasr_dealloc(v,vad.length);
  if(!ptr)throw Error('model');
  const es=put(new Uint8Array([101,115,0]));
  session=api.tinyasr_session_new(ptr,es,api.tinyasr_clock(),1,0,err,512);
  api.tinyasr_dealloc(es,3); api.tinyasr_dealloc(err,512);
  if(!session)throw Error('session');
  postMessage({type:'ready'});
}
function emit(events,done=false){
  for(const event of events){
    if(event.type==='partial') pending=event.open.concat(event.tail);
    if(event.type==='replace'){fixed=event.words;pending=[]}
    if(event.type==='commit'){fixed.push(...event.words);pending=[]}
  }
  if(!done && !events.length)return;
  const text=fixed.concat(done?[]:pending).map((w,i)=>(i&&!w.join?' ':'')+w.text).join('').trim();
  if(done||text!==last)postMessage({type:done?'done':'partial',text});
  last=text;
}
self.onmessage=async({data})=>{
  try{
    if(data==='init')return await init();
    if(data==='end'){
      emit(decode(api.tinyasr_session_finish(session)),true);
      api.tinyasr_session_free(session);
      return;
    }
    const p=api.tinyasr_alloc(data.byteLength);
    new Float32Array(api.memory.buffer,p,data.length).set(data);
    emit(decode(api.tinyasr_session_push(session,p,data.length)));
    api.tinyasr_dealloc(p,data.byteLength);
  }catch{postMessage({type:'failure'})}
};
