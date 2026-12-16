import { initialPilot, pilotIndex, pilotResult, readyToRecall, dictationDistance, phrase, week } from '../pilot';

describe('Prueba de dictado y recuerdo',()=>{
  it('compara palabras e ignora capitalización y puntuación',()=>{
    expect(dictationDistance(phrase.toUpperCase().replace('.','!')).edits).toBe(0);
    expect(dictationDistance(phrase.replace('dos','tres')).edits).toBe(1);
    expect(dictationDistance(phrase.replace('dos libros','dos')).edits).toBe(1);
    expect(dictationDistance(phrase+' hoy').edits).toBe(1);
  });
  it('asigna orden y método de forma independiente sin repetir un texto',()=>{
    for(const a of [.2,.7])for(const b of [.2,.7]){
      const s=initialPilot(a,b);
      const ids=[2,3,4,5,7,8].map(step=>pilotIndex({...s,step}));
      expect(ids).toEqual([...Array(2).fill(s.order[0]),...Array(2).fill(s.order[1]),0,1]);
      expect(s.active).toBe(b<.5?0:1);
      expect(new Set(s.order).size).toBe(2);
    }
  });
  it('espera una semana entera sin adelantar la segunda sesión',()=>{
    const s={...initialPilot(),step:6,due:123+week};
    expect(readyToRecall(s,week+122)).toBe(false);
    expect(readyToRecall(JSON.parse(JSON.stringify(s)),week+123)).toBe(true);
    expect(readyToRecall({...s,step:5},week+124)).toBe(false);
  });
  it('separa la rúbrica, la duración y la aplicación',()=>{
    const s={...initialPilot(.8,.3),times:[38,29],marks:[0,1,2],choices:[2,1]};
    expect(pilotResult(s,0)).toEqual({method:'Recuerdo activo',seconds:38,recalled:2,applied:false});
    expect(pilotResult(s,1)).toEqual({method:'Relectura',seconds:29,recalled:1,applied:true});
  });
});
