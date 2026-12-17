import { challenge, expeditionXP, milestones, reasons } from '../expedition';
import { advance, DAY, freshTrail, summary } from '../trail';
import { exportEvents, mergeEvents } from '../missionSync';
import { frame, wordList } from '../readingModes';
import { QUESTS } from '../../constants/quests';
import { whyPractice } from '../../constants/explainers';
import { REWARDS } from '../../constants/rewards';
import { games } from '../warmups';

it('mantiene orden, acentos y el último bloque incompleto en el lector',()=>{
  const words=wordList('  Árbol.   Mar\n\n¡Qué bien! ');
  expect(words).toEqual(['Árbol.','Mar','¡Qué','bien!']);
  expect(frame(words,0,'rsvp',120).delay).toBe(825);
  expect(frame(words,1,'guide',120).next).toBe(2);
  expect(frame(words,0,'chunk',120).next).toBe(3);
  expect(frame(words,3,'chunk',120)).toMatchObject({previous:0,next:4,delay:825});
});
it('recorre cada modo sin omitir ni repetir palabras en los siete textos',()=>{
  for (const q of QUESTS) for (const mode of ['page','rsvp','chunk','guide'] as const){
    const words=wordList(q.story);
    let at=0;
    while(at<words.length){
      const f=frame(words,at,mode,180);
      expect(f.next).toBeGreaterThan(at);
      expect(f.next).toBeLessThanOrEqual(words.length);
      expect(f.delay).toBeGreaterThan(0);
      if(f.next<words.length)expect(frame(words,f.next,mode,180).previous).toBe(at);
      at=f.next;
    }
  }
});
it('reduce las pistas y conserva la regla elegida al reabrir el último nivel',()=>{
  expect(QUESTS.map(q=>challenge(q.id).level)).toEqual([1,1,2,2,3,3,3]);
  for(const q of QUESTS.slice(4)){
    let s=advance(freshTrail(),{type:'start',now:1,id:q.id,order:[2,0,1]});
    s=advance(s,{type:'recall'});
    s=advance(s,{type:'compare',skip:true});
    s=advance(s,{type:'apply'});
    s=advance(s,{type:'select',choice:q.correct});
    expect(advance(s,{type:'pick',choice:q.correct})).toBe(s);
    expect(advance(s,{type:'reason',index:9})).toBe(s);
    s=advance(s,{type:'reason',index:reasons[q.id]!.correct});
    const changed=advance(s,{type:'select',choice:(q.correct+1)%3});
    expect(changed.draft?.reason).toBeUndefined();
    s=advance(JSON.parse(JSON.stringify(s)),{type:'pick',choice:q.correct});
    expect(s.draft?.step).toBe('explain');
    expect(summary(advance(s,{type:'finish',now:10})).applied).toBe(1);
  }
});
it('dos dispositivos no duplican XP al terminar la misma misión y repaso',()=>{
  const record={at:5,started:1,answer:'privado',checks:[0],skipped:false,choice:1};
  const trail={records:{panaderia:{...record,reviews:[{...record,at:DAY+5}]}}};
  const events=exportEvents(trail,'a');
  const remote=events.concat(events.map(e=>({...e,finished_ms:e.finished_ms+3})));
  const merged=mergeEvents(trail,'a',remote);
  expect(expeditionXP(summary(merged))).toBe(75);
  expect(expeditionXP(summary(mergeEvents(merged,'a',remote)))).toBe(75);
  expect(expeditionXP(summary(freshTrail()))).toBe(0);
});
it('incluye una explicación por actividad y premios alcanzables sin gastar XP clásicos',()=>{
  for(const id of [...QUESTS.map(q=>q.id),...Object.keys(games)]) expect(whyPractice[id].length).toBeGreaterThan(30);
  for(const [id,xp] of Object.entries(milestones)){
    expect(REWARDS.find(r=>r.id===id)?.cost).toBe(0);
    expect(xp).toBeLessThanOrEqual(expeditionXP({completed:7,reviewed:14}));
  }
});
