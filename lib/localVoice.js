// TinyASR pilot for the web. Keep raw samples in memory, never submit a form.
function supportsLocalVoice(){
  return typeof window!=='undefined' && window.isSecureContext &&
    !!window.navigator.mediaDevices?.getUserMedia && !!window.AudioContext &&
    !!window.AudioWorkletNode && !!window.Worker && !!window.WebAssembly &&
    !!window.DecompressionStream;
}

function localVoice(update){
  let worker, stream, context, mic, input, timer;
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
    clearTimeout(timer);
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
    clearTimeout(timer);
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
        else worker.postMessage(data,[data.buffer]);
      };
      // The processor leaves its output silent.
      input.connect(mic).connect(context.destination);
      clearTimeout(timer);
      timer=setTimeout(stop,90000);
      signal('listening','Escuchando…');
    }catch(e){
      if(e.name==='NotAllowedError')finish('Permite el micrófono o usa el teclado.');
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
      worker.onmessage=({data})=>{
        if(closed)return;
        if(data.type==='ready')void listen();
        else if(data.type==='partial'){draft=data.text;signal(state,state==='stopping'?'Terminando…':'Escuchando…')}
        else if(data.type==='done'){
          draft=data.text;
          finish(draft?'':'No se detectó voz. Inténtalo otra vez.');
        }else fail();
      };
      worker.postMessage('init');
    }catch{fail()}
  }
  return {start,stop,cancel};
}

export {supportsLocalVoice,localVoice};
