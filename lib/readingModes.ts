export const modes = {
  scroll:'Libre', page:'Páginas', guide:'Guía', chunk:'Bloques', rsvp:'Palabra fija',
} as const;
export type ReadingMode = keyof typeof modes;
export const wordList = (text:string) => text.match(/\S+/g) ?? [];

export function frame(words:string[],cursor:number,mode:ReadingMode,wpm:number) {
  const size=mode==='page'?60:mode==='guide'?18:mode==='chunk'?3:1;
  const at=Math.max(0,Math.min(cursor,words.length-1));
  const start=Math.floor(at/size)*size;
  const end=Math.min(start+size,words.length);
  const next=mode==='guide'?at+1:end;
  const last=words[next-1]??'';
  const pause=/[.!?…][»”"]?$/.test(last)?1.65:/[,;:]/.test(last)?1.25:1;
  return {start,end,at,next,previous:Math.max(0,mode==='guide'?at-1:start-size),
    delay:Math.round(60000/Math.max(80,Math.min(400,wpm))*(mode==='guide'?1:end-start)*pause)};
}
