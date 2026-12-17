import { exchange, syncFailure } from '../missionCloud';
import type { MissionEvent } from '../missionSync';
import { DAY, freshTrail, summary } from '../trail';
import { expeditionXP } from '../expedition';
import { supabase } from '../supabase';

jest.mock('../supabase',()=>({supabase:{auth:{getSession:jest.fn()},from:jest.fn()}}));

function fixture() {
  const events:(MissionEvent & {id:number})[]=[];
  const batches:number[]=[];
  let user='a';
  let disconnect=false;
  (supabase.auth.getSession as jest.Mock).mockImplementation(async()=>({data:{session:{user:{id:user}}}}));
  (supabase.from as jest.Mock).mockImplementation((table:string)=>{
    expect(table).toBe('mission_events');
    let after=0;
    let limit=0;
    const query={
      select(){return query;},
      eq(column:string,owner:string){expect([column,owner]).toEqual(['user_id',user]);return query;},
      gt(column:string,n:number){expect(column).toBe('id');after=n;return query;},
      order(column:string){expect(column).toBe('id');return query;},
      limit(n:number){limit=n;return query;},
      async abortSignal(){return {data:events.filter(e=>e.user_id===user&&e.id>after).slice(0,limit)};},
      upsert(rows:MissionEvent[],opts:object){
        expect(opts).toEqual({onConflict:'user_id,quest,slot,finished_ms',ignoreDuplicates:true});
        return {async abortSignal(){
          batches.push(rows.length);
          for(const row of rows){
            expect(row.user_id).toBe(user);
            events.push({...row,id:events.length+1});
          }
          if(disconnect)throw Error('offline');
          return {error:null};
        }};
      },
    };
    return query;
  });
  return {events,batches,login:(id:string)=>{user=id;},offline:(value:boolean)=>{disconnect=value;}};
}

const local={records:{panaderia:{started:1,at:2,checks:[0,1],answer:'Texto privado',choice:1,
  skipped:false,reviews:[{at:DAY+3,answer:'Mi repaso',checks:[0],skipped:false}]}}};

it('recupera misiones y XP en otro dispositivo sin respuestas privadas ni datos de otra cuenta',async()=>{
  const db=fixture();
  const {signal}=new AbortController();
  const first=await exchange(local,'a',signal);
  expect(first.records.panaderia.answer).toBe('Texto privado');
  expect(JSON.stringify(db.events)).not.toContain('privado');
  const second=await exchange(freshTrail(),'a',signal);
  expect(second.records.panaderia.answer).toBe('');
  expect(second.records.panaderia.reviews[0].answer).toBe('');
  expect(expeditionXP(summary(second))).toBe(75);
  db.login('b');
  await expect(exchange(local,'a',signal)).rejects.toThrow('Session changed');
  expect(summary(await exchange(freshTrail(),'b',signal)).stars).toBe(0);
  expect(db.batches).toEqual([2]);
});

it('reanuda tras perder la confirmación de una subida y pagina sin duplicar intentos',async()=>{
  const db=fixture();
  const {signal}=new AbortController();
  const trail={...local,practices:Array.from({length:612},(_,i)=>i+10)};
  db.offline(true);
  await expect(exchange(trail,'a',signal)).rejects.toThrow('offline');
  db.offline(false);
  const merged=await exchange(trail,'a',signal);
  expect(db.batches).toEqual([200,200,200,14]);
  expect(db.events).toHaveLength(614);
  expect(merged.practices).toEqual(trail.practices);
  expect(expeditionXP(summary(merged))).toBe(75);
});
it('no inicia una subida cancelada ni la de un invitado',async()=>{
  const db=fixture();
  const controller=new AbortController();
  db.login('guest');
  await expect(exchange(local,'guest',controller.signal)).rejects.toThrow();
  db.login('a');
  controller.abort();
  await expect(exchange(local,'a',controller.signal)).rejects.toThrow();
  expect(db.events).toHaveLength(0);
  expect(syncFailure({code:'PGRST205'})).toBe('unavailable');
  expect(syncFailure({code:'42501'})).toBe('unavailable');
  expect(syncFailure(Error('network'))).toBe('pending');
});
