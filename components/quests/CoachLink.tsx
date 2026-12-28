import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { classroomOrigin } from '../../lib/academyBridge';
import { useTrail } from '../../store/useTrail';
import { Icon } from '../ui/Icon';
import { font } from './ui';

export function CoachLink(){
 const owner=useTrail(s=>s.owner);
 const [allowed,setAllowed]=useState('');
 useEffect(()=>{
  if(!owner||owner==='guest'||Platform.OS!=='web')return;
  const controller=new AbortController();
  async function check(){
   const {data:{session}}=await supabase.auth.getSession();
   if(!session||session.user.id!==owner)return;
   const res=await fetch(classroomOrigin+'/api/aula?action=access',{headers:{Authorization:'Bearer '+session.access_token},cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal});
   if(res.ok&&(await res.json()).enabled&&!controller.signal.aborted)setAllowed(session.user.id);
  }
  void check().catch(()=>{});
  return ()=>controller.abort()
 },[owner]);
 if(!allowed||allowed!==owner)return null;
 return <View style={{backgroundColor:'#123D31',padding:16,borderRadius:20,gap:12}}>
  <Pressable accessibilityRole="button" onPress={()=>router.push('/aula')} style={{flexDirection:'row',alignItems:'center',gap:12,minHeight:48}}>
   <Icon name="sparkles" size={24} color="#D9F599"/>
   <View style={{flex:1,gap:3}}>
    <Text style={{fontFamily:font.bodyBold,fontSize:17,color:'white'}}>Entrenador de lectura</Text>
    <Text style={{fontFamily:font.bodyLight,fontSize:13,color:'#DBE9DC'}}>Practica con tus libros · 5 min</Text>
   </View>
   <Icon name="chevron-forward" size={20} color="#D9F599"/>
  </Pressable>
  <View style={{flexDirection:'row',gap:6}}>
   {([['formacion','Clases'],['biblioteca','Apuntes'],['progreso','Progreso']] as const).map(([vista,label])=>
    <Pressable key={vista} accessibilityRole="button" onPress={()=>router.push({pathname:'/aula',params:{vista}})}
     style={{flex:1,alignItems:'center',justifyContent:'center',minHeight:44,borderRadius:12,backgroundColor:'#265345'}}>
     <Text style={{fontFamily:font.bodyBold,fontSize:14,color:'white'}}>{label}</Text>
    </Pressable>)}
  </View>
 </View>
}
