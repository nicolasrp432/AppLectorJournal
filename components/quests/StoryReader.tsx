import React, { useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { frame, modes, wordList, type ReadingMode } from '../../lib/readingModes';
import { Link, font, serif, u } from './ui';
import { useAppearance } from './useAppearance';

export function StoryReader({text,size,spaced=false,paused=false}:{
  text:string;size:number;spaced?:boolean;paused?:boolean;
}){
  const [mode,setMode]=useState<ReadingMode>('scroll');
  const [open,expand]=useState(false);
  const [cursor,go]=useState(0);
  const [playing,play]=useState(false);
  const [wpm,speed]=useState(180);
  const focused=useIsFocused();
  const {accent,tint}=useAppearance();
  const words=useMemo(()=>wordList(text),[text]);
  const {start,end,at,next,previous,delay}=frame(words,cursor,mode,wpm);
  const complete=cursor>=words.length;
  const timed=mode!=='scroll'&&mode!=='page';
  useEffect(()=>{
    const sub=AppState.addEventListener('change',state=>{if(state!=='active')play(false);});
    return ()=>sub.remove();
  },[]);
  useEffect(()=>{
    if(!playing) return;
    if(!focused||paused||!timed||complete||open){play(false);return;}
    const task=setTimeout(()=>go(next),delay);
    return ()=>clearTimeout(task);
  },[playing,focused,paused,timed,complete,open,next,delay]);
  const move=(pos:number)=>{play(false);go(pos);};
  const style={fontFamily:serif,fontSize:size,lineHeight:Math.round(size*(spaced?1.86:1.55)),letterSpacing:spaced?1.2:0};
  const page=words.slice(start,end);
  return <View style={{gap:12}}>
    <View style={[u.between,{flexWrap:'wrap'}]}>
      <Link icon="options-outline" label={'Lectura · '+modes[mode]} run={()=>expand(!open)}/>
      <Text style={u.note}>{mode==='scroll'?words.length+' palabras':mode==='page'?
        'Página '+(1+start/60)+' de '+Math.ceil(words.length/60):(mode==='guide'?at+1:end)+' / '+words.length}</Text>
    </View>
    {open&&<View style={[u.row,{flexWrap:'wrap'}]}>
      {(Object.keys(modes) as ReadingMode[]).map(key=><Pressable key={key} accessibilityRole="button"
        aria-pressed={mode===key} accessibilityState={{selected:mode===key}} onPress={()=>{move(at);setMode(key);expand(false);}}
        style={{backgroundColor:mode===key?accent:tint,paddingHorizontal:13,minHeight:44,borderRadius:15,justifyContent:'center'}}>
        <Text style={{fontFamily:font.body,color:mode===key?'white':accent}}>{modes[key]}</Text>
      </Pressable>)}
    </View>}
    {mode==='scroll'?text.split(/\n\s*\n/).map((p,i)=><Text key={i} selectable style={[u.body,style]}>{p}</Text>):
      <View style={[u.card,{minHeight:timed?136:0,justifyContent:'center'}]}>
        <Text selectable style={[u.body,style,mode!=='page'&&mode!=='guide'&&{textAlign:'center'}]}>
          {mode==='guide'?page.map((word,i)=><Text key={i} style={start+i===at?{backgroundColor:'#FBE49B',color:'#17352B'}:undefined}>{word}{' '}</Text>):page.join(' ')}
        </Text>
      </View>}
    {mode!=='scroll'&&<View style={[u.between,{flexWrap:'wrap'}]}>
      <Link icon="chevron-back" label="Anterior" run={()=>move(previous)}/>
      {timed&&<Link icon={playing?'pause':complete?'refresh':'play'} label={playing?'Pausa':complete?'Repetir':'Leer'}
        run={()=>{if(complete)go(0);play(!playing);expand(false);}}/>}
      <Link icon={next>=words.length?'refresh':'chevron-forward'} label={next>=words.length?'Inicio':'Siguiente'}
        run={()=>move(next>=words.length?0:next)}/>
    </View>}
    {timed&&<View style={[u.between,{flexWrap:'wrap'}]}>
      <Link icon="remove" label="Más lento" run={()=>speed(Math.max(80,wpm-20))}/>
      <Text style={u.note}>{wpm} ppm</Text>
      <Link icon="add" label="Más rápido" run={()=>speed(Math.min(400,wpm+20))}/>
    </View>}
  </View>;
}
