import React, { useRef, useState } from 'react';
import { View, Text, Modal, ScrollView, Pressable, useWindowDimensions, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { challenge, expeditionXP } from '../../lib/expedition';
import { QUESTS } from '../../constants/quests';
import { dueAt, optionOrder, recommendation, summary } from '../../lib/trail';
import { activityReport } from '../../lib/activity';
import { useTrail } from '../../store/useTrail';
import { useProfileStore } from '../../store/useProfileStore';
import { useSessionStore } from '../../store/useSessionStore';
import { Button, Link, Meter, Reveal, font, ink, sub, teal, u, useNow, useReduced } from './ui';
import { Valley } from './Valley';
import { Guide, Wordmark } from './Guide';
import { Intro } from './Intro';
import { Practice } from './Practice';
import { Mission } from './Mission';
import { Collection } from './Collection';
import { useAppearance } from './useAppearance';

export function Home(){
  const {trail,ready,send,error,owner}=useTrail();
  const stats=summary(trail);
  const scroll=useRef<ScrollView>(null);
  const [selected,setSelected]=useState<string>();
  const [panel,setPanel]=useState<'play'|'tour'|'shop'|'practice'>();
  const {width,height}=useWindowDimensions();
  const desktop=width>=980;
  const reduced=useReduced();
  const now=useNow();
  const look=useAppearance();
  const {accent,tint,paper,guest}=look;
  const profile=useProfileStore(s=>s.profile);
  const sessions=useSessionStore(s=>s.sessions);
  const report=activityReport(trail,owner,sessions,Math.max(now,Date.now()));
  const name=!guest&&profile?.id===owner?profile?.name?.trim().split(' ')[0]:'';
  const recommended=recommendation(trail,now);
  const id=trail.draft?.id??selected??recommended??QUESTS[0].id;
  const idx=QUESTS.findIndex(q=>q.id===id);
  const quest=QUESTS[idx];
  const entry=trail.records[id];
  const review=trail.draft?trail.draft.mode==='review':!!entry&&dueAt(entry)<=now;
  const resume=!!trail.draft;
  const start=()=>{
    if(!resume) send({type:'start',id,now:Date.now(),order:optionOrder(quest.options.length)});
    setPanel('play');
  };
  if(!ready) return <ActivityIndicator color={teal}/>;
  if(!guest&&!trail.introduced&&!resume&&!stats.completed)
    return <Intro welcome={false} done={()=>send({type:'introDone'})}/>;
  const choose=(qid:string)=>{
    if(qid===id) {start();return;}
    setSelected(qid);
    scroll.current?.scrollTo({y:0,animated:!reduced});
  };
  return <SafeAreaView style={{flex:1,backgroundColor:paper}} edges={['top','left','right']}>
    <ScrollView ref={scroll} contentContainerStyle={{width:'100%',maxWidth:desktop?1230:650,alignSelf:'center',paddingHorizontal:desktop?48:19,paddingVertical:desktop?25:10,paddingBottom:36,gap:desktop?28:14}}>
      <View style={u.between}>
        <Wordmark/>
        <View style={u.row}>
          {guest?<Link label="Entrar" run={()=>router.push('/(auth)/login')}/>:look.badge?<Text style={u.note}>{look.badge.title}</Text>:null}
          <Pressable onPress={()=>guest?setPanel('shop'):router.navigate('/(tabs)/perfil')} accessibilityRole="button"
            accessibilityLabel={guest?'Personalizar':'Mi perfil'} style={{backgroundColor:tint,borderRadius:25,padding:5}}>
            <Guide name={look.avatar} size={36}/>
          </Pressable>
        </View>
      </View>
      <View style={{flexDirection:desktop?'row':'column',alignItems:desktop?'flex-start':'stretch',gap:desktop?46:17}}>
        <View style={[desktop?{flex:1.55}:{width:'100%'},{gap:desktop?20:14}]}>
          <View style={{gap:6}}>
            <Text style={u.label}>{new Date(now).toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})}</Text>
            <Text accessibilityRole="header" style={[u.h1,desktop&&{fontSize:52,lineHeight:58}]}>{resume?'¿Seguimos?':name?'Hola, '+name+'.':review?'Hora de repasar':stats.completed?'Tu siguiente reto':'Tu primera misión'}</Text>
          </View>
          <View style={[u.card,{padding:0,overflow:'hidden',gap:0}]}>
            <Reveal key={id} reduced={reduced}>
              <Valley id={id} height={desktop?243:Math.min(210,Math.max(121,height*.18))}/>
              <View style={{padding:desktop?26:17,gap:desktop?15:10}}>
                <View style={u.between}>
                  <Text style={u.label}>{review?'Repaso de memoria':entry?'Práctica libre':'Misión 0'+(idx+1)+' / 07'}</Text>
                  <Text style={u.note}>{review?'1 min':'Nivel '+challenge(id).level+' · 3 min'}</Text>
                </View>
                <Text accessibilityRole="header" style={[u.h2,desktop&&{fontSize:36,lineHeight:41}]}>{quest.title}</Text>
                <Text style={u.body}>{resume?(error?'La sesión es temporal.': 'Puedes continuar donde lo dejaste.'):review?'¿Qué recuerdas de esta historia sin volver a leerla?':quest.hook}</Text>
                <Button run={start} label={resume?(review?'Continuar repaso':'Continuar misión'):review?'Recordar sin mirar':entry?'Practicar otra vez':'Empezar misión'}/>
              </View>
            </Reveal>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Practicar ejercicios" onPress={()=>setPanel('practice')}
            style={({pressed})=>[u.row,{minHeight:66,paddingHorizontal:13,borderRadius:15,backgroundColor:pressed?tint:'#FFFEFA',borderWidth:1,borderColor:'#DEDFD5'}]}>
            <Ionicons name="grid-outline" size={20} color={accent}/>
            <View style={{flex:1}}>
              <Text style={{fontFamily:font.bodyBold,color:accent,fontSize:16}}>Practicar ejercicios</Text>
              <Text style={u.note}>7 casos de prensa y 16 ejercicios</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={accent}/>
          </Pressable>
          {resume&&<Text style={u.note}>Termina o descarta esta misión para elegir otra.</Text>}
          {guest&&<Text style={u.note}>Modo invitado · El avance se guarda aquí, separado de tu cuenta.</Text>}
          {error&&<Text accessibilityRole="alert" style={u.note}>No se pudo guardar. Esta partida es temporal.</Text>}
        </View>
        <View style={[desktop?{flex:1}:{width:'100%'},{gap:14}]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Ver mi progreso" onPress={()=>router.navigate('/(tabs)/progreso')}
            style={[u.between,{backgroundColor:tint,padding:15,borderRadius:18}]}>
            <Guide name={report.streak?'joy':'calm'} size={49}/>
            <View style={{flex:1,gap:4}}>
              <Text style={u.label}>Tu actividad</Text>
              <Text style={[u.body,{fontFamily:font.bodyBold}]}>{report.streak?report.streak+(report.streak===1?' día de racha':' días de racha'):'Ver mi progreso'}</Text>
            </View>
            <Ionicons name="stats-chart-outline" size={22} color={accent}/>
          </Pressable>
          <View style={[u.card,{padding:desktop?20:15,gap:12}]}>
            <View style={u.between}>
              <Text style={u.label}>Expedición 01</Text>
              <View style={u.row}><Ionicons name="star" color="#B57108" size={18}/><Text style={u.body}>{stats.stars}</Text></View>
            </View>
            <Text style={u.h2}>{stats.completed===QUESTS.length?'¡Valle explorado!':'El valle de las pistas'}</Text>
            <View style={u.row}><Meter value={stats.completed/QUESTS.length}/><Text style={u.note}>{stats.completed} de {QUESTS.length}</Text></View>
            {QUESTS.map((q,i)=>{
              const done=trail.records[q.id], pending=done&&dueAt(done)<=now;
              const active=q.id===id, disabled=resume&&!active;
              return <Pressable key={q.id} accessibilityRole="button" disabled={disabled}
                accessibilityState={{selected:active,disabled}} accessibilityLabel={'Misión '+(i+1)+', '+q.title+(pending?', repaso pendiente':done?', completada':'')}
                onPress={()=>choose(q.id)}
                style={({pressed})=>[u.row,{gap:11,paddingVertical:5,paddingHorizontal:9,minHeight:49,borderRadius:14,
                  backgroundColor:active||pressed?tint:'transparent',opacity:disabled?0.65:1}]}>
                <View style={{borderRadius:18,width:34,height:34,alignItems:'center',justifyContent:'center',backgroundColor:pending?'#FFE8A2':active||done?accent:'#ECEEE6'}}>
                  {done?<Ionicons name={pending?'time':'checkmark'} size={19} color={pending?ink:'white'}/>:<Text style={{fontFamily:font.bodyBold,color:active?'white':sub,fontSize:15}}>{i+1}</Text>}
                </View>
                <View style={{flex:1}}><Text style={{fontFamily:font.body,fontSize:15,color:ink}}>{q.title}</Text>
                {(active||pending)&&<Text style={{fontFamily:font.bodyLight,color:accent,fontSize:13}}>{pending?'Repaso disponible':q.skill}</Text>}</View>
                {active&&<Ionicons name="play" size={17} color={accent}/>}
              </Pressable>;
            })}
            <Text style={u.note}>{expeditionXP(stats)} XP del valle · Cada misión suma 50 XP y cada repaso programado, 25. Descubre tus colores en Tienda.</Text>
          </View>
          <View style={[u.row,{flexWrap:'wrap',justifyContent:'space-between'}]}>
            <Link label={guest?'Personalizar':'Tienda'} icon="color-palette-outline" run={()=>guest?setPanel('shop'):router.navigate('/(tabs)/tienda')}/>
            <Link label="Ver tour" icon="play-circle-outline" run={()=>setPanel('tour')}/>
            {guest?<Link label="Crear cuenta" icon="person-add-outline" run={()=>router.push('/(auth)/register')}/>:<>
              <Link label="Ruta clásica" icon="map-outline" run={()=>router.navigate('/(tabs)/clasica')}/>
              <Link label="Mis tarjetas" icon="albums-outline" run={()=>router.push('/flashcards' as never)}/>
            </>}
          </View>
        </View>
      </View>
    </ScrollView>
    {(panel==='tour'||panel==='shop')&&<Modal visible animationType={reduced?'none':'fade'} onRequestClose={()=>setPanel(undefined)}>
      {panel==='tour'?<Intro welcome={false} done={()=>setPanel(undefined)}/>:<Collection onBack={()=>setPanel(undefined)}/>}
    </Modal>}
    {panel==='practice'&&<Practice key={owner} onClose={()=>setPanel(undefined)}/>}
    {panel==='play'&&<Mission key={owner} reduced={reduced} onClose={()=>{setPanel(undefined);setSelected(undefined);}}/>}
  </SafeAreaView>;
}
