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
  it('una omisión no se convierte en idea recordada',()=>{
    const s=advance(advance(start(),{type:'recall'}),{type:'compare',skip:true});
    expect(advance(s,{type:'toggle',index:0})).toBe(s);
  });
  it('no acredita dos veces ni altera el primer intento por practicar',()=>{
    const s=play(start(),10);
    expect(summary(s).stars).toBe(1);
    expect(summary(s).applied).toBe(1);
    expect(advance(s,{type:'finish',now:11})).toBe(s);
    expect(play(start(12,s),13)).toEqual(s);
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
