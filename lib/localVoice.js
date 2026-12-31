// TinyASR for the web. Keep raw samples in memory, never submit a form.
function supportsLocalVoice(){
  return typeof window!=='undefined' && window.isSecureContext &&
    !!window.navigator.mediaDevices?.getUserMedia && !!window.AudioContext &&
    !!window.AudioWorkletNode && !!window.Worker && !!window.WebAssembly &&
    !!window.DecompressionStream;
}

// This cache contains only the four public model files, never a microphone stream.
const voiceSizes={engine:885977,es1:16100921,es2:16100920,vad:1936861};
const assetKey=Symbol.for('lectorlab.tinyasr.es-v1');
const files=()=>window[assetKey] ||= Object.create(null);
const valid=(name,b)=>Object.prototype.hasOwnProperty.call(voiceSizes,name)&&b instanceof Blob&&b.size===voiceSizes[name];
const ready=()=>Object.keys(voiceSizes).every(k=>valid(k,files()[k]));
const loaderKey=Symbol.for('lectorlab.tinyasr.warm-v1');
const loadState=()=>window[loaderKey] ||= {watchers:new Set(),percent:0};
function localFiles(){
  return new Promise((resolve,reject)=>{
    const loader=new Worker('/voz/local-worker.js');
    function end(ok){
      clearTimeout(timer);
      loader.terminate();
      if(ok&&ready())resolve(files());
      else reject(Error('voice assets'));
    }
    const timer=setTimeout(()=>end(false),80000);
    loader.onerror=()=>end(false);
    loader.onmessage=({data})=>{
      if(data.type==='asset'&&valid(data.name,data.file))files()[data.name]=data.file;
      if(data.type==='progress'){
        loadState().percent=data.pct;
        loadState().watchers.forEach(f=>f(data.pct));
      }
      if(data.type==='warmed'||data.type==='failure')end(data.type==='warmed');
    };
    loader.postMessage({type:'warm',assets:files()});
  });
}
function prepareVoice(){
  if(ready())return Promise.resolve(files());
  const shared=loadState();
  if(!shared.preparing){
    shared.percent=0;
    shared.preparing=(async()=>{
      // A linked classroom may reuse the LectorApp download over its authenticated port.
      const share=window.lectorAccount?.voiceFiles;
      if(share){
        try{
          const bundle=await share();
          for(const k of Object.keys(voiceSizes))if(valid(k,bundle?.[k]))files()[k]=bundle[k];
          if(ready())return files();
        }catch{/* An older host may not know this operation. */}
      }
      return localFiles();
    })().finally(()=>{shared.preparing=null});
  }
  return shared.preparing;
}
function scheduleVoice(){
  if(!supportsLocalVoice()||document.hidden||navigator.onLine===false)return;
  const shared=loadState();
  if(shared.scheduled||shared.preparing||ready())return;
  const network=navigator.connection;
  if(network?.saveData||/2g/.test(network?.effectiveType||''))return;
  shared.scheduled=setTimeout(()=>{
    shared.scheduled=null;
    if(!document.hidden)void prepareVoice().catch(()=>{});
  },1100);
}
function usedVoice(){
  try{return sessionStorage.getItem('ll:dictated:es-v1')==='yes'}catch{return false}
}

