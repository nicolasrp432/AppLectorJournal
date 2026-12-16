import { labs, capacities, checkLab } from '../labs';
import { QUESTS } from '../../constants/quests';

describe('Retos de transferencia',()=>{
  it('ofrece una tarea nueva para cada misión',()=>{
    expect(Object.keys(labs).sort()).toEqual(QUESTS.map(q=>q.id).sort());
    expect(checkLab('missing',[]).ready).toBe(false);
  });
  for (const [id,lab] of Object.entries(labs)){
    it(id+' permite corregir y tiene una única combinación completa',()=>{
      expect(checkLab(id,lab.initial).correct).toBe(false);
      expect(checkLab(id,lab.solution).correct).toBe(true);
      expect(checkLab(id,lab.solution.slice(1)).ready).toBe(false);
      expect(checkLab(id,lab.rows.map(()=>99)).ready).toBe(false);
      const all=lab.choices.reduce<number[][]>((prev,options)=>
        prev.flatMap(row=>options.map((_,i)=>[...row,i])),[[]]);
      expect(all.filter(row=>checkLab(id,row).correct)).toEqual([lab.solution]);
    });
  }
  it('la capacidad del teatro depende del puesto más lento',()=>{
    for (let a=0;a<3;a++) for (let b=0;b<3;b++)
      expect(Math.min(...capacities([a,b]))>=12).toBe(checkLab('panaderia',[a,b]).correct);
  });
});
