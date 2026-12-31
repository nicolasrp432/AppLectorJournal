import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ImageBackground, Linking, Platform, Pressable, Text, View, StyleSheet } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../lib/supabase';
import { classroomOrigin, connectRoom } from '../../lib/academyBridge';
import { useTrail } from '../../store/useTrail';
import { Icon } from '../ui/Icon';
import { font } from './ui';
import { chapters } from '../../lib/academyOutline';

const tabs=[['foco','Reloj','timer'],['habitos','Hábitos','calendar-outline'],['formacion','Clases','play-circle-outline'],['progreso','Progreso','stats-chart-outline']] as const;
type Panel=typeof tabs[number][0];
type Day={d:string;minutes:number;goal:number;review:boolean;planned?:boolean};
type Preview={returnToday?:boolean;uid:string;today:string;enabled:boolean;unavailable?:boolean;club?:boolean;
 summary?:{minutes:number;goal:number;streak:number;pending:number};done?:number[];calendar?:Day[];
 video?:{last:number|null;items:Record<string,{seconds?:number;ended?:boolean}>}|null};
const ink='#173E34',muted='#496559',green='#DFF59F';
const stamp=(time:number)=>Math.floor(time/60)+':'+String(time%60).padStart(2,'0');
const localDay=(t:Date)=>[t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-');
const enter=(vista:string)=>Platform.OS==='web'?router.push({pathname:'/aula',params:{vista}}):void Linking.openURL('https://lectorapp.space/aula?vista='+encodeURIComponent(vista));

// The compact clock is the classroom clock. It never keeps a second timer or token.
function FocusClock({uid,refresh}:{uid:string;refresh:()=>void}){
 const frame=useRef<HTMLIFrameElement>(null);
 const channel=useRef<ReturnType<typeof connectRoom>|null>(null);
 useEffect(()=>{
  if(Platform.OS!=='web')return;
  const receive=(e:MessageEvent)=>{
   if(e.origin!==classroomOrigin||!frame.current||e.source!==frame.current.contentWindow)return;
   if(e.data==='ll:focus-saved')refresh()
  };
  window.addEventListener('message',receive);
  return ()=>{window.removeEventListener('message',receive);channel.current?.close();channel.current=null}
 },[uid,refresh]);
 if(Platform.OS!=='web')return null;
 return <iframe ref={frame} title="Reloj de lectura" src={classroomOrigin+'/api/aula?action=portal#foco'}
  style={{width:'100%',height:490,display:'block',border:0,borderRadius:17}} referrerPolicy="no-referrer"
  onLoad={e=>{
   const peer=e.currentTarget.contentWindow;if(!peer)return;
   channel.current?.close();channel.current=connectRoom(peer,uid,()=>enter('entrenador'))
  }}/>;
}

export function CoachLink(){
 const owner=useTrail(s=>s.owner);
 const [snapshot,setSnapshot]=useState<Preview>();
 const [panel,setPanel]=useState<Panel>();
 const [picked,setPicked]=useState<string>();
 const [chapter,setChapter]=useState<number>();
 const [reload,recheck]=useState(0);
 const refreshClock=useCallback(()=>recheck(n=>n+1),[]);
 const guest=!owner||owner==='guest'||owner==='local';
 // Tabs stay mounted. Release the hidden frame and its alarms on blur.
 // The synced session keeps its start time independently of this view.
 useFocusEffect(useCallback(()=>{
  return ()=>setPanel(current=>current==='foco'?undefined:current)
 },[owner]));
 useFocusEffect(useCallback(()=>{
  if(guest||!owner||Platform.OS!=='web')return;
  const controller=new AbortController();
  let seq=0;
  async function check(uid:string){
   const id=++seq,today=localDay(new Date());
   try{
    const {data:{session}}=await supabase.auth.getSession();
    if(!session||session.user.id!==uid)return;
    const res=await fetch(classroomOrigin+'/api/aula?action=access&preview=1&day='+today,{headers:{Authorization:'Bearer '+session.access_token},cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal});
    if(!res.ok)throw Error();
    const response=await res.json();
    if(!controller.signal.aborted&&id===seq)setSnapshot({...response,uid,today})
   }catch{if(!controller.signal.aborted&&id===seq)setSnapshot(old=>old?.uid===uid&&old.enabled?old:{uid,today,enabled:false,unavailable:true})}
  }
  const refresh=()=>{if(!document.hidden)void check(owner)};
  refresh();document.addEventListener('visibilitychange',refresh);
  return ()=>{controller.abort();document.removeEventListener('visibilitychange',refresh)}
 },[owner,guest,reload]));
 const access=snapshot&&snapshot.uid===owner?snapshot:undefined;
 const s=access?.summary;
 const video=access?.video;
 const done=access?.done||[];
 const days=access?.calendar||[];
 const today=access?.today||localDay(new Date());
 const date=new Date(today+'T12:00:00');
 const offset=(new Date(date.getFullYear(),date.getMonth(),1).getDay()+6)%7;
 const selected=days.find(x=>x.d===(picked||today.slice(-2)));
 const visible=!!access?.enabled&&!!s;
 const rows=chapters.flatMap(m=>m.lessons).filter(l=>video||l.day!==0);
 const watched=rows.filter(l=>video?.items[l.day]?.ended).length;
 const resume=video?.last;
 const next=rows.find(l=>l.day===resume&&!video?.items[l.day]?.ended)||rows.find(l=>video?!video.items[l.day]?.ended:!done.includes(l.day))||rows[0];
 const expanded=chapter??Math.max(0,chapters.findIndex(m=>m.lessons.some(l=>l.day===next?.day)));
 const action=(view:string,label:string)=>(
  <Pressable accessibilityRole="button" onPress={()=>enter(view)} style={({pressed})=>[u.row,{justifyContent:'space-between',minHeight:46,opacity:pressed?.6:1}]}>
   <Text style={u.strong}>{label}</Text><Icon name="arrow-forward" size={18} color={ink}/>
  </Pressable>
 );
 const primary=access?.unavailable?'Reintentar':guest?'Iniciar sesión':visible?(access?.returnToday?'Retomar':'Entrenador'):access?'Ver el pack':'Abrir mi espacio';
 return <View style={u.card}>
  <ImageBackground source={{uri:classroomOrigin+'/assets/lectura/alba.webp'}} resizeMode="cover" style={{backgroundColor:'#143B31'}}>
   <LinearGradient colors={['#09281EF5','#102F24BD','#11322505']} locations={[0,.41,1]} start={{x:0,y:.5}} end={{x:1,y:.5}} style={u.hero}>
    <Pressable onPress={()=>enter('espacio')} accessibilityRole="button" accessibilityLabel="Abrir mi Academia" style={{maxWidth:'77%',gap:4}}>
     <Text style={u.kicker}>LECTORLAB   /   ACADEMIA</Text>
     <Text style={u.heading}>Mi lectura</Text>
     {visible&&<Text style={u.detail}>{s.minutes} / {s.goal} min hoy</Text>}
    </Pressable>
    <View style={[u.row,{flexWrap:'wrap'}]}>
     <Pressable accessibilityRole="button" onPress={()=>access?.unavailable?recheck(n=>n+1):access&&!visible&&!guest?void Linking.openURL('https://lectorlab.space/tienda/despues-de-leer/'):enter(visible&&!access?.returnToday?'entrenador':'espacio')} style={u.cta}>
      <Text style={u.strong}>{primary}</Text><Icon name="arrow-forward" color={ink} size={16}/>
     </Pressable>
     {access?.club&&<Pressable accessibilityRole="button" accessibilityLabel="Club de Peter" onPress={()=>enter('club')} style={u.club}><Text style={[u.strong,{color:'white'}]}>Club</Text></Pressable>}
    </View>
   </LinearGradient>
  </ImageBackground>
  {visible?<View style={{padding:7}}>
   <View style={{flexDirection:'row',gap:4}}>
    {tabs.map(([key,label,icon])=><Pressable key={key} accessibilityRole="button" accessibilityState={{expanded:panel===key}} onPress={()=>setPanel(panel===key?undefined:key)} style={({pressed})=>[u.tab,(pressed||panel===key)&&{backgroundColor:'#DFECDC'}]}>
     <Icon name={icon} size={19} color={ink}/><Text numberOfLines={1} adjustsFontSizeToFit style={[u.strong,{fontSize:12}]}>{label}</Text>
    </Pressable>)}
   </View>
   {!!panel&&<View style={[u.inside,panel==='foco'&&{paddingHorizontal:0,paddingTop:8,width:'100%',maxWidth:540,alignSelf:'center'}]}>
    {panel==='foco'&&access?.uid&&<>
     <FocusClock key={access.uid} uid={access.uid} refresh={refreshClock}/>
     <View style={{paddingHorizontal:10}}>{action('entrenador','Abrir entrenador')}</View>
    </>}
    {panel==='habitos'&&<>
     <View style={[u.row,{justifyContent:'space-between'}]}><Text style={[u.strong,{textTransform:'capitalize'}]}>{date.toLocaleDateString('es-ES',{month:'long',year:'numeric'})}</Text><Text style={u.note}>{s.streak} {s.streak===1?'día':'días'} de racha</Text></View>
     <View style={{flexDirection:'row',flexWrap:'wrap',marginVertical:8}}>
      {'LMXJVSD'.split('').map((l,i)=><Text key={i} style={[u.note,{width:'14.285%',textAlign:'center',paddingVertical:6}]}>{l}</Text>)}
      {Array.from({length:offset},(_,i)=><View key={'s'+i} style={u.cell}/>)}
      {days.map(x=><Pressable key={x.d} accessibilityRole="button" accessibilityState={{selected:x===selected}} accessibilityLabel={Number(x.d)+', '+x.minutes+' minutos'+(x.review?', con repaso':'')+(x.planned?', lectura prevista':'')} onPress={()=>setPicked(x.d)} style={u.cell}>
       <View style={[u.day,{backgroundColor:x.minutes>=x.goal?ink:x.minutes?'#DFEBDC':'transparent',borderColor:x===selected?'#C77941':'transparent'}]}>
        <Text style={[u.strong,{color:x.minutes>=x.goal?'white':ink}]}>{+x.d}</Text>
        {x.review&&<View style={u.dot}/>}
        {x.planned&&<View style={{position:'absolute',right:-2,top:-2}}><Icon name="bookmark" color="#AB5226" size={11}/></View>}
       </View>
      </Pressable>)}
     </View>
     {selected&&<Text accessibilityLiveRegion="polite" style={u.note}>{selected.d===today.slice(-2)?'Hoy':'Día '+Number(selected.d)} · {selected.minutes} / {selected.goal} min{selected.review?' · Repaso':''}{selected.planned?' · Lectura prevista':''}</Text>}
     {action('habitos','Abrir calendario')}
    </>}
    {panel==='formacion'&&<>
     <Text style={[u.strong,{fontSize:17}]}>Leer con criterio</Text>
     <Text style={u.note}>{video?watched+' de 23 vídeos':done.length+' de 22 prácticas'}</Text>
     {chapters.map((m,i)=><View key={m.title}>
      <Pressable accessibilityRole="button" accessibilityState={{expanded:i===expanded}} onPress={()=>setChapter(i===expanded?-1:i)} style={u.module}>
       <Text style={[u.strong,{flex:1}]}>{m.title}</Text><Icon name={i===expanded?'chevron-up':'chevron-down'} size={17} color={ink}/>
      </Pressable>
      {i===expanded&&m.lessons.filter(l=>video||l.day!==0).map(l=>{
       const v=video?.items[l.day],seen=video?v?.ended:done.includes(l.day);
       return <Pressable key={l.day} accessibilityRole="button" onPress={()=>enter('clase-'+l.day)} style={[u.row,{paddingHorizontal:6,minHeight:46,paddingVertical:6}]}>
        <Icon name={seen?'checkmark-circle':'play-circle-outline'} size={19} color={seen?'#318259':ink}/>
        <Text style={[u.note,{flex:1}]}>{l.title}</Text>
        {!!v?.seconds&&!seen&&<Text style={u.note}>{stamp(v.seconds)}</Text>}
       </Pressable>
      })}
     </View>)}
     {action('formacion','Toda la formación')}
    </>}
    {panel==='progreso'&&<>
     {([...(video?[['Vídeos',watched,23] as const]:[]),['Prácticas',done.length,22] as const,['Lectura de hoy',s.minutes,s.goal] as const]).map(([label,n,total])=><View key={label} style={{gap:6,marginBottom:15}}>
      <View style={u.row}><Text style={[u.strong,{flex:1}]}>{label}</Text><Text style={u.note}>{n} / {total}{label==='Lectura de hoy'?' min':''}</Text></View>
      <View style={u.bar}><View style={{height:7,backgroundColor:'#32775A',width:(Math.min(100,n/total*100)+'%') as `${number}%`}}/></View>
     </View>)}
     <Text style={u.note}>{s.pending===1?'1 repaso pendiente':s.pending+' repasos pendientes'}</Text>
     <Pressable accessibilityRole="button" onPress={()=>enter('pasaporte')} style={({pressed})=>[u.row,{backgroundColor:ink,borderRadius:17,marginTop:14,padding:15,gap:12,opacity:pressed?.82:1}]}>
      <Icon name="stats-chart-outline" size={22} color="#FFBC8E"/>
      <View style={{flex:1,gap:3}}>
       <Text style={[u.strong,{color:'#FFF9ED'}]}>Pasaporte de transformación</Text>
       <Text style={[u.note,{color:'#DAE9DE'}]}>Ver mi evolución y compartir logros</Text>
      </View>
      <Icon name="arrow-forward" size={18} color="#FFF9ED"/>
     </Pressable>
     {action('progreso','Ver estadísticas')}{action('biblioteca','Mis apuntes')}
    </>}
   </View>}
  </View>:!guest&&access&&!access.unavailable?<View style={{paddingHorizontal:16}}>{action('formacion','Comprobar mi acceso')}</View>:null}
 </View>
}
const u=StyleSheet.create({
 card:{backgroundColor:'#FFFEF9',borderRadius:23,overflow:'hidden',borderWidth:1,borderColor:'#DBE2D6'},
 hero:{padding:19,gap:16},row:{flexDirection:'row',gap:8,alignItems:'center'},
 heading:{fontFamily:font.bodyBold,fontSize:26,letterSpacing:-.8,color:'#FFFDF5'},
 kicker:{fontFamily:font.bodyBold,fontSize:10,letterSpacing:1.15,color:'#E7F5CD'},
 detail:{fontFamily:font.bodyLight,color:'#FFFEF8',fontSize:14},
 cta:{flexDirection:'row',alignItems:'center',gap:6,minHeight:44,paddingHorizontal:15,backgroundColor:green,borderRadius:14},
 club:{minHeight:44,justifyContent:'center',paddingHorizontal:15,backgroundColor:'#13382ED9',borderRadius:14,borderWidth:1,borderColor:'#FFFFFF6B'},
 tab:{flex:1,minHeight:60,alignItems:'center',justifyContent:'center',borderRadius:15,gap:4},
 strong:{fontFamily:font.bodyBold,fontSize:13,color:ink},note:{fontFamily:font.bodyLight,fontSize:14,color:muted,lineHeight:20},
 inside:{paddingHorizontal:11,paddingTop:16,borderTopWidth:1,borderTopColor:'#E2E9DE',marginTop:8},
 cell:{width:'14.285%',minHeight:40,alignItems:'center',justifyContent:'center'},
 day:{width:32,height:32,borderRadius:16,borderWidth:2,alignItems:'center',justifyContent:'center'},
 dot:{width:6,height:6,borderRadius:4,backgroundColor:'#E18D55',position:'absolute',bottom:-1,right:1},
 module:{flexDirection:'row',alignItems:'center',gap:9,minHeight:48,borderTopWidth:1,borderTopColor:'#E2E9DE',marginTop:4},
 bar:{height:7,borderRadius:20,overflow:'hidden',backgroundColor:'#E2EBDE'}
});
