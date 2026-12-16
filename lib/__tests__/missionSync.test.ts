import { DAY, freshTrail, summary, type Trail } from '../trail';
import { QUESTS } from '../../constants/quests';
import { exportEvents, mergeEvents, pendingEvents, type SyncedTrail } from '../missionSync';

const q = QUESTS[0];
function played(at:number, correct=true):Trail {
  return {
    records: { [q.id]: {
      answer:'Mi explicación privada',checks:[1],skipped:false,at,started:at-1,
      choice:correct?q.correct:(q.correct+1)%3,
      reviews:[{at:at+DAY,answer:'Repaso personal',checks:[0,1],skipped:false}],
    } },
    introduced:true,
    practices:[at+100],
  };
}

describe('Sincronización privada de misiones',()=>{
  it('solo envía metadatos de sesiones completadas de una cuenta',()=>{
    const trail = played(10);
    trail.draft = {id:q.id,mode:'practice',step:'read',started:100,checks:[],order:[],answer:'Borrador'};
    const events = exportEvents(trail,'a');
    expect(events.length).toBe(3);
    expect(events[0]).toEqual({
      user_id:'a',quest:q.id,slot:0,finished_ms:10,idea_mask:2,skipped:false,applied:true,
    });
    expect(events[1]).toEqual({
      user_id:'a',quest:q.id,slot:1,finished_ms:10+DAY,idea_mask:3,skipped:false,applied:null,
    });
    expect(events[2]).toEqual({
      user_id:'a',quest:'free',slot:3,finished_ms:110,idea_mask:0,skipped:false,applied:null,
    });
    expect(exportEvents(trail,'guest')).toEqual([]);
    expect(exportEvents(trail,'local')).toEqual([]);
  });

  it('restaura los resultados y conserva el texto únicamente en el dispositivo original',()=>{
    const trail = played(10);
    const events = exportEvents(trail,'a');
    const remote = mergeEvents(freshTrail(),'a',events);
    const local = mergeEvents(trail,'a',events);
    expect(summary(remote)).toEqual(summary(trail));
    expect(remote.records[q.id].answer).toBe('');
    expect(remote.records[q.id].reviews[0].answer).toBe('');
    expect(local.records[q.id].answer).toBe(trail.records[q.id].answer);
    expect(local.records[q.id].reviews[0].answer).toBe('Repaso personal');
    expect(pendingEvents(remote,'a',events)).toEqual([]);
  });

  it('rechaza otra cuenta y no acepta confirmaciones parciales',()=>{
    const trail = played(10);
    const events = exportEvents(trail,'a');
    expect(()=>mergeEvents(freshTrail(),'b',events)).toThrow('Unexpected account');
    expect(pendingEvents(trail,'a',events.slice(1))).toEqual([events[0]]);
    expect(()=>mergeEvents(trail,'a',events.slice(1))).toThrow('Incomplete sync');
  });

  it('los dispositivos convergen sin sobrescribir el primer intento ni duplicar estrellas',()=>{
    const first = played(10,false);
    const second = played(11);
    const events = [...exportEvents(second,'a'),...exportEvents(first,'a')];
    const a = mergeEvents(first,'a',events);
    const b = mergeEvents(second,'a',events.reverse());
    expect(summary(a)).toEqual(summary(b));
    expect(summary(b).stars).toBe(2);
    expect(summary(b).applied).toBe(0);
    expect(b.records[q.id].answer).toBe('');
    expect(b.localCopies?.length).toBe(2);
    expect(b.practices).toEqual([11,110,111,DAY+11]);
    expect(pendingEvents(b,'a',events)).toEqual([]);
    expect(mergeEvents(b,'a',events)).toEqual(b);
  });

  it('nunca convierte dos primeros repasos en un segundo repaso',()=>{
    const late = played(10);
    late.records[q.id].reviews[0].at=10+8*DAY;
    const events = [...exportEvents(played(10),'a'),...exportEvents(late,'a')];
    const merged = mergeEvents(freshTrail(),'a',events);
    expect(summary(merged).reviewed).toBe(1);
    expect(merged.practices).toEqual([110,10+8*DAY]);
  });

  it('preserva el tour y posibles campos de borrador locales',()=>{
    const local: SyncedTrail = { records:{},introduced:true,
      draft:{id:q.id,mode:'new',step:'apply',started:10,checks:[],order:[2,0,1],selection:0,answer:'Local'} };
    const merged = mergeEvents(local,'a',[]);
    expect(merged.draft).toEqual(local.draft);
    expect(merged.introduced).toBe(true);
  });
});
