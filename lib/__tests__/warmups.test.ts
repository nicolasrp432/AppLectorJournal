import { games, gridMove, matches, shuffled, toggleTile, type Build } from '../warmups';

function puzzles() {
  return Object.values(games).flatMap(make=>[make(false),make(true)])
    .flatMap(game=>game.drills).filter((d): d is Build=>d.kind==='build');
}

describe('Ensayos de ejercicios clásicos',()=>{
  it('cubre los nueve ejercicios y conserva el orden de las rondas combinadas',()=>{
    expect(Object.keys(games).sort()).toEqual([
      'boss','comprehension','focus_circle','freereading','loci','reading','reading_test','schulte','wordspan',
    ]);
    for(const second of [false,true]){
      expect(games.boss(second).drills.map(d=>d.kind)).toEqual(['page','series','build','build']);
      expect(games.freereading(second).drills.map(d=>d.kind)).toEqual(['page','recall']);
      expect(games.reading_test(second).drills.map(d=>d.kind)).toEqual(['page','number']);
    }
  });
  it('todas las fichas y soluciones se pueden construir sin duplicados',()=>{
    for(const d of puzzles()){
      expect(new Set(d.tiles).size).toBe(d.tiles.length);
      const built=d.correct.reduce<number[]>((selected,n)=>toggleTile(d,selected,n),[]);
      expect(matches(d,built)).toBe(true);
      expect(matches(d,[...built].reverse())).toBe(!!d.unordered);
      expect(matches(d,built.slice(1))).toBe(false);
      expect(matches(d,[...built,built[0]])).toBe(false);
      expect(toggleTile(d,built,built[0])).toEqual(built.slice(1));
      expect(toggleTile(d,built,-1)).toBe(built);
      const spare=d.tiles.findIndex((_,i)=>!built.includes(i));
      if(spare>=0)expect(toggleTile(d,built,spare)).toBe(built);
    }
  });
  it('las fichas coinciden con la serie original y la asociación de cada habitación',()=>{
    for(const second of [false,true]){
      for(const id of ['boss','wordspan','loci']){
        const drills=games[id](second).drills;
        const series=drills.find(d=>d.kind==='series');
        const build=drills.find(d=>d.kind==='build');
        if(!series||series.kind!=='series'||!build||build.kind!=='build')throw Error(id);
        const answer=build.correct.map(n=>build.tiles[n]);
        if(build.places){
          build.places.forEach((place,i)=>{
            const scene=series.cards.find(c=>c.startsWith(place));
            expect(scene?.toLowerCase().includes(answer[i].toLowerCase())).toBe(true);
          });
        }else expect(answer).toEqual(series.cards);
      }
    }
  });
  it('solo avanza con la casilla esperada y se detiene al completar la cuadrícula',()=>{
    for(const reverse of [false,true]){
      let count=0;
      for(let i=0;i<9;i++){
        const expected=reverse?9-i:i+1;
        expect(gridMove(count,expected===9?1:expected+1,reverse)).toBe(count);
        count=gridMove(count,expected,reverse);
        expect(count).toBe(i+1);
      }
      expect(gridMove(count,reverse?0:10,reverse)).toBe(9);
    }
  });
  it('la mezcla conserva todos los índices sin crear valores nuevos',()=>{
    for(const value of [0,.5,.999]){
      expect(shuffled(9,()=>value).sort()).toEqual([0,1,2,3,4,5,6,7,8]);
    }
  });
});
