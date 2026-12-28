import { guard, corsHeaders, jsonResponse } from '../_shared/guard.ts';
import { chat, configured } from '../_shared/ai.ts';
import { parseJson } from '../_shared/tasks.ts';
import { attempt, messages, schema, review } from './review.ts';

export async function evaluate(req: Request){
 const origin=req.headers.get('Origin');
 const reply=(status:number,body:unknown)=>{
  const response=jsonResponse(body,status,origin);
  response.headers.set('Cache-Control','private, no-store');
  return response
 };
 if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders(origin)});
 if(req.method!=='POST')return reply(405,{error:'method'});
 try{
  if(!req.headers.get('Content-Type')?.startsWith('application/json')||Number(req.headers.get('Content-Length'))>8192)return reply(400,{error:'format'});
  const auth=await guard(req);
  if(auth instanceof Response)return auth;
  const bytes=await req.arrayBuffer();
  if(bytes.byteLength>8192)return reply(413,{error:'size'});
  let input;
  try{input=attempt(JSON.parse(new TextDecoder().decode(bytes)))}catch{return reply(400,{error:'format'})}
  if(!input)return reply(400,{error:'input'});
  if(!configured())return reply(503,{error:'unavailable'});
  // Dedicated atomic ceiling first. Both reservations must succeed before inference.
  const quota=await auth.supabase.rpc('consume_ai_quota',{p_fn:'ll-coach-day',p_limit:3,p_window_sec:86400});
  if(quota.error||typeof quota.data!=='boolean')return reply(503,{error:'budget'});
  if(!quota.data)return reply(429,{error:'coach-day'});
  const access=await auth.supabase.rpc('lectorlab_tutor_access');
  if(access.error)return reply(503,{error:'budget'});
  if(access.data==='denied')return reply(402,{error:'premium'});
  if(['hour','day','reader','global'].includes(access.data))return reply(429,{error:access.data});
  if(access.data!=='ok')return reply(503,{error:'budget'});
  const result=await chat(messages(input),280,schema,18000);
  const assessment=result&&review(parseJson(result));
  if(!assessment)return reply(502,{error:'invalid'});
  return reply(200,assessment)
 }catch{return reply(503,{error:'unavailable'})}
}
Deno.serve(evaluate);
