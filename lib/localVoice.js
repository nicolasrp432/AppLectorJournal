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
    const loader=new Worker('/voz/local-worker.js?live=2');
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

function localVoice(update, meter=()=>{}){
  const {watchers}=loadState();
  const progress=p=>{if(!closed)signal('starting',p<100?'Preparando dictado · '+p+' %':'Activando el dictado…')};
  let worker, stream, context, mic, input, timer, tick, since, level=0, peak=0, meterAt=0;
  const listening=()=>{
    const seconds=Math.floor((performance.now()-since)/1000);
    signal('listening',seconds>=5&&!draft&&level<.004?'Acércate al micrófono':'Escuchando…');
    level=0;
  };
  let state='idle', draft='', closed=false;
  const signal=(phase,message='')=>{state=phase;update(phase,draft,message)};
  const stopTracks=()=>stream?.getTracks().forEach(t=>{t.onended=t.onmute=null;t.stop()});
  function release(){
    if(context)context.onstatechange=null;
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
  function interrupt(){
    if(closed)return;
    // On iOS the worklet may already be suspended. Drain the frames handed to
    // the worker and keep the latest hypothesis if Safari freezes this page.
    if(state==='listening'){
      clearInterval(tick);
      signal('stopping','Haciendo una pausa…');
      if(mic)mic.port.onmessage=null;
      release();
      worker.postMessage('end');
      timer=setTimeout(()=>finish('Se pausó el dictado. Revisa las últimas palabras.'),12000);
    }else if(state==='starting')finish('Dictado en pausa.');
  }
  function hidden(){if(document.hidden)interrupt()}
  function fail(){finish('Dictado local no disponible. Puedes usar el teclado o elegir el navegador.')}
  function stop(){
    if(closed || state!=='listening')return;
    clearTimeout(timer);clearInterval(tick);
    signal('stopping','Terminando…');
    timer=setTimeout(()=>finish('Revisa las últimas palabras antes de continuar.'),30000);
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
      const track=stream.getAudioTracks()[0];
      track.onended=interrupt;
      track.onmute=()=>{if(state==='listening')interrupt()};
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
          for(let i=0;i<data.length;i+=8)peak=Math.max(peak,Math.abs(data[i]));
          level=Math.max(level,peak);
          const now=performance.now();
          if(now-meterAt>75){meterAt=now;meter(Math.min(1,Math.sqrt(peak)*1.6));peak=0}
          worker.postMessage(data,[data.buffer]);
        }
      };
      // The processor leaves its output silent.
      input.connect(mic).connect(context.destination);
      clearTimeout(timer);

      try{sessionStorage.setItem('ll:dictated:es-v1','yes')}catch{}
      since=performance.now();
      listening();
      tick=setInterval(listening,1000);
      context.onstatechange=()=>{
        if(!closed&&state==='listening'&&['interrupted','suspended'].includes(context?.state))interrupt();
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
      timer=setTimeout(fail,120000); // Setup only. No timer during speech.
      context=new AudioContext();
      watchers.add(progress);
      if(loadState().percent>0&&loadState().preparing)progress(loadState().percent);
      const [, , assets]=await Promise.all([context.resume(),context.audioWorklet.addModule('/voz/capture.js'),prepareVoice()]);
      watchers.delete(progress);
      if(closed)return;
      worker=new Worker('/voz/local-worker.js?live=2');
      worker.onerror=fail;
      worker.onmessage=({data})=>{
        if(closed)return;
        if(data.type==='ready')void listen();
        else if(data.type==='partial'){
          if(data.text)draft=data.text;
          signal(state,state==='listening'?'Escuchando…':'Terminando…');
        }
        else if(data.type==='done'){
          draft=data.text||draft;
          finish(draft?'':'No se detectó voz. Inténtalo otra vez.');
        }else fail();
      };
      worker.postMessage({type:'init',assets});
    }catch{fail()}
  }
  return {start,stop,cancel};
}


