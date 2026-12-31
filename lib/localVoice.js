// TinyASR pilot for the web. Keep raw samples in memory, never submit a form.
function supportsLocalVoice(){
  return typeof window!=='undefined' && window.isSecureContext &&
    !!window.navigator.mediaDevices?.getUserMedia && !!window.AudioContext &&
    !!window.AudioWorkletNode && !!window.Worker && !!window.WebAssembly &&
    !!window.DecompressionStream;
}

function localVoice(update){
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
      await Promise.all([context.resume(),context.audioWorklet.addModule('/voz/capture.js')]);
      if(closed)return;
      worker=new Worker('/voz/local-worker.js');
      worker.onerror=fail;
      const key=Symbol.for('lectorlab.tinyasr.es-v1');
      const assets=window[key] ||= Object.create(null);
      worker.onmessage=({data})=>{
        if(closed)return;
        if(data.type==='asset'){
          if(['engine','vad','es1','es2'].includes(data.name)&&data.file instanceof Blob)assets[data.name]=data.file;
          return;
        }
        if(data.type==='progress')signal('starting',data.pct<100?'Descargando el modelo · '+data.pct+' %':'Activando el dictado…');
        else if(data.type==='ready')void listen();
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

export {supportsLocalVoice,localVoice};
