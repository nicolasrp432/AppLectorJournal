import { ReadingReflection } from '../flashcards/ReadingReflection';
import { readWindow, type Passage } from '../../lib/readingReflection';
import { useReader } from '../../store/useReaderSettings';
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { LibraryCover } from './LibraryCover';
import { AcademyLink } from './AcademyLink';
import { StoryReader } from './StoryReader';
import React, { useEffect, useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon as Ionicons } from '../ui/Icon';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QUESTS } from '../../constants/quests';
import { Dictation } from '../ui/Dictation';
import { useAppearance } from './useAppearance';
import { Button, Link, Reveal, font, sub, u, useReduced } from './ui';
import { art } from './Valley';
import { guestLibraryKey as key } from '../../lib/personalCards';

type Reading = { id:string; title:string; story:string };
const normalize = (s:string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const count = (s:string) => s.match(/\S+/g)?.length ?? 0;
const cover = (id:string) => id==='panaderia'?art.bakery:id==='audio'?art.sea:art.study;
const valid = (r:unknown):r is Reading => {
  const value = r as Reading;
  return !!value && typeof value.id==='string' && value.id.startsWith('guest-') &&
    typeof value.title==='string' && typeof value.story==='string';
};

// The guest shelf never reads or mutates a signed-in library.
export function GuestLibrary(){
  const reader=useReader();
  const {accent,paper,tint}=useAppearance();
  const wide=useWindowDimensions().width>=980;
  const reduced=useReduced();
  const [saved,setSaved]=useState<Reading[]>([]);
  const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');
  const [mine,setMine]=useState(false);
  const [query,search]=useState('');
  const [reflection,reflect]=useState<Passage|null>(null);
  const [active,open]=useState<Reading>();
  const [writing,compose]=useState(false);
  const [title,setTitle]=useState('');
  const [text,setText]=useState('');
  const [large,enlarge]=useState(false);
  const [confirm,ask]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const lock=useRef(false);
  useEffect(()=>{
    let live=true;
    AsyncStorage.getItem(key).then(raw=>{
      if(!live) return;
      const data:unknown=raw===null?[]:JSON.parse(raw);
      if(!Array.isArray(data)||!data.every(valid)) throw new Error('Invalid data');
      setSaved(data);
      setStatus('ready');
    }).catch(()=>{if(live) setStatus('error');});
    return ()=>{live=false;};
  },[]);
  const back=()=>{
    if(lock.current) return;
    reflect(null);open(undefined);compose(false);ask(false);setError('');
  };
  async function importText(){
    if(lock.current) return;
    lock.current=true; setBusy(true);setError('');
    try{
      const picked=await DocumentPicker.getDocumentAsync({type:'text/plain',copyToCacheDirectory:true});
      if(picked.canceled) return;
      const file=picked.assets[0];
      if((file.size??0)>1500000) throw Error();
      const contents=(await (file.file?.text()??fetch(file.uri).then(res=>res.text()))).trim();
      if(!contents||contents.includes('\0')||contents.length>1500000) throw Error();
      setText(contents);
      if(!title.trim()) setTitle(file.name.replace(/\.txt$/i,'').slice(0,100));
    }catch{setError('Elige un archivo TXT con texto de hasta 1,5 MB.')}
    finally{lock.current=false;setBusy(false)}
  }
  async function commit(remove:boolean){
    if(lock.current||status!=='ready'||(remove?!active:!text.trim())) return;
    lock.current=true;
    setBusy(true);setError('');
    const next={id:'guest-'+Date.now(),title:title.trim()||text.trim().split(/\s+/).slice(0,7).join(' ').slice(0,84),story:text.trim()};
    const items=remove?saved.filter(r=>r.id!==active?.id):[next,...saved];
    try{
      await AsyncStorage.setItem(key,JSON.stringify(items));
      setSaved(items);setMine(true);search('');ask(false);
      if(!remove){setTitle('');setText('');compose(false);}
      open(remove?undefined:next);
    }catch{
      setError(remove?'No se ha podido eliminar. El texto sigue en tu biblioteca.':'No se pudo guardar. Conserva una copia del texto y vuelve a intentarlo.');
    }finally{
      lock.current=false;
      setBusy(false);
    }
  }

  const filtered:Reading[]=(mine?saved:QUESTS).filter(r=>normalize(r.title).includes(normalize(query)));
  const label=active?'Lectura libre':writing?'Texto personal':'Modo invitado';
  const heading=active?.title??(writing?'Añadir texto':'Biblioteca');
  const editor=!!active||writing;
  if(active&&reflection)return <ReadingReflection owner="guest" title={active.title} passage={reflection} close={back}/>;
  return <SafeAreaView style={{flex:1,backgroundColor:paper}} edges={['top','left','right']}>
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
      <ScrollView key={active?.id??(writing?'compose':'shelf')} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{width:'100%',maxWidth:wide?1090:680,alignSelf:'center',paddingHorizontal:wide?32:19,paddingVertical:wide?45:18}}>
        <Reveal reduced={reduced} style={{flexDirection:wide?'row':'column',gap:wide?52:18}}>
          <View style={{width:wide?'37%':'100%',gap:11}}>
            {editor&&<View style={{alignSelf:'flex-start'}}><Link icon="arrow-back" label="Biblioteca" run={back}/></View>}
            {!editor?<LibraryCover guest draft={!!(text||title)} add={status==='ready'?()=>compose(true):undefined}/>:<>
            <Text style={u.label}>{label}</Text>
            <Text accessibilityRole="header" style={[u.h1,wide&&{fontSize:43,lineHeight:48}]}>{heading}</Text>
            {wide&&<Image source={cover(active?.id??'')} resizeMode="cover" style={{width:'100%',height:245,borderRadius:18}}/>}</>}
            {active?<View style={[u.between,{flexWrap:'wrap'}]}>
              <Text style={u.note}>{count(active.story)} palabras</Text>
              <Link icon="text" label={large?'Tamaño normal':'Ampliar letra'} run={()=>enlarge(!large)}/>
            </View>:<Text style={u.note}>Como invitado, tus textos solo se guardan en este dispositivo.</Text>}
            {!editor&&<View style={[u.row,{alignItems:'stretch',gap:10}]}>
              <AcademyLink compact/>
              <Pressable accessibilityRole="button" onPress={()=>router.push('/flashcards')}
                style={({pressed})=>[u.row,{flex:1,borderRadius:18,backgroundColor:'#F3E8FB',padding:12,gap:8,opacity:pressed?.7:1}]}>
                <Ionicons name="albums" size={22} color="#734BA1"/>
                <Text style={[u.note,{flex:1,color:'#58377E',fontFamily:font.bodyBold}]}>Mis tarjetas</Text>
              </Pressable>
            </View>}
            {status==='error' &&<Text accessibilityRole="alert" style={u.note}>No se pudo abrir la biblioteca local. Los relatos siguen disponibles.</Text>}
          </View>
          <View style={{flex:1,gap:14}}>
            {active?<React.Fragment>
              <StoryReader key={active.id} text={active.story} size={reader.size+(large?4:0)} spaced={reader.spaced}
                onFinishReading={end=>reflect(readWindow(active.id,active.story.match(/\S+/g)??[],0,end))}/>
              <Button secondary label="Volver a Biblioteca" icon="arrow-back" run={back} disabled={busy}/>
              {mine&&(confirm?<View style={u.card}>
                <Text style={u.body}>¿Eliminar este texto del dispositivo? Esta acción es permanente.</Text>
                <Button label="Conservar texto" run={()=>ask(false)} disabled={busy}/>
                <Button secondary label="Eliminar definitivamente" icon="trash-outline" run={()=>commit(true)} disabled={busy}/>
              </View>:<Link icon="trash-outline" label="Eliminar texto" run={()=>ask(true)}/>)}
            </React.Fragment>:writing?<React.Fragment>
              {!text&&<Link icon="document-attach-outline" label="Importar archivo TXT" run={importText}/>}
              <Text style={u.note}>Título opcional. Si lo dejas vacío, usaremos las primeras palabras.</Text>
              <TextInput accessibilityLabel="Título" value={title} editable={!busy} maxLength={100}
                style={[u.card,u.body,{padding:14}]} placeholder="Título" placeholderTextColor={sub} onChangeText={setTitle}/>
              <View style={u.between}>
                <Text style={u.label}>Contenido</Text>
                <Dictation draftField="guest:new-text" value={text} onChangeText={setText} disabled={busy}/>
              </View>
              <TextInput accessibilityLabel="Contenido del texto" value={text} editable={!busy} multiline textAlignVertical="top"
                placeholder="Pega, escribe o dicta tu lectura…" placeholderTextColor={sub} style={[u.card,u.body,{minHeight:184,maxHeight:320}]} onChangeText={setText}/>
              <Text style={u.note}>{count(text)} palabras</Text>
              <Button label={busy?'Guardando…':'Guardar y leer'} icon="book-outline" run={()=>commit(false)} disabled={!text.trim()||busy}/>
              <Link label="Cancelar y borrar borrador" run={()=>{if(!lock.current){setTitle('');setText('');back();}}}/>
            </React.Fragment>:<React.Fragment>
              <View style={[u.row,{backgroundColor:tint,borderRadius:15,padding:4}]}>
                {['Relatos','Mis textos'].map((name,i)=>{
                  const picked=mine===(i===1);
                  return <Pressable key={name} accessibilityRole="button" accessibilityState={{selected:picked}}
                    onPress={()=>{setMine(i===1);search('');}} style={{flex:1,alignItems:'center',justifyContent:'center',minHeight:46,borderRadius:12,backgroundColor:picked?'#FFFEFA':'transparent'}}>
                    <Text style={[u.body,{color:accent,fontFamily:picked?font.bodyBold:font.bodyLight}]}>{name}</Text>
                  </Pressable>;
                })}
              </View>
              <View style={[u.card,u.row,{paddingVertical:4}]}>
                <Ionicons name="search" color={accent} size={19}/>
                <TextInput accessibilityLabel="Buscar por título" value={query} onChangeText={search}
                  placeholder="Buscar por título" placeholderTextColor={sub} style={[u.body,{flex:1,minHeight:44}]}/>
                {!!query&&<Pressable accessibilityLabel="Borrar búsqueda" accessibilityRole="button" onPress={()=>search('')} hitSlop={10}>
                  <Ionicons name="close-circle" size={21} color={accent}/>
                </Pressable>}
              </View>
              {!filtered.length&&<View style={u.card}>
                <Text style={u.h2}>{query.trim()?'Sin coincidencias':status==='loading'?'Abriendo biblioteca…':status==='error'?'Biblioteca no disponible':'Tu primera lectura'}</Text>
                <Text style={u.note}>{query.trim()?'Prueba con otro título.':'Puedes explorar los siete relatos de la expedición.'}</Text>
                <Link label="Ver todos los relatos" run={()=>{setMine(false);search('');}}/>
              </View>}
              {filtered.map(r=><Pressable key={r.id} accessibilityRole="button" accessibilityLabel={'Leer '+r.title} onPress={()=>open(r)}
                style={({pressed})=>[u.row,u.card,{padding:11,paddingRight:16,gap:14,opacity:pressed?.7:1}]}>
                <Image source={cover(r.id)} style={{width:49,height:64,borderRadius:6}}/>
                <View style={{gap:4,flex:1}}>
                  <Text style={[u.body,{fontFamily:font.bodyBold}]} numberOfLines={2}>{r.title}</Text>
                  <Text style={u.note}>{count(r.story)} palabras</Text>
                </View>
                <Ionicons name="chevron-forward" size={19} color={accent}/>
              </Pressable>)}
            </React.Fragment>}
            {!!error&&<Text accessibilityRole="alert" style={[u.note,{color:'#8F3925'}]}>{error}</Text>}
          </View>
        </Reveal>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
