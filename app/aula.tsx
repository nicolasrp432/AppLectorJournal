import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, View, Linking } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { classroomLogin, requestedClassroom } from '../lib/lectorlab';
import { supabase } from '../lib/supabase';
import { classroomOrigin, connectRoom } from '../lib/academyBridge';

export default function Aula(){
 const params=useLocalSearchParams<{vista?:string;entrada?:string}>();
 const [pending]=useState(requestedClassroom);
 const vista=params.vista||pending;
 const target=typeof vista==='string'&&/^(?:clase-(?:[0-9]|1\d|2[01]|28)|salas|espacio|club|habitos|biblioteca|entrenador|progreso|formacion|ficha-ll_[a-f0-9]{32})$/.test(vista)?vista:'entrenador';
 const [uid,setUid]=useState<string|null>(null);
 const channel=useRef<ReturnType<typeof connectRoom>|null>(null);
 const exit=()=>{if(router.canGoBack())router.back();else router.replace('/academia')};
 useEffect(()=>{
  let live=true;
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>{
   if(live)setUid(s?.user.id||'')
  });
  const refresh=async()=>{
   const {data}=await supabase.auth.getSession();
   if(live)setUid(data.session?.user.id||'')
  };
  void refresh();
  if(Platform.OS==='web')window.addEventListener('focus',refresh);
  return ()=>{live=false;subscription.unsubscribe();if(Platform.OS==='web')window.removeEventListener('focus',refresh)}
 },[]);
 useEffect(()=>()=>{channel.current?.close();channel.current=null},[uid,target]);
 const web=Platform.OS==='web';
 const login=()=>{classroomLogin(target);router.replace('/(auth)/login')};
 useEffect(()=>{
  if(uid)classroomLogin();
  else if(uid===''&&web&&params.entrada==='1'){classroomLogin(target);router.replace('/(auth)/login')}
 },[uid,web,params.entrada,target]);
 return <SafeAreaView style={{flex:1,backgroundColor:'#F7F6F1'}}>
  <View style={{height:44,backgroundColor:'#143E33',flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16}}>
   <Pressable accessibilityRole="button" onPress={()=>channel.current?channel.current.leave():exit()} style={{minHeight:44,justifyContent:'center'}}>
    <Text style={{color:'#F4F4E9',fontWeight:'600'}}>← LectorApp</Text>
   </Pressable>
   <Text style={{color:'#D0E1D2',fontSize:13}}>Academia de lectura</Text>
  </View>
  {web&&uid?<iframe key={uid+target} title="Mi espacio de lectura" src={classroomOrigin+'/api/aula?action=portal#'+target}
   style={{border:0,width:'100%',flex:1,minHeight:0}} allow="fullscreen; microphone https://lectorlab-aula-piloto.vercel.app" referrerPolicy="no-referrer"
   onLoad={e=>{const frame=e.currentTarget.contentWindow;if(frame){channel.current?.close();channel.current=connectRoom(frame,uid,exit)}}}/>
   :<View style={{flex:1,justifyContent:'center',alignItems:'center',padding:24,gap:16}}>
    <Text>{!web?'Tu espacio de lectura está disponible en LectorApp web.':uid===null?'Abriendo tu espacio…':'Entra en tu cuenta para abrir tu espacio.'}</Text>
    {(!web||uid==='')&&<Pressable accessibilityRole="button" style={{padding:14,backgroundColor:'#153E32',borderRadius:16}}
     onPress={()=>web?login():void Linking.openURL('https://lectorapp.space/aula?vista='+target)}>
     <Text style={{color:'white'}}>{web?'Iniciar sesión':'Abrir LectorApp web'}</Text>
    </Pressable>}
   </View>}
 </SafeAreaView>
}
