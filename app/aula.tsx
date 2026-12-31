import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, View, Linking } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { classroomLogin, requestedClassroom } from '../lib/lectorlab';
import { Ionicons } from '@expo/vector-icons';
import { openPeter } from '../lib/peterPush';
import { supabase } from '../lib/supabase';
import { classroomOrigin, connectRoom } from '../lib/academyBridge';

export default function Aula(){
 const params=useLocalSearchParams<{vista?:string;entrada?:string;avisos?:string}>();
 const [pending]=useState(requestedClassroom);
 const vista=params.vista||pending;
 const target=typeof vista==='string'&&/^(?:clase-(?:[0-9]|1\d|2[01]|28)|conectar|salas|espacio|club|habitos|biblioteca|entrenador|pasaporte|(?:invita|duo)-[a-f0-9]{32}|duo|progreso|formacion|(?:ficha|leer)-ll_[a-f0-9]{32})$/.test(vista)?vista:'entrenador';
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
 const relay=web&&target==='conectar'&&!!window.opener;
 const companion=useRef<Window|null>(null);
 const iframe=useRef<HTMLIFrameElement|null>(null);
 const shown=useRef(false);
 useEffect(()=>{
  if(!web||!uid||relay)return;
  const panel=(e:MessageEvent)=>{
   if(e.origin===classroomOrigin&&e.data==='ll:peter'&&e.source&&(e.source===iframe.current?.contentWindow||e.source===companion.current))void openPeter(uid)
  };
  window.addEventListener('message',panel);
  if(params.avisos==='1'&&!shown.current){shown.current=true;void openPeter(uid)}
  return ()=>window.removeEventListener('message',panel)
 },[uid,web,params.avisos,relay]);
 const [notice,setNotice]=useState('');
 useEffect(()=>{
  if(!web||!uid)return;
  if(relay){
   const peer=window.opener;
   channel.current=connectRoom(peer,uid,()=>window.close());
   const back=(event:MessageEvent)=>{
    if(event.source===peer&&event.origin===classroomOrigin&&event.data==='ll:connected')peer.focus()
   };
   window.addEventListener('message',back);
   return ()=>window.removeEventListener('message',back)
  }
  let link:ReturnType<typeof connectRoom>|undefined;
  const listen=(e:MessageEvent)=>{
   const peer=companion.current;
   if(peer&&e.origin===classroomOrigin&&e.source===peer&&e.data==='ll:web-ready'){
    link?.close();link=connectRoom(peer,uid,()=>peer.close())
   }
  };
  window.addEventListener('message',listen);
  return ()=>{link?.close();window.removeEventListener('message',listen)}
 },[web,uid,relay]);
 const openWeb=()=>{
  const existing=companion.current;
  if(existing&&!existing.closed){existing.focus();return}
  companion.current=window.open(classroomOrigin+'/api/aula?action=web#'+target,'_blank');
  setNotice(companion.current?'':'Permite ventanas emergentes para abrir el aula web.')
 };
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
   {web&&uid&&!relay?<Pressable accessibilityRole="button" accessibilityLabel="Avisos de Peter" onPress={()=>void openPeter(uid)}
    style={{width:44,minHeight:44,alignItems:'center',justifyContent:'center'}}>
     <Ionicons name="notifications-outline" color="#F4F4E9" size={21}/>
   </Pressable>:null}
   {web&&uid&&!relay?<Pressable accessibilityRole="button" onPress={openWeb} style={{minHeight:44,justifyContent:'center'}}>
    <Text style={{color:'#F4F4E9',fontWeight:'600'}}>Aula web ↗</Text>
   </Pressable>:<Text style={{color:'#D0E1D2',fontSize:13}}>Academia de lectura</Text>}
  </View>
  {!!notice&&<Text accessibilityRole="alert" style={{padding:12}}>{notice}</Text>}
  {relay&&uid?<View style={{flex:1,alignItems:'center',justifyContent:'center',padding:24,gap:16}}>
   <Text style={{fontSize:24,color:'#153E32',fontWeight:'600'}}>Academia de lectura</Text>
   <Text style={{textAlign:'center'}}>Deja esta pestaña abierta mientras lees para sincronizar tu progreso.</Text>
   <Pressable accessibilityRole="button" style={{backgroundColor:'#153E32',borderRadius:24,padding:16}} onPress={()=>{if(window.opener&&!window.opener.closed)window.opener.focus();else router.replace('/aula?vista=espacio')}}>
    <Text style={{color:'white'}}>Volver al aula →</Text>
   </Pressable>
  </View>:web&&uid?<iframe ref={iframe} key={uid+target} title="Mi espacio de lectura" src={classroomOrigin+'/api/aula?action=portal#'+target}
   style={{border:0,width:'100%',flex:1,minHeight:0}} allow="fullscreen; web-share; microphone https://lectorlab-aula-piloto.vercel.app" referrerPolicy="no-referrer"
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
