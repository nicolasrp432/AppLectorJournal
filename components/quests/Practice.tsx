import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { editions } from '../../constants/editions';
import { EditionCard, Newsroom } from './Newsroom';
import { useEdition } from './useEdition';
import { QUESTS } from '../../constants/quests';
import { EXERCISES } from '../../constants/exercises';
import { labs } from '../../lib/labs';
import { games } from '../../lib/warmups';
import { AIChatbot } from '../ui/AIChatbot';
import { Guide } from './Guide';
import { ExerciseDemo } from './ExerciseDemo';
import { ClassicWarmup } from './ClassicWarmup';
import { Lab } from './Lab';
import { Tutor } from './Tutor';
import { useAppearance } from './useAppearance';
import { Link, Reveal, font, ink, u, useReduced } from './ui';

const classics:Record<string,string>={
  reading_test:'Ritmo y detalle',focus_circle:'Pausa de enfoque',schulte:'Tabla de Schulte',
  reading:'Lectura por bloques',wordspan:'Cadena de palabras',loci:'Palacio de la memoria',
  comprehension:'Comprensión',freereading:'Lectura libre',boss:'Reto combinado',
};

export function Practice({initial,onClose}:{initial?:string;onClose:()=>void}){
  const [id,choose]=useState(initial);
  const {data,send,temporary}=useEdition();
  const [news,enter]=useState(false);
  const edition=news?data?.current:undefined;
  const [classic,change]=useState(false);
  const [tutor,chat]=useState(false);
  const reduced=useReduced();
  const wide=useWindowDimensions().width>=980;
  const {accent,paper,tint,guest}=useAppearance();
  const quest=QUESTS.find(item=>item.id===(edition?editions[edition.index].id:id));
  const items=classic?Object.keys(games):QUESTS.map(q=>q.id);
  const goBack=()=>{
    if(tutor) chat(false);
    else if(edition){
      if(edition.stage===2&&edition.results.length===3)send({type:'next'});
      enter(false);
    }
    else if(id&&!initial)choose(undefined);
    else onClose();
  };
  return <Modal visible animationType={reduced?'none':'fade'} onRequestClose={goBack}>
    <SafeAreaView style={{flex:1,backgroundColor:paper}}>
      <KeyboardAvoidingView style={{flex:1,display:tutor?'none':'flex'}} behavior={Platform.OS==='ios'?'padding':undefined}>
        <View style={[u.between,{paddingHorizontal:16,paddingVertical:8,alignSelf:'center',maxWidth:1140,width:'100%'}]}>
          <Link icon="arrow-back" label={initial?'Volver al valle':id||edition?'Ejercicios':'Ruta'} run={goBack}/>
          {(id||edition)?<Link icon="chatbubble-ellipses-outline" label="Tutor" run={()=>{if(edition)send({type:"assist"});chat(true);}}/>:
            <Text style={u.note}>Sin puntuación</Text>}
        </View>
        {edition?<Newsroom key={edition.index+'-'+edition.stage} r={edition} send={send} temporary={temporary}
          close={goBack} practice={key=>{goBack();change(!!games[key]);choose(key);}} another={()=>{send({type:'next'});send({type:'start'});}}/>:
        quest?<Lab key={quest.id} id={quest.id} done={goBack} doneLabel={initial?'Volver al valle':'Ver ejercicios'}/>:
        id?<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{width:'100%',maxWidth:650,alignSelf:'center',paddingHorizontal:16,paddingBottom:50,gap:16}}>
          <View style={u.between}>
            <Text style={[u.h1,{flex:1}]}>{classics[id]}</Text>
            <Guide name={EXERCISES[id].mascot} size={65} interactive/>
          </View>
          <ExerciseDemo id={id}/>
          <ClassicWarmup id={id} defaultOpen/>
          <Link label="Elegir otro ejercicio" run={goBack} icon="grid-outline"/>
        </ScrollView>:
        <ScrollView contentContainerStyle={{width:'100%',maxWidth:wide?1110:660,alignSelf:'center',paddingHorizontal:18,paddingBottom:46,gap:18}}>
          <View style={[u.between,{marginTop:wide?18:0}]}>
            <View style={{flex:1,gap:6}}>
              <Text style={u.label}>Práctica libre</Text>
              <Text style={[u.h1,wide&&{fontSize:47,lineHeight:52}]} accessibilityRole="header">Elige un ejercicio</Text>
            </View>
            <Guide name={classic?'memo':'swift'} size={wide?80:60} interactive/>
          </View>
          {data&&<EditionCard archive={data} open={()=>{send({type:'start'});enter(true);}}/>}
          <Text style={u.note}>Practica a tu ritmo. Los casos se guardan en este dispositivo y no cambian tus XP ni tu racha.</Text>
          <View style={[u.row,{padding:4,borderRadius:16,backgroundColor:tint,alignSelf:wide?'flex-start':'stretch'}]}>
            {['Retos · 7','Clásicos · 9'].map((label,i)=>{
              const active=classic===(i===1);
              return <Pressable key={label} accessibilityRole="button" accessibilityState={{selected:active}}
                onPress={()=>change(i===1)} style={[wide?{width:180}:{flex:1},{minHeight:46,borderRadius:13,alignItems:'center',justifyContent:'center',backgroundColor:active?accent:'transparent'}]}>
                <Text style={{fontFamily:font.bodyBold,color:active?'white':ink,fontSize:15}}>{label}</Text>
              </Pressable>;
            })}
          </View>
          <Reveal key={String(classic)} reduced={reduced} style={{flexDirection:wide?'row':'column',flexWrap:'wrap',gap:12}}>
            {items.map((key,i)=>{
              const label=classic?classics[key]:labs[key].title;
              const skill=classic?games[key](false).title:QUESTS[i].skill;
              const bg=['#E2EDD6','#FAE6D1','#E3EDF6','#F8EFCF','#F0E7F7'][i%5];
              return <Pressable key={key} accessibilityRole="button" accessibilityLabel={label}
                onPress={()=>choose(key)} style={({pressed})=>[u.card,u.row,wide&&{width:'49%',minHeight:102},
                  {padding:15,gap:13,backgroundColor:pressed?tint:'#FFFEFA'}]}>
                <View style={{width:45,height:45,alignItems:'center',justifyContent:'center',borderRadius:15,backgroundColor:bg}}>
                  <Text style={{color:ink,fontFamily:font.headingBold,fontSize:18}}>0{i+1}</Text>
                </View>
                <View style={{flex:1,gap:3}}>
                  <Text style={[u.body,{fontFamily:font.bodyBold,fontSize:17}]}>{label}</Text>
                  <Text style={u.note}>{skill}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={accent}/>
              </Pressable>;
            })}
          </Reveal>
        </ScrollView>}
      </KeyboardAvoidingView>
      {tutor&&(quest?<Tutor quest={quest} step="lab" guest={guest} onClose={goBack}/>:
        <AIChatbot exerciseId={id} mode="modal" guest={guest} onClose={goBack}/>)}
    </SafeAreaView>
  </Modal>;
}
