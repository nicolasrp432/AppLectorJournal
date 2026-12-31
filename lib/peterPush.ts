import { supabase } from './supabase';
import { classroomOrigin } from './academyBridge';

type Settings={time:string;read:boolean;duo:boolean;tips:boolean;zone:string};
type Result={key:string;prefs:Settings|null;time:string;other:boolean;tips:boolean};
const service=classroomOrigin+'/api/avisos';

async function api(uid:string,cmd:string,sub:PushSubscription|null,prefs?:Settings):Promise<Result>{
 const {data}=await supabase.auth.getSession();
 if(!data.session||data.session.user.id!==uid)throw Error('session');
 const res=await fetch(service,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
  headers:{Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'},
  body:JSON.stringify({cmd,sub:sub?.toJSON(),prefs})});
 if(!res.ok)throw Error(String(res.status));
 return await res.json()
}
export async function clearPeter(){
 if(typeof window==='undefined')return;
 document.getElementById('peterPush')?.remove();
 try{
  const reg=await navigator.serviceWorker.getRegistration('/peter/');
  if(!reg||reg.scope!==location.origin+'/peter/')return;
  const s=await reg?.pushManager?.getSubscription();
  if(s)await s.unsubscribe();
  const shown=await reg?.getNotifications();
  shown?.filter(n=>n.tag.startsWith('peter-')).forEach(n=>n.close())
 }catch{}
}
const style=`
#peterPush{box-sizing:border-box;width:min(460px,calc(100vw - 28px));max-width:none;max-height:91dvh;margin:auto;padding:0;border:0;border-radius:26px;overflow:auto;overscroll-behavior:contain;color:#123e34;background:#faf9f4;font:15px/1.48 system-ui,sans-serif;box-shadow:0 20px 60px #123e3430}
#peterPush::backdrop{background:#071f1bb3;backdrop-filter:blur(8px)}
#peterPush *{box-sizing:border-box}
#peterPush section{padding:22px}
#peterPush header,#peterPush label,#peterPush footer{display:flex;align-items:center;justify-content:space-between;gap:12px}
#peterPush header{margin-bottom:14px}
#peterPush h2{margin:2px 0 0;font:600 29px/1.15 Georgia,serif;letter-spacing:-.7px;color:inherit}
#peterPush small{font-weight:750;color:#984322;letter-spacing:.14em;font-size:11px}
#peterPush p,#peterPush em{color:#4d665d;font-style:normal;font-size:14px;display:block;margin:4px 0 10px}
#peterPush em{margin:1px 0;font-weight:400;font-size:13px}
#peterPush button{display:block;color:#16473c;border:none;padding:10px 12px;min-height:44px;border-radius:14px;background:#e6eee6;font:650 15px system-ui;cursor:pointer}
#peterPush button:disabled{opacity:.52}
#peterPush header button{min-width:44px;font-size:23px}
#peterPush button.main{width:100%;margin-top:14px;min-height:50px;color:#fff;background:#154c3d}
#peterPush label{font-weight:650;min-height:66px;padding:12px 0;border-bottom:1px solid #dfe5dc;cursor:pointer}
#peterPush input[type=checkbox]{appearance:none;-webkit-appearance:none;margin:0;flex:none;width:46px;height:28px;padding:3px;border-radius:18px;background:#a5b6b0;cursor:pointer}
#peterPush input[type=checkbox]:checked{background:#19654d}
#peterPush input[type=checkbox]:before{display:block;content:'';border-radius:100%;background:white;width:22px;height:22px;box-shadow:0 2px 4px #163a3340}
#peterPush input:checked:before{transform:translateX(18px)}
#peterPush :focus-visible{outline:3px solid #bd5824;outline-offset:3px}
#peterPush input[type=time]{width:117px;min-height:44px;font:600 17px system-ui;background:white;border:1px solid #bccdc2;border-radius:12px;color:#123e34;text-align:center}
#peterPush footer{margin-top:10px;flex-wrap:wrap}
#peterPush footer button:last-child{background:transparent;color:#963c22}
#peterPush ol{padding-left:22px}#peterPush li{padding:6px 0}
#peterPush [role=status]:not(:empty){padding:12px;border-radius:12px;background:#e2edde;margin-top:12px;color:#133a30}
@media(max-width:540px){#peterPush{width:100%;margin:auto 0 0;border-radius:26px 26px 0 0;padding-bottom:env(safe-area-inset-bottom)}#peterPush section{padding:18px 19px}}
`;
export async function openPeter(uid:string){
 if(typeof window==='undefined'||document.getElementById('peterPush'))return;
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const installed=matchMedia('(display-mode: standalone)').matches||(navigator as Navigator&{standalone?:boolean}).standalone;
 const dialog=document.createElement('dialog');dialog.id='peterPush';dialog.setAttribute('aria-labelledby','peterTitle');
 dialog.innerHTML='<style>'+style+'</style><section><header><div><small>LECTORAPP · ESTE DISPOSITIVO</small><h2 id="peterTitle">Avisos de Peter</h2></div><button aria-label="Cerrar avisos">×</button></header><div id="ppContent">Comprobando avisos…</div><div role="status" aria-live="polite"></div></section>';
 const close=dialog.querySelector('button')!;
 close.onclick=()=>dialog.close();
 dialog.onclose=()=>dialog.remove();
 document.body.append(dialog);dialog.showModal();
 const panel=dialog.querySelector<HTMLElement>('#ppContent')!;
 const notice=dialog.querySelector<HTMLElement>('[role=status]')!;
 const tell=(text:string)=>{notice.textContent=text;notice.scrollIntoView({block:'nearest'})};
 const explain=(html:string)=>{panel.innerHTML=html};
 if(ios&&!installed)return explain('<b>Actívalos desde la pantalla de inicio</b><ol><li>Abre <strong>lectorapp.space</strong> en Safari y toca Compartir.</li><li>Elige <strong>Añadir a pantalla de inicio</strong>. Si aparece «Abrir como app web», déjalo activo.</li><li>Entra desde el nuevo icono, abre el aula y toca la campana.</li></ol><p>Necesitas iOS o iPadOS 16.4 o posterior.</p>');
 if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))
  return explain('<p>Este navegador no permite avisos web. Puedes usar los recordatorios del calendario en Hábitos.</p>');
 try{
  // A second scope preserves the public app's daily reminder and its own applicationServerKey.
  const reg=await navigator.serviceWorker.register('/peter/sw.js',{scope:'/peter/',updateViaCache:'none'});
  if(!reg.active)await new Promise<void>((resolve,reject)=>{
   const worker=reg.installing||reg.waiting;
   if(!worker)return reg.active?resolve():reject(Error('worker'));
   const timer=setTimeout(()=>reject(Error('worker')),15000);
   const check=()=>{
    if(worker.state==='activated'||worker.state==='redundant'){
     clearTimeout(timer);
     worker.removeEventListener('statechange',check);
     if(worker.state==='activated')resolve();else reject(Error('worker'))
    }
   };
   worker.addEventListener('statechange',check);check()
  });
  const primary=await navigator.serviceWorker.getRegistration('/');
  const daily=primary&&primary.scope===location.origin+'/'?await primary.pushManager.getSubscription().catch(()=>null):null;
  let sub=await reg.pushManager.getSubscription();
  let info=await api(uid,'status',sub);
  if(!dialog.isConnected)return;
  function paint(){
   const p=info.prefs;
   const toggle=(id:string,label:string,hint:string,checked:boolean,disabled=false)=>
    '<label><span>'+label+'<em>'+hint+'</em></span><input type="checkbox" name="'+id+'" '+(checked?'checked':'')+(disabled?' disabled':'')+'></label>';
   const denied=Notification.permission==='denied';
   const enabled=!!p&&!!sub&&Notification.permission==='granted';
   explain('<p>'+(denied?(ios?'Permite los avisos de LectorApp en Ajustes → Notificaciones.':'Permite las notificaciones en los ajustes de este sitio.'):(enabled?'Activos en este dispositivo.':'Recibe avisos aunque cierres LectorApp.'))+'</p>'+
    (daily?'<p>Ya tienes un aviso diario de LectorApp. Elige otra hora para Peter si prefieres separarlos.</p>':'')+
    toggle('read','Hora de leer','Si aún no alcanzaste tu meta diaria.',p?.read??!daily)+
    toggle('tips','Consejos de Peter',info.tips?'Una idea al día, junto al aviso de lectura.':'Reactívalos en Hábitos → Objetivo y avisos.',info.tips&&(p?.tips??true),!info.tips)+
    '<label>Hora local<input type="time" name="time" required></label>'+
    toggle('duo','Reto entre amigos','Avances, ánimos y sello de 9:00 a 21:00.',p?.duo??true)+
    '<p>Sin títulos ni apuntes. Los avisos esperan mientras lees.</p>'+
    (!denied?'<button class="main" data-act="save">'+(enabled?'Guardar cambios':'Activar avisos')+'</button>':'')+
    (p||sub?'<footer>'+(enabled?'<button data-act="test">Enviar prueba</button>':'')+'<button data-act="off">Desactivar aquí</button></footer>':''));
   const input=(key:string)=>panel.querySelector<HTMLInputElement>('[name='+key+']')!;
   input('time').value=p?.time||info.time;
   const sync=()=>{input('time').disabled=!input('read').checked&&!input('tips').checked};
   panel.onchange=sync;sync();
   for(const button of Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-act]')))button.onclick=async()=>{
    const cmd=button.dataset.act!;
    const prefs={read:input('read').checked,tips:input('tips').checked,duo:input('duo').checked,time:input('time').value||info.time,zone:Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'};
    if(cmd==='save'&&!prefs.read&&!prefs.tips&&!prefs.duo)return tell('Elige al menos un aviso o desactívalos en este dispositivo.');
    if(cmd==='save'&&!input('time').disabled&&!input('time').value)return tell('Elige una hora.');
    const controls=Array.from(panel.querySelectorAll<HTMLButtonElement|HTMLInputElement>('button:not(:disabled),input:not(:disabled)'));
    let created=false;
    try{
     controls.forEach(c=>c.disabled=true);
     if(cmd==='save'){
      // Request permission in the same user gesture, never on page load or inside an iframe.
      if(Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted')return paint();
      if(info.other&&sub){await sub.unsubscribe();sub=null}
      if(!sub){
       const value=info.key.replace(/-/g,'+').replace(/_/g,'/');
       const applicationServerKey=Uint8Array.from(atob(value+'='.repeat((4-value.length%4)%4)),c=>c.charCodeAt(0));
       sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey});created=true
      }
     }
     if(cmd==='off'){
      if(sub&&!info.other)await api(uid,'off',sub);
      if(sub)await sub.unsubscribe();
      sub=null;info={...info,other:false,prefs:null};paint();tell('Avisos desactivados aquí.');return
     }
     info=await api(uid,cmd,sub,prefs);
     if(cmd==='save')paint();
     tell(cmd==='test'?'Prueba enviada. Revisa las notificaciones del dispositivo.':'Avisos guardados. Puedes enviar una prueba.')
    }catch(e){
     if(created&&sub){await sub.unsubscribe().catch(()=>false);sub=null}
     const error=(e as Error).message;
     tell(error==='429'?'Espera un minuto antes de repetir la prueba o revisa tus dispositivos.':error==='410'?'Desactiva los avisos y vuelve a activarlos.':'No se pudo completar. Comprueba los permisos y la conexión.')
    }finally{controls.forEach(c=>c.disabled=false)}
   }
  }
  paint()
 }catch(e){
  panel.innerHTML='<p>'+((e as Error).message==='403'?'Abre primero tu espacio de la Academia con una cuenta activa.':'No se pudieron cargar los avisos. Revisa tu conexión.')+'</p><button class="main">Volver a intentar</button>';
  panel.querySelector('button')!.onclick=()=>{dialog.remove();void openPeter(uid)}
 }
}