const voiceStyle=`dialog.llVoice2{all:initial;box-sizing:border-box;position:fixed;inset:auto 0;top:var(--ll-top,50%);transform:translateY(-50%);margin:0 auto;width:min(510px,calc(100% - 24px));max-height:var(--ll-height,90dvh);overflow:auto;overscroll-behavior:contain;border-radius:26px;background:#faf9f3;color:#123e34;box-shadow:0 20px 70px #081e1933;font:16px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;display:none;isolation:isolate}
dialog.llVoice2[open]{display:block}
dialog.llVoice2::backdrop{background:#071d19a3;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.llVoice2 *{box-sizing:border-box}
.llVoice2 [hidden]{display:none!important}
.llVoice2 .llBody{display:grid;grid-template-columns:minmax(0,1fr);padding:clamp(16px,5vw,25px);gap:14px}
.llVoice2 .llRow{display:flex;align-items:center;justify-content:space-between;gap:8px}
.llVoice2 .llHead{font:500 clamp(23px,6.8vw,30px)/1.15 Georgia,serif;letter-spacing:-.7px;color:#102f26}
.llVoice2 .llMeta{font-size:14px;font-weight:550;min-height:25px;justify-content:flex-start}
.llVoice2 .llTime{margin-left:auto;font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap;letter-spacing:.04em}
.llVoice2 .llWave{display:flex;align-items:center;justify-content:center;gap:2px;height:23px}
.llVoice2 .llWave i{display:block;width:3px;height:21px;transform:scaleY(.21);background:#bb5e2c;border-radius:6px}
.llVoice2 .llBox{position:relative}
.llVoice2 .llPaper{display:block;width:100%;height:185px;height:clamp(124px,27dvh,248px);min-height:0;max-height:none;resize:none;margin:0;padding:16px;border:1px solid #cdd9ce;background:#fffefa;color:#193e33;border-radius:16px;box-shadow:inset 0 2px 6px #213c3105;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;overscroll-behavior:contain;font:400 18px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;letter-spacing:normal;text-align:left}
.llVoice2 .llLive:empty:before,.llVoice2 textarea::placeholder{content:"Tu voz aparecerá aquí…";color:#607569;opacity:1}
.llVoice2 .llNew{color:#246046}
.llVoice2[data-phase=listening] .llLive:not(:empty):after{content:"";display:inline-block;width:2px;height:1.04em;border-radius:3px;vertical-align:-.13em;margin-left:3px;background:#c26835}
.llVoice2 button{appearance:none;display:flex;align-items:center;justify-content:center;gap:7px;min-width:0;width:auto;height:auto;min-height:46px;margin:0;padding:8px 11px;background:#e6ede3;border:0;border-radius:15px;box-shadow:none;color:#164638;cursor:pointer;font:600 15px/1.25 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;touch-action:manipulation;letter-spacing:normal;text-transform:none}
.llVoice2 button:focus-visible,.llVoice2 textarea:focus{outline:3px solid #bc6537;outline-offset:2px}
.llVoice2 button:disabled{opacity:.55;cursor:default}
.llVoice2 .llClose{background:transparent;min-width:44px;margin:-5px -9px -5px 0}
.llVoice2 .llActions button{flex:1;min-height:52px;font-size:16px;padding:8px 5px}
.llVoice2 .llPrimary{background:#124536;color:#fff}
.llVoice2 .llInfo{margin:0;font:400 14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#506659}
.llVoice2 .llWarn{color:#914119;font-size:14px}
.llVoice2 .llMethod{background:transparent;justify-self:center;min-height:44px;font-size:14px;color:#486457;margin:-6px 0 -10px}
.llVoice2 .llFollow{position:absolute;bottom:6px;right:9px;font-size:13px;border:1px solid #b2c8bc}
.llVoice2 .llAsk{padding:10px 0 0;font-weight:600}
.llVoice2 .llAsk .llRow{margin-top:12px}
.llVoice2 .llDelete{background:#8c392b;color:white}
@media(max-width:365px){.llVoice2 .llBody{gap:10px}.llVoice2 .llActions button{font-size:14px}.llVoice2 .llPaper{font-size:17px;padding:12px}}
@media(max-height:520px){.llVoice2 .llBody{gap:8px;padding:12px 18px}.llVoice2 .llPaper{height:100px}}
@media(prefers-reduced-motion:no-preference){
 .llVoice2 .llBody{animation:llEnter .22s cubic-bezier(.2,.72,.24,1)}
 .llVoice2 .llNew{animation:llWord .18s ease-out}
 .llVoice2 .llWave i{transition:transform .11s ease-out}
 .llVoice2 button{transition:background .16s ease,transform .13s ease}
 .llVoice2 button:active{transform:scale(.97)}
 @keyframes llWord{from{opacity:.38}to{opacity:1}}
 @keyframes llEnter{from{transform:translateY(9px);opacity:.45}to{transform:none;opacity:1}}
}

.llVoice2[data-phase=idle] .llWave i{background:#39735e}.llVoice2[data-phase=idle] .llWave i:nth-child(2n){transform:scaleY(.5)!important}.llVoice2[data-phase=idle] .llWave i:nth-child(4){transform:scaleY(.8)!important}
`;
// Shared by the classroom and the web app. Never store drafts or raw audio
// outside the active page. Only the explicit insert action writes to the field.
function openVoiceSheet({browser,excess,accept,onClose}){
  if(document.querySelector('dialog.llVoice2'))return null;
  document.activeElement?.blur?.();
  if(!document.getElementById('llVoiceStyle')){
    const style=document.createElement('style');
    style.id='llVoiceStyle';style.textContent=voiceStyle;document.head.append(style);
  }
  const sheet=document.createElement('dialog');
  sheet.className='llVoice2';
  sheet.setAttribute('aria-label','Dictado en español');
  sheet.innerHTML=`<div class="llBody">
    <div class="llRow"><div class="llHead" role="heading" aria-level="2">Dictado en español</div>
      <button type="button" class="llClose" aria-label="Cerrar dictado"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8" aria-hidden="true"><path d="M4 4l12 12M16 4 4 16"/></svg></button>
    </div>
    <div class="llRow llMeta"><div class="llWave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><span class="llStatus" role="status"></span><span class="llTime" role="timer">00:00</span></div>
    <div class="llBox">
      <div class="llPaper llLive" tabindex="0" role="region" aria-label="Transcripción en directo"></div>
      <textarea class="llPaper llEdit" rows="5" aria-label="Revisar transcripción" placeholder="Tu voz aparecerá aquí…" hidden></textarea>
      <button class="llFollow" type="button" hidden>Volver al final ↓</button>
    </div>
    <div class="llInfo"></div>
    <div class="llWarn" role="alert" hidden></div>
    <div class="llRow llActions"><button type="button" class="llToggle" autofocus></button><button type="button" class="llPrimary llAdd">Añadir texto</button></div>
    <button class="llMethod" type="button"></button>
    <div class="llAsk" hidden>¿Descartar este dictado?<div class="llRow"><button type="button" class="llKeep">Conservar</button><button type="button" class="llDelete">Descartar</button></div></div>
  </div>`;
  const el=k=>sheet.querySelector('.ll'+k);
  const live=el('Live'),edit=el('Edit'),toggle=el('Toggle'),add=el('Add'),method=el('Method');
  const wave=Array.from(el('Wave').children),viewport=window.visualViewport;
  const local=supportsLocalVoice();
  let useLocal=local,phase='idle',draft='',session=null,closed=false,asking=false;
  let clock,startTime=0,elapsed=0,follow=true,keepAfterStop=false,hasStarted=false;
  const time=()=>elapsed+(startTime?performance.now()-startTime:0);
  function paintTime(){
    const t=Math.floor(time()/1000);
    el('Time').textContent=[...(t>=3600?[Math.floor(t/3600)]:[]),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':');
  }
  function meter(level){
    wave.forEach((v,i)=>{v.style.transform='scaleY('+(.21+level*[.25,.55,.42,.79,.53,.65,.3][i])+')'});
  }
  function resize(){
    const h=viewport?.height||window.innerHeight;
    sheet.style.setProperty('--ll-height',Math.max(120,h-32)+'px');
    sheet.style.setProperty('--ll-top',((viewport?.offsetTop||0)+h/2)+'px');
  }
  function close(){
    if(closed)return;
    closed=true;session?.cancel();clearInterval(clock);
    viewport?.removeEventListener('resize',resize);
    viewport?.removeEventListener('scroll',resize);
    window.removeEventListener('pagehide',hide);
    document.removeEventListener('visibilitychange',hidden);
    sheet.close();sheet.remove();onClose();
  }
  function hide(){
    keepAfterStop=false;
    // The local engine handles iOS interruptions by draining its worker.
    if(!useLocal&&session){session.cancel();change('idle',draft,'Se pausó el dictado.')}
  }
  function hidden(){if(document.hidden)hide()}
  function confirmClose(){
    if(phase==='stopping')return;
    if(phase==='listening'){
      asking=true;session.stop();return;
    }
    if(phase==='starting'){session.cancel();change('idle',draft,'')}
    if(!draft.trim())return close();
    asking=true;controls();el('Keep').focus();
  }
  function followEnd(){
    follow=true;el('Follow').hidden=true;live.scrollTop=live.scrollHeight;
  }
  live.onscroll=()=>{
    follow=live.scrollHeight-live.clientHeight-live.scrollTop<30;
    el('Follow').hidden=follow||phase==='idle';
  };
  el('Follow').onclick=followEnd;
  function paint(text){
    const old=live.textContent;
    if(text===old)return;
    let n=0;
    while(n<old.length&&n<text.length&&old[n]===text[n])n++;
    // TinyASR revises the tail. Replace it, do not append duplicate words.
    if(n<old.length)while(n>0&&!/\s/.test(text[n-1]))n--;
    const tail=document.createElement('span');
    tail.className='llNew';tail.textContent=text.slice(n);
    const top=live.scrollTop;
    live.replaceChildren(document.createTextNode(text.slice(0,n)),tail);
    if(follow)followEnd();else live.scrollTop=top;
  }
  function validate(){
    const over=excess(draft);
    add.disabled=!draft.trim()||over>0||phase==='stopping'||phase==='starting';
    el('Warn').hidden=!(over>0);
    el('Warn').textContent=over>0?'Sobran '+over+' caracteres. Puedes editar o copiar el dictado completo.':'';
  }
  function controls(){
    const idle=phase==='idle',writing=idle&&(hasStarted||!!draft);
    el('Ask').hidden=!asking||!idle;
    el('Actions').hidden=asking&&idle;
    edit.hidden=!writing;live.hidden=writing;
    if(writing){
      if(edit.value!==draft)edit.value=draft;
      el('Follow').hidden=true;
    }
    toggle.disabled=phase==='stopping';
    toggle.textContent=idle?(hasStarted||draft?'Continuar':'Empezar dictado'):
      phase==='starting'?'Cancelar':phase==='listening'?'Pausar':'Terminando…';
    toggle.classList.toggle('llPrimary',!draft&&idle);
    add.hidden=!draft&&!hasStarted;
    method.hidden=!idle||asking||!local||!browser;
    method.textContent=useLocal?'Usar dictado del navegador':'Volver a TinyASR';
    el('Info').textContent=!useLocal?'El navegador puede enviar audio a su servicio de voz.':
      idle?(writing?'Puedes corregir el texto y seguir dictando.':'Tu voz se procesa en este dispositivo.'):'El texto se ajusta mientras hablas.';
    validate();
  }
  function addText(){
    if(!draft.trim()||excess(draft)>0)return;
    if(accept(draft.trim())===false){
      el('Warn').hidden=false;
      el('Warn').textContent='El campo ha cambiado. Copia el texto antes de cerrar.';
      return;
    }
    close();
  }
  function change(next,text,message){
    if(closed)return;
    const prev=phase;
    const scrollBefore=live.scrollTop;
    if(next==='listening'&&prev!=='listening'){
      startTime=performance.now();hasStarted=true;
      clock=setInterval(paintTime,500);
    }else if(next!=='listening'&&startTime){
      elapsed=time();startTime=0;clearInterval(clock);paintTime();meter(0);
    }
    phase=next;sheet.dataset.phase=phase;
    if(next==='idle')session=null;
    const status=message||(next==='listening'?'Escuchando…':next==='starting'?'Preparando…':
      next==='stopping'?'Terminando…':hasStarted?'En pausa':'Todo listo');
    if(el('Status').textContent!==status)el('Status').textContent=status;
    const changed=text!==draft;
    draft=text;
    if(changed||next!==prev)paint(draft);
    if(next!==prev||next==='idle'){controls();if(follow&&next!=='idle')followEnd()}
    else if(changed){add.hidden=!draft&&!hasStarted;validate()}
    if(next==='idle'){
      edit.scrollTop=follow?edit.scrollHeight:scrollBefore;
      if(asking)el('Keep').focus();
      if(keepAfterStop){keepAfterStop=false;if(!message)addText()}
    }
  }
  function start(){
    if(session||closed||asking)return;
    edit.blur();followEnd();keepAfterStop=false;
    const base=draft;
    let part='';
    const update=(p,t,m)=>{
      if(session!==run||closed)return;
      if(t?.trim())part=t.trim();
      const join=base&&part&&!/\s$/.test(base)&&!/^([,.;:!?])/.test(part)?' ':'';
      change(p,base+join+part,m);
    };
    let run;
    try{
      run=useLocal?localVoice(update,meter):browser(update);
      session=run;void run.start();
    }catch{run?.cancel();change('idle',base,'No se pudo iniciar el dictado.')}
  }
  edit.oninput=()=>{draft=edit.value;validate()};
  toggle.onclick=()=>{
    if(phase==='starting'){session.cancel();change('idle',draft,'');return}
    if(phase==='listening')session.stop();
    else if(phase==='idle')start();
  };
  add.onclick=()=>{
    if(phase==='listening'){keepAfterStop=true;session.stop()}
    else if(phase==='idle')addText();
  };
  method.onclick=()=>{useLocal=!useLocal;change('idle',draft,'')};
  el('Close').onclick=confirmClose;
  el('Keep').onclick=()=>{asking=false;controls();toggle.focus()};
  el('Delete').onclick=close;
  sheet.oncancel=e=>{e.preventDefault();if(asking)el('Keep').click();else confirmClose()};
  sheet.onclose=close;
  document.body.append(sheet);
  resize();viewport?.addEventListener('resize',resize);viewport?.addEventListener('scroll',resize);
  document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',hide);
  change('idle','','');sheet.showModal();
  if(local&&usedVoice())start();
  return {close};
}

export {supportsLocalVoice,localVoice,prepareVoice,scheduleVoice,usedVoice,openVoiceSheet};
