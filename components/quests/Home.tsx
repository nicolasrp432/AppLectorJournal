import React, { useState } from 'react';
import { View, Text, Modal, ScrollView, Pressable, useWindowDimensions, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { QUESTS } from '../../constants/quests';
import { dueAt, optionOrder, recommendation, summary } from '../../lib/trail';
import { useTrail } from '../../store/useTrail';
import { Button, Link, Meter, Reveal, font, ink, paper, sub, teal, u, useNow, useReduced } from './ui';
import { Valley } from './Valley';
import Progress from './Progress';
import { Mission } from './Mission';

export function Home({guest=false}:{guest?:boolean}){
  const {trail, ready, send, error, owner} = useTrail();
  const stats=summary(trail);
  const scroll=React.useRef<ScrollView>(null);
  const [selected,setSelected]=useState<string>();
  const [playing,setPlaying]=useState(false);
  const [showStats,setShowStats]=useState(false);
  const {width,height}=useWindowDimensions();
  const desktop=width>=1030, compact=width<410;
  const reduced=useReduced();
  const focused=useIsFocused();
  const now=useNow();
  const recommended=recommendation(trail,now);
  const id=trail.draft?.id ?? selected ?? recommended ?? QUESTS[0].id;
  const idx=QUESTS.findIndex(q=>q.id===id);
  const quest=QUESTS[idx];
  const entry=trail.records[id];
  const review=trail.draft ? trail.draft.mode==='review' : !!entry && dueAt(entry)<=now;
  const allDone = stats.completed===QUESTS.length;
  const resume=!!trail.draft;
  const start=()=>{
    if(!resume) send({type:'start', id, now:Date.now(), order:optionOrder(quest.options.length)});
    setPlaying(true);
  };
  if(!ready || (guest && owner !== 'guest')) return <View style={{flex:1,justifyContent:'center'}}><ActivityIndicator color={teal}/></View>;
  return <SafeAreaView style={{flex:1,backgroundColor:paper}} edges={guest?['top','left','right','bottom']:['top','left','right']}>
    <ScrollView ref={scroll} contentContainerStyle={{width:'100%',maxWidth:guest?1080:1040,alignSelf:'center',paddingHorizontal:desktop?36:16,paddingTop:desktop?28:10,paddingBottom:32,gap:desktop?26:14}}>
      <View style={u.between}>
        <View style={u.row}>
          <View style={{borderRadius:12,backgroundColor:teal,padding:7}}><Ionicons name="book" color="white" size={21}/></View>
          <Text style={{fontFamily:font.heading,fontSize:23,letterSpacing:-0.8,color:ink}}>LectorApp</Text>
        </View>
        {guest?<Link label="Entrar" icon="person-circle-outline" run={()=>router.push('/(auth)/login')}/>:
          <Link label="Mi perfil" icon="person-circle" run={()=>router.navigate('/(tabs)/perfil')}/>}
      </View>
      <View style={{flexDirection:desktop?'row':'column',alignItems:desktop?'flex-start':'stretch',gap:desktop?24:16}}>
        <View style={desktop?{flex:1.55}:{width:'100%',maxWidth:620,alignSelf:'center'}}>
          <View style={[u.card,{padding:0,overflow:'hidden',gap:0,borderColor:'#CCE1E7'}]}>
            <Valley size={desktop?195:Math.max(104,Math.min(166,Math.round(height*0.18)))} reduced={reduced||playing||showStats||!focused} done={allDone&&!review}/>
            <View style={{padding:desktop?28:18,gap:12}}>
              <Reveal key={id+(review?'review':'')} reduced={reduced} style={{gap:9}}>
                <View style={u.row}>
                  <Ionicons name={review?'time':'compass'} size={17} color={teal}/>
                  <Text style={[u.label,{flexShrink:1}]}>{review?'Repaso de memoria':entry?'Práctica libre':'Misión '+(idx+1)} · {review?'1 min':'3 min'}</Text>
                </View>
                <Text accessibilityRole="header" style={[u.h1,desktop?{fontSize:41,lineHeight:47}:compact?{fontSize:27,lineHeight:31}:null]}>{quest.title}</Text>
                <Text style={u.body}>{resume?'Guardamos el paso en el que te quedaste.':review?'Focus tiene una pregunta para ti. ¿Qué recuerdas sin volver a leer?':quest.hook}</Text>
              </Reveal>
              <Button run={start} label={resume?(review?'Continuar repaso':'Continuar misión'):review?'Recordar sin mirar':entry?'Practicar otra vez':'Empezar misión'}/>
              {resume && <Text style={u.note}>Termina o descarta esta misión para elegir otra.</Text>}
            </View>
          </View>
          {guest && <View style={[u.row,{justifyContent:'center',marginTop:6,flexWrap:'wrap',gap:2}]}>
            <Link label="Mi progreso" icon="stats-chart-outline" run={()=>setShowStats(true)}/>
            <Text style={u.note}>·</Text>
            <Link label="Crear cuenta" run={()=>router.push('/(auth)/register')}/>
          </View>}
        </View>
        <View style={[desktop?{flex:1}:{width:'100%',maxWidth:620,alignSelf:'center'},{gap:12}]}>
          <View style={[u.card,{gap:13,padding:desktop?21:17}]}>
            <View style={u.between}>
              <Text style={u.label}>Expedición 01</Text>
              <View style={u.row}><Ionicons name="star" color="#E3910D" size={19}/><Text style={[u.body,{fontFamily:font.heading}]}>{stats.stars}</Text></View>
            </View>
            <Text style={u.h2}>{allDone?'¡Valle explorado!':'El valle de las pistas'}</Text>
            <View style={u.row}><Meter value={stats.completed/QUESTS.length}/><Text style={u.note}>{stats.completed} de {QUESTS.length}</Text></View>
            {QUESTS.map((q,i)=>{
              const done=trail.records[q.id], pending=done&&dueAt(done)<=now;
              const active=q.id===id, disabled=resume&&!active;
              return <Pressable key={q.id} accessibilityRole="button" disabled={disabled}
                accessibilityState={{selected:active,disabled}} accessibilityLabel={`Misión ${i+1}, ${q.title}${pending?', repaso pendiente':done?', completada':''}`}
                onPress={()=>{if(active) start(); else {setSelected(q.id); scroll.current?.scrollTo({y:0,animated:!reduced});}}}
                style={({pressed})=>[u.row,{gap:11,paddingVertical:6,paddingHorizontal:9,minHeight:52,borderRadius:16,
                  borderWidth:1.5,borderColor:active?'#8CD4BF':'transparent',backgroundColor:active?'#E2F8EE':pressed?'#EFF4F9':'transparent',opacity:disabled?0.65:1}]}>
                <View style={{borderRadius:18,width:34,height:35,alignItems:'center',justifyContent:'center',backgroundColor:pending?'#FFE8A2':active||done?teal:'#EAF0F7',
                  borderBottomWidth:3,borderColor:pending?'#EDC661':active||done?'#075247':'#D2DDEB'}}>
                  {done?<Ionicons name={pending?'time':'checkmark'} size={19} color={pending?ink:'white'}/>:<Text style={{fontFamily:font.heading,color:active?'white':sub,fontSize:16}}>{i+1}</Text>}
                </View>
                <View style={{flex:1}}><Text style={{fontFamily:font.headingBold,fontSize:16,color:ink}}>{q.title}</Text>
                {(active||pending)&&<Text style={{fontFamily:font.bodyLight,color:teal,fontSize:13}}>{pending?'Repaso disponible':q.skill}</Text>}</View>
                {active&&<Ionicons name="play" size={17} color={teal}/>}
              </Pressable>;
            })}
            <Text style={u.note}>Cada misión y cada repaso programado te dan una estrella. Puedes equivocarte y seguir jugando.</Text>
          </View>
          {!guest && <View style={[u.row,{flexWrap:'wrap',justifyContent:'space-between'}]}>
            <Link label="Ruta clásica" icon="map-outline" run={()=>router.navigate('/(tabs)/clasica')}/>
            <Link label="Mis tarjetas" icon="albums-outline" run={()=>router.push('/flashcards' as never)}/>
          </View>}
          <Text style={u.note}>{error?'No se ha podido guardar. Esta partida es temporal.':guest?'Modo invitado. El avance queda en este dispositivo, separado de tu cuenta.':'Las misiones se guardan en este dispositivo.'}</Text>
        </View>
      </View>
    </ScrollView>
    {guest&&showStats&&<Modal visible animationType={reduced?'none':'fade'} onRequestClose={()=>setShowStats(false)}>
      <Progress onBack={()=>setShowStats(false)}/>
    </Modal>}
    {playing&&<Mission reduced={reduced} onClose={()=>{setPlaying(false);setSelected(undefined);}}/>}
  </SafeAreaView>;
}