function localVoice(update){
  const {watchers}=loadState();
  const progress=p=>{if(!closed)signal('starting',p<100?'Preparando dictado · '+p+' %':'Activando el dictado…')};
  let worker, stream, context, mic, input, timer, tick, since, level=0;
  const listening=()=>{
    const seconds=Math.min(90,Math.floor((performance.now()-since)/1000));
    const remaining=90-seconds;
    const clock=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    signal('listening',remaining<=10?'Quedan '+remaining+' s':(seconds>=5&&!draft&&level<.004?'Acércate al micrófono':'Escuchando…')+' · '+clock);
    level=0;
  };
  let state='idle', draft='', closed=false;
  const signal=(phase,message='')=>{state=phase;update(phase,draft,message)};
  const stopTracks=()=>stream?.getTracks().forEach(t=>{t.onended=null;t.stop()});
  function release(){
    stopTracks();
    mic?.disconnect();
    input?.disconnect();
    if(context && context.state!=='closed')void context.close().catch(()=>{});
    context=null;
  }
  function cancel(){
    if(closed)return;
    closed=true;
    watchers.delete(progress);
    clearTimeout(timer);clearInterval(tick);
    worker?.terminate();
    release();
    document.removeEventListener('visibilitychange',hidden);
    window.removeEventListener('pagehide',interrupt);
  }
  function finish(message){
    if(closed)return;
    cancel();
    signal('idle',message);
  }
  function interrupt(){finish('Dictado interrumpido. Revisa lo que se pudo recuperar.')}
  function hidden(){if(document.hidden)interrupt()}
  function fail(){finish('Dictado local no disponible. Puedes usar el teclado o elegir el navegador.')}
  function stop(){
    if(closed || state!=='listening')return;
    clearTimeout(timer);clearInterval(tick);
    signal('stopping','Terminando…');
    timer=setTimeout(interrupt,15000);
    mic.port.postMessage('flush');
    stopTracks();
  }
  async function listen(){
    if(closed)return;
    try{
      signal('starting','Permite el acceso al micrófono.');
      const opened=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true}});
      if(closed){opened.getTracks().forEach(t=>t.stop());return}
      stream=opened;
      stream.getAudioTracks()[0].onended=interrupt;
      await context.resume();
      if(closed)return;
      if(context.sampleRate<16000)throw Error('sample rate');
      input=context.createMediaStreamSource(stream);
      mic=new AudioWorkletNode(context,'reader-mic');
      mic.onprocessorerror=interrupt;
      mic.port.onmessage=({data})=>{
        if(closed)return;
        if(data==='end'){release();worker.postMessage('end')}
        else {
          for(let i=0;i<data.length;i+=8)level=Math.max(level,Math.abs(data[i]));
          worker.postMessage(data,[data.buffer]);
        }
      };
      // The processor leaves its output silent.
      input.connect(mic).connect(context.destination);
      clearTimeout(timer);
      timer=setTimeout(stop,90000);
      try{sessionStorage.setItem('ll:dictated:es-v1','yes')}catch{}
      since=performance.now();
      listening();
      tick=setInterval(listening,1000);
      context.onstatechange=()=>{
        if(!closed&&state==='listening'&&context?.state==='interrupted')interrupt();
      };
    }catch(e){
      if(e.name==='NotAllowedError')finish('Permite el micrófono en los ajustes de este sitio en Safari o en tu navegador.');
      else if(e.name==='NotFoundError'||e.name==='NotReadableError')finish('No se puede usar el micrófono. Comprueba si otra app lo está usando.');
      else fail();
    }
  }
  async function start(){
    if(state!=='idle'||closed)return;
    try{
      signal('starting','Preparando el dictado local…');
      document.addEventListener('visibilitychange',hidden);
      window.addEventListener('pagehide',interrupt);
      timer=setTimeout(fail,90000);
      context=new AudioContext();
      watchers.add(progress);
      if(loadState().percent>0&&loadState().preparing)progress(loadState().percent);
      const [, , assets]=await Promise.all([context.resume(),context.audioWorklet.addModule('/voz/capture.js'),prepareVoice()]);
      watchers.delete(progress);
      if(closed)return;
      worker=new Worker('/voz/local-worker.js');
      worker.onerror=fail;
      worker.onmessage=({data})=>{
        if(closed)return;
        if(data.type==='ready')void listen();
        else if(data.type==='partial'){draft=data.text;if(state==='listening')listening();else signal(state,'Terminando…')}
        else if(data.type==='done'){
          draft=data.text;
          finish(draft?'':'No se detectó voz. Inténtalo otra vez.');
        }else fail();
      };
      worker.postMessage({type:'init',assets});
    }catch{fail()}
  }
  return {start,stop,cancel};
}

export {supportsLocalVoice,localVoice,prepareVoice,scheduleVoice,usedVoice};
