import { prepareVoice, classroomDraft } from './localVoice';
import { supabase as client } from './supabase';

export const classroomOrigin='https://lectorlab-aula-piloto.vercel.app';
const fields='id,title,author,progress,cover_url';
type Book={id:string;title:string;author:string|null;progress:number};
type Message={id:number;op:string;args:unknown[]};
function clean(input:Partial<Book>){
 const {title,author,progress}=input;
 if(typeof progress!=='number'||progress<0||progress>1||!Number.isFinite(progress))throw Error('progress');
 if(title===undefined)return {progress};
 if(typeof title!=='string'||!title.trim()||title.length>500||(author!=null&&typeof author!=='string'))throw Error('book');
 return {title,author:author??null,progress};
}
function newBook(id:string,input:Partial<Book>,uid:string){
 if(!/^ll_[a-f0-9]{32}$/.test(id)||!input.title)throw Error('book');
 return {...clean(input),id,user_id:uid,source:'custom',kind:'book',words:0,cover_color:'#245847'};
}

// Only the app holds the session. The embedded classroom receives a dedicated
// port with a closed set of operations and no arbitrary URL or table access.
export function connectRoom(frame:Window,uid:string,exit:()=>void){
 const channel=new MessageChannel(),port=channel.port1;
 let active=true,opened=false;
 async function session(){
  const {data:{session:s},error}=await client.auth.getSession();
  if(!active||error||!s||s.user.id!==uid)throw Error('session');
  return s;
 }
 async function request(room:boolean,body?:unknown){
  const s=await session();
  const response=await fetch(classroomOrigin+'/api/aula?action='+(room?'room':'sync&scope=linked'),{
   method:body?'POST':'GET',credentials:'omit',cache:'no-store',redirect:'error',
   headers:{Authorization:'Bearer '+s.access_token,...(body?{'Content-Type':'application/json'}:{})},
   body:body?JSON.stringify(body):undefined,
  });
  if(response.status===401)throw Error('session');
  if(response.status===403)throw Error('inactive');
  if([413,422].includes(response.status))throw Error('size');
  if(!response.ok&&response.status!==409)throw Error('unavailable');
  const r=await response.json();
  if(!room)return {r,collision:response.status===409};
  if(!r.script||!r.initial?.owner)throw Error('inactive');
  const {data}=await client.from('profiles').select('name').eq('id',uid).maybeSingle();
  opened=true;
  return {uid,course:r.course,club:true,tutor:true,name:data?.name||s.user.email?.split('@')[0]||'Lector',script:r.script,initial:r.initial}
 }
 async function run({op,args}:Message){
  if(op==='exit'){exit();return}
  if(op==='room'&&!opened)return request(true);
  if(!opened)throw Error('session');
  if(op==='voice-draft-v1'){
   if(!active)throw Error('session');
   // The port belongs to this user. The child cannot choose a different owner.
   return classroomDraft(uid,args[0]);
  }
  if(op==='voice-files-v1')return prepareVoice();
  if(op==='sync')return request(false,args[0]);
  if(op==='club'||op==='course'){
   const s=await session();
   const body=JSON.stringify(args[0]);
   if(!body||body.length>9000)throw Error('size');
   const res=await fetch(classroomOrigin+'/api/aula?action='+op,{
    method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
    headers:{Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},body
   });
   if(res.status===401)throw Error('session');
   const result=await res.json();
   if(!res.ok)return {error:result.error||'unavailable'};
   return result;
  }
  if(op==='tutor'){
   const s=await session();
   const payload=args[0] as Record<string,unknown>;
   const {stage,answer,question,reference}=payload;
   if(!['recall','connect','apply'].includes(String(stage))||
      [answer,question,reference].some(v=>typeof v!=='string'||v.length>800))throw Error('input');
   const ctrl=new AbortController();
   const deadline=setTimeout(()=>ctrl.abort(),24000);
   try{
    const response=await fetch(process.env.EXPO_PUBLIC_SUPABASE_URL+'/functions/v1/ai-coach',{
     method:'POST',credentials:'omit',cache:'no-store',redirect:'error',signal:ctrl.signal,
     headers:{Authorization:'Bearer '+s.access_token,apikey:process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY||'','Content-Type':'application/json'},
     body:JSON.stringify({stage,answer,question,reference})
    });
    if(!response.ok){
     if(response.status===401||response.status===403)throw Error('session');
     if(response.status===402)throw Error('premium');
     if(response.status===429)throw Error((await response.json()).error==='hour'?'hour':'quota');
     throw Error('unavailable')
    }
    const {level,feedback,practice}=await response.json();
    return {level,feedback,practice}
   }finally{clearTimeout(deadline)}
  }
  await session();
  if(op==='stats'){
   const {data:profile,error}=await client.from('profiles').select('xp,level').eq('id',uid).maybeSingle();
   if(error||!profile)throw Error('profile');
   const times:number[]=[];
   let last=Date.now()-31*86400000;
   for(;;){
    const r=await client.from('training_events').select('finished_ms').eq('user_id',uid).gt('finished_ms',last).order('finished_ms').limit(500);
    if(r.error)return {profile,times:null};
    if(!r.data.length||!active)break;
    times.push(...r.data.map(row=>Number(row.finished_ms)));
    if(times[times.length-1]<=last)throw Error('date');
    last=times[times.length-1];
    if(r.data.length<500)break;
   }
   return {profile,times};
  }
  if(op==='list'){
   const result:Book[]=[];
   for(let start=0;active;start+=100){
    const {data,error}=await client.from('library_items').select(fields).eq('user_id',uid).eq('kind','book').order('id').range(start,start+99);
    if(error)throw error;
    result.push(...data);if(data.length<100)break;
   }
   return result
  }
  if(op==='addBooks'){
   const items=args[0] as Book[];
   const rows=items.map(b=>newBook(b.id,b,uid));
   const {data,error}=await client.from('library_items').insert(rows).select('id');
   if(error||data.length!==rows.length)throw Error('conflict');
   return true
  }
  if(op==='write'){
   const [id,meta,previous]=args as [string,Partial<Book>,Book?];
   const table=client.from('library_items');
   const update=previous?table.update(clean(meta)).eq('user_id',uid).eq('kind','book').eq('id',id)
    .eq('title',previous.title).eq('progress',previous.progress):null;
   const guarded=update&&previous?(previous.author==null?update.is('author',null):update.eq('author',previous.author))
    :table.insert<Record<string,unknown>>(newBook(id,meta,uid));
   const {data,error}=await guarded.select(fields).single();
   if(error||!data)throw Error('conflict');
   return data
  }
  throw Error('operation')
 }
 port.onmessage=async({data}:MessageEvent<Message>)=>{
  if(!active||!Number.isSafeInteger(data?.id)||!Array.isArray(data.args))return;
  try{
   const value=await run(data);await session();
   if(active)port.postMessage({id:data.id,value})
  }catch(e){
   const msg=e instanceof Error?e.message:'';
   if(active)port.postMessage({id:data.id,error:['session','inactive','size','conflict','premium','quota','hour'].includes(msg)?msg:'unavailable'})
  }
 };
 frame.postMessage('ll:room:1',classroomOrigin,[channel.port2]);
 return {close:()=>{active=false;port.close()},leave:()=>{if(opened)port.postMessage({leave:true});else exit()}}
}
