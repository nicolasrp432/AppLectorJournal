import { advance, DAY, dueAt, freshTrail, optionOrder, recommendation, summary, type Trail } from '../trail';
import { QUESTS } from '../../constants/quests';

const q=QUESTS[0];
const start=(at=0,state=freshTrail()) => advance(state,{type:'start',id:q.id,order:[2,0,1],now:at});
function play(state:Trail, now:number) {
  let s=advance(state,{type:'recall'});
  s=advance(s,{type:'write',text:'En caja.'});
  s=advance(s,{type:'compare',skip:false});
  s=advance(s,{type:'toggle',index:0});
  s=advance(s,{type:'apply'});
  s=advance(s,{type:'pick',choice:q.correct});
  return advance(s,{type:'finish',now});
}
describe('Misiones de LectorApp',()=>{
  it('conserva citas, claves y feedback por alternativa',()=>{
    expect(new Set(QUESTS.map(x=>x.id)).size).toBe(7);
    for(const quest of QUESTS){
      expect(quest.story.includes(quest.evidence)).toBe(true);
      expect(quest.ideas.length).toBe(2);
      expect(quest.options.every(o=>o.feedback.trim().length>0)).toBe(true);
      expect(optionOrder(quest.options.length).includes(quest.correct)).toBe(true);
    }
  });
  it('conserva el orden y el paso aunque se recargue el borrador',()=>{
    const s=advance(start(),{type:'recall'});
    const restored=JSON.parse(JSON.stringify(s));
    expect(start(DAY,restored)).toEqual(s);
    expect(advance(s,{type:'compare',skip:false})).toBe(s);
    expect(advance(s,{type:'finish',now:1})).toBe(s);
  });
  it('guarda la selección sin puntuar y permite cambiarla al reanudar',()=>{
    const reading=advance(start(),{type:'recall'});
    const compare=advance(reading,{type:'compare',skip:true});
    const apply=advance(compare,{type:'apply'});
    expect(advance(apply,{type:'select',choice:8})).toBe(apply);
    const chosen=advance(apply,{type:'select',choice:0});
    const restored:Trail=JSON.parse(JSON.stringify(chosen));
    expect(restored.draft?.selection).toBe(0);
    expect(restored.draft?.step).toBe('apply');
    expect(advance(restored,{type:'finish',now:1})).toBe(restored);
    const changed=advance(restored,{type:'select',choice:1});
    const result=advance(changed,{type:'pick',choice:1});
    expect(advance(result,{type:'select',choice:2})).toBe(result);
    expect(advance(result,{type:'finish',now:2}).records[q.id].choice).toBe(1);
  });
  it('una omisión no se convierte en idea recordada',()=>{
    const s=advance(advance(start(),{type:'recall'}),{type:'compare',skip:true});
    expect(advance(s,{type:'toggle',index:0})).toBe(s);
  });
  it('no acredita dos veces ni altera el primer intento por practicar',()=>{
    const s=play(start(),10);
    expect(summary(s).stars).toBe(1);
    expect(summary(s).applied).toBe(1);
    expect(advance(s,{type:'finish',now:11})).toBe(s);
    const replay=play(start(12,s),13);
    expect(replay.records).toEqual(s.records);
    expect(summary(replay)).toEqual(summary(s));
    expect(replay.practices).toEqual([13]);
    expect(summary(s).possible).toBe(0);
  });
  it('prioriza el repaso y evita exponer el texto antes de responder',()=>{
    const s=play(start(),10);
    expect(recommendation(s,DAY)).toBe(QUESTS[1].id);
    expect(recommendation(s,DAY+10)).toBe(q.id);
    const r=start(DAY+10,s);
    expect(r.draft?.step).toBe('recall');
    const next=play(r,DAY+20);
    expect(summary(next).possible).toBe(2);
    expect(summary(next).remembered).toBe(1);
    expect(dueAt(next.records[q.id])).toBe(7*DAY+10);
  });
  it('al volver tarde separa los repasos y detiene el ciclo tras el segundo',()=>{
    const s=play(start(),10);
    const a=play(start(9*DAY,s),9*DAY+1);
    expect(dueAt(a.records[q.id])).toBe(10*DAY+1);
    const b=play(start(11*DAY,a),11*DAY+1);
    expect(dueAt(b.records[q.id])).toBe(Infinity);
    expect(summary(b).stars).toBe(3);
  });
});

describe('Retos de ordenar',()=>{
  function arrange(){
    let s=advance(freshTrail(),{type:'start',id:'audio',order:[0,1,2],now:0});
    s=advance(s,{type:'recall'});
    s=advance(s,{type:'compare',skip:true});
    return advance(s,{type:'apply'});
  }
  it('permite deshacer, reanudar y comprobar solo una secuencia completa',()=>{
    let s=arrange();
    expect(s.draft?.order).toEqual([2,0,1]);
    expect(advance(s,{type:'pick',choice:0})).toBe(s);
    expect(advance(s,{type:'tile',index:-1})).toBe(s);
    for(const index of [0,2,2,1]) s=advance(s,{type:'tile',index});
    expect(s.draft?.sequence).toEqual([0,1]);
    expect(advance(s,{type:'submitOrder'})).toBe(s);
    s=advance(JSON.parse(JSON.stringify(s)),{type:'tile',index:2});
    s=advance(s,{type:'submitOrder'});
    expect(advance(s,{type:'tile',index:0})).toBe(s);
    const done=advance(s,{type:'finish',now:1});
    expect(summary(done).applied).toBe(1);
    expect(done.records.audio.sequence).toEqual([0,1,2]);
  });
  it('distingue el esfuerzo del acierto y conserva el resultado al practicar otro caso',()=>{
    let s=arrange();
    for(const index of [2,1,0]) s=advance(s,{type:'tile',index});
    s=advance(s,{type:'submitOrder'});
    s=advance(s,{type:'finish',now:1});
    expect(summary(s).stars).toBe(1);
    expect(summary(s).applied).toBe(0);
    const practice=advance(s,{type:'start',id:'audio',order:[2,1,0],now:2});
    expect(practice.draft?.sequence).toBeUndefined();
    expect(play(practice,3).records).toEqual(s.records);
  });
});

it('conserva el tour y las prácticas al descartar un borrador posterior',()=>{
  const intro=advance(freshTrail(),{type:'introDone'});
  const first=play(start(0,intro),1);
  const replay=play(start(2,first),3);
  const stopped=advance(start(4,replay),{type:'discard'});
  expect(stopped.draft).toBeUndefined();
  expect(stopped.introduced).toBe(true);
  expect(stopped.practices).toEqual([3]);
  expect(summary(stopped).stars).toBe(1);
});
