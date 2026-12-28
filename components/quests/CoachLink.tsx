import React, { useCallback, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { classroomOrigin } from '../../lib/academyBridge';
import { useTrail } from '../../store/useTrail';
import { Icon } from '../ui/Icon';
import { font } from './ui';

export function CoachLink(){
 const owner=useTrail(s=>s.owner);
 const [access,setAccess]=useState<{uid:string;club?:boolean;summary?:{minutes:number;goal:number;streak:number;pending:number}}>();
 useFocusEffect(useCallback(()=>{
  if(!owner||owner==='guest'||Platform.OS!=='web')return;
  const controller=new AbortController();
  async function check(){
   const {data:{session}}=await supabase.auth.getSession();
   if(!session||session.user.id!==owner)return;
   const now=new Date();
   const day=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
   const res=await fetch(classroomOrigin+'/api/aula?action=access&day='+day,{headers:{Authorization:'Bearer '+session.access_token},cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal});
   const response=res.ok?await res.json():null;
   if(!controller.signal.aborted)setAccess(response?.enabled?{uid:owner,club:response.club,summary:response.summary}:undefined);
  }
  void check().catch(()=>{});
  return ()=>controller.abort()
 },[owner]));
 if(!access||access.uid!==owner||!owner)return null;
 const s=access.summary;
 const detail=s?[s.minutes+' / '+s.goal+' min',s.streak?s.streak+(s.streak===1?' día':' días')+' de racha':'',s.pending?s.pending+(s.pending===1?' repaso':' repasos'):'' ].filter(Boolean).join(' · '):'Practica con tus libros';
 return <View style={{backgroundColor:'#123D31',padding:16,borderRadius:20,gap:12}}>
  <View style={{flexDirection:'row',alignItems:'center',gap:6}}>
  <Pressable accessibilityRole="button" onPress={()=>router.push('/aula')} style={{flexDirection:'row',alignItems:'center',gap:9,minHeight:48,flex:1}}>
   <Icon name="sparkles" size={24} color="#D9F599"/>
   <View style={{flex:1,gap:3}}>
    <Text style={{fontFamily:font.bodyBold,fontSize:17,color:'white'}}>Entrenador de lectura</Text>
    <Text style={{fontFamily:font.bodyLight,fontSize:13,color:'#DBE9DC'}}>{detail}</Text>
   </View>
   {!access.club&&<Icon name="chevron-forward" size={20} color="#D9F599"/>}
  </Pressable>
  {access.club&&<Pressable accessibilityRole="button" accessibilityLabel="Club de Peter" onPress={()=>router.push({pathname:'/aula',params:{vista:'club'}})}
    style={{minHeight:44,justifyContent:'center',borderRadius:15,paddingHorizontal:13,backgroundColor:'#DFEFC4'}}>
    <Text style={{fontFamily:font.bodyBold,fontSize:14,color:'#123D31'}}>Club</Text>
  </Pressable>}
  </View>
  <View style={{flexDirection:'row',gap:6}}>
   {([['habitos','Hábitos'],['formacion','Clases'],['biblioteca','Apuntes'],['progreso','Progreso']] as const).map(([vista,label])=>
    <Pressable key={vista} accessibilityRole="button" onPress={()=>router.push({pathname:'/aula',params:{vista}})}
     style={{flex:1,alignItems:'center',justifyContent:'center',minHeight:44,borderRadius:12,backgroundColor:'#265345'}}>
     <Text style={{fontFamily:font.bodyBold,fontSize:13,color:'white'}}>{label}</Text>
    </Pressable>)}
  </View>
 </View>
}
