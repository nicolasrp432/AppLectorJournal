import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { Icon as Ionicons } from '../components/ui/Icon';
import { Dictation } from '../components/ui/Dictation';
import { Guide } from '../components/quests/Guide';
import { Button, Link, Reveal, font, ink, serif, u, useReduced } from '../components/quests/ui';
import { useTrail } from '../store/useTrail';
import { initialPilot, passages, phrase, week, dictationDistance, pilotIndex, readyToRecall, pilotResult, type Pilot } from '../lib/pilot';

export default function PilotPage(){
  const owner=useTrail(s=>s.owner);
  return owner?<Session key={owner} storage={'lectorapp:pilot:1:'+owner}/>:<ActivityIndicator/>;
}

function Session({storage}:{storage:string}){
  const [s,load]=useState<Pilot>();
  const [error,warn]=useState(false);
  const [busy,block]=useState(false);
  const [confirm,ask]=useState(false);
  const [text,write]=useState('');
  const [choice,select]=useState<number>();
  const [now,tick]=useState(Date.now);
  const reduced=useReduced();
  const lock=useRef(false);
  const step=s?.step;
  useEffect(()=>{
    let live=true;
    AsyncStorage.getItem(storage).then(value=>{
      if(!live) return;
      const p:Pilot=value?JSON.parse(value):initialPilot();
      if(!p||!Number.isInteger(p.step)||!Array.isArray(p.order)) throw new Error();
      load(p);
    }).catch(()=>{if(live)warn(true);});
    return ()=>{live=false;};
  },[storage]);
  useEffect(()=>{
    tick(Date.now());
    if(step!==3&&step!==5&&step!==6) return;
    const timer=setInterval(()=>tick(Date.now()),step===6?10000:1000);
    return ()=>clearInterval(timer);
  },[step]);
  async function save(next?:Pilot){
    if(lock.current) return;
    lock.current=true;block(true);
    try {
      if(next) await AsyncStorage.setItem(storage,JSON.stringify(next));
      else await AsyncStorage.removeItem(storage);
      warn(false);ask(false);select(undefined);write('');load(next??initialPilot());
    }catch{warn(true);}
    finally{lock.current=false;block(false);}
  }
  const leave=()=>router.canGoBack()?router.back():router.replace('/(auth)/welcome');
  if(!s||step===undefined) return <SafeAreaView style={{flex:1,padding:28}}>
    {error?<><Text style={u.body}>No se pudo abrir la prueba en este dispositivo.</Text><Link label="Salir" run={leave}/></>:<ActivityIndicator/>}
  </SafeAreaView>;
  const i=pilotIndex(s),p=passages[i];
  const rehearse=step===3||step===5;
  const recall=step===7||step===8;
  const elapsed=Math.max(0,Math.floor((now-s.started)/1000));
  const next=(update:Partial<Pilot>={})=>void save({...s,...update,step:step+1,started:Date.now()});
  const voice=dictationDistance(text);
  const date=s.due?new Date(s.due).toLocaleString('es-ES',{dateStyle:'long',timeStyle:'short'}):'';
  const field=(label:string)=><View style={{gap:9}}>
    <View style={u.between}><Text style={[u.label,{flex:1}]}>{label}</Text><Dictation draftField={`pilot:${step}:${s.active ?? 0}`} value={text} onChangeText={write} maxLength={700}/></View>
    <TextInput value={text} onChangeText={write} multiline editable={!busy} maxLength={700} accessibilityLabel={label}
      placeholder="Escribe o dicta aquí…" placeholderTextColor="#576762" textAlignVertical="top"
      style={[u.card,u.body,{minHeight:122}]}/>
  </View>;
  return <SafeAreaView style={{flex:1,backgroundColor:'#F9F8F2'}}>
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
      <ScrollView key={step} keyboardShouldPersistTaps="handled" contentContainerStyle={{width:'100%',maxWidth:680,alignSelf:'center',paddingHorizontal:20,paddingVertical:20,gap:20}}>
        <View style={u.between}><Text style={u.label}>LectorApp · Piloto</Text><Link icon="close" label="Salir" run={leave}/></View>
        <Reveal reduced={reduced} style={{gap:18}}>
          {step===0?<><Guide name="calm" size={76} interactive/>
            <Text style={u.h1} accessibilityRole="header">¿Qué recordarás en una semana?</Text>
            <Text style={u.body}>Prueba el dictado y lee dos historias. Practicarás cada una de una forma distinta. Vuelve aquí en siete días para ver qué recuerdas.</Text>
            <View style={u.card}>
              <Text style={u.body}>Es voluntario y no afecta a tu racha. Usaremos este navegador o dispositivo para guardar el orden de lectura, los tiempos, los resultados y tus respuestas de la segunda sesión. Evita datos personales.</Text>
              <Text style={u.note}>El dictado es opcional. El servicio de voz del navegador o teclado podría procesar tu audio. LectorApp no lo guarda. Este piloto no envía tus respuestas al tutor ni a Supabase.</Text>
              <Text style={u.note}>Usa el mismo dispositivo, enlace y perfil en ambas sesiones. Si usas un perfil de invitado compartido, otras personas podrían ver el resultado. Puedes borrar la prueba al terminar.</Text>
            </View>
            <Button label="Acepto participar" run={()=>next()} disabled={busy}/>
          </>:step===1?<><Text style={u.h1}>Prueba tu micrófono</Text>
            <Text style={u.body}>Lee esta frase en voz alta. Usa «Dictar» o el micrófono del teclado. Para medir el primer intento, añade lo que oigas sin corregir la transcripción.</Text>
            <Text style={[u.h2,{fontStyle:'italic'}]}>«{phrase}»</Text>
            {field('Transcripción')}
            {!!text.trim()&&<Text style={u.note} accessibilityLiveRegion="polite">{voice.edits} cambios para igualar las {voice.total} palabras de la frase. Ignoramos mayúsculas y puntuación.</Text>}
            <Button label="Registrar intento de voz" disabled={busy||!text.trim()} run={()=>next({voice:voice.edits+' cambios sobre '+voice.total+' palabras'})}/>
            <Link label="El dictado no funcionó" run={()=>next({voice:'Fallo declarado'})}/>
            <Link label="Omitir esta prueba" run={()=>next({voice:'Sin prueba de voz'})}/>
          </>:step===2||step===4?<><Text style={u.label}>Historia {step===2?1:2} de 2</Text>
            <Text style={u.h1}>{p.title}</Text>
            <Text style={[u.body,{fontFamily:serif,fontSize:23,lineHeight:35}]}>{p.text}</Text>
            <Button label="Ya lo leí" run={()=>next()} disabled={busy}/>
          </>:rehearse?<><Text style={u.h1}>{s.active===i?'Recuerda sin mirar':'Vuelve a leer'}</Text>
            <Text style={u.note}>Dedica unos 30 segundos a esta parte. Llevas {elapsed} s.</Text>
            {s.active===i?<><Text style={u.body}>Cuenta con tus palabras qué ocurrió en «{p.title}» y cómo se resolvió el problema.</Text>{field('Tu explicación')}
              <Text style={u.note}>Esta explicación se descarta al continuar.</Text></>:<Text style={[u.body,{fontFamily:serif,fontSize:23,lineHeight:35}]}>{p.text}</Text>}
            <Button label={step===3?'Siguiente historia':'Terminar por hoy'} disabled={busy||(s.active===i&&!text.trim())}
              run={()=>{const times=[...s.times];times[i]=elapsed;next({times,due:step===5?Date.now()+week:undefined});}}/>
            {s.active===i&&!text.trim()&&<Link label="No consigo recordarlo" run={()=>{const times=[...s.times];times[i]=elapsed;next({times,due:step===5?Date.now()+week:undefined});}}/>}
          </>:step===6?<><Guide name="memo" size={82} mood="think"/>
            <Text style={u.h1}>{readyToRecall(s,now)?'Hora de recordar':'Primera sesión guardada'}</Text>
            <Text style={u.body}>La segunda sesión está disponible a partir del {date}. Vuelve a abrir este mismo enlace en este dispositivo.</Text>
            {readyToRecall(s,now)&&<Button label="Recordar las historias" run={()=>next()}/>}
            <Link label="Ir a LectorApp" run={leave}/>
          </>:recall?<><Text style={u.label}>Siete días después · {i+1} de 2</Text>
            <Text style={u.h1}>{p.title}</Text>
            <Text style={u.body}>¿Qué observó la persona de la historia y qué hizo para resolver el problema?</Text>
            {field('Lo que recuerdas')}
            <Button label="Guardar explicación" disabled={busy||!text.trim()} run={()=>next({answers:[...s.answers,text.trim()]})}/>
            {!text.trim()&&<Link label="No lo recuerdo" run={()=>next({answers:[...s.answers,'']})}/>}
          </>:step===9||step===10?<><Text style={u.h1}>Un caso nuevo</Text>
            <Text style={u.body}>{passages[step-9].question}</Text>
            {passages[step-9].choices.map((v,j)=><Pressable key={j} accessibilityRole="button" accessibilityState={{selected:choice===j}} onPress={()=>select(j)}
              style={[u.card,choice===j&&{backgroundColor:'#DAEAD9',borderColor:ink}]}><Text style={u.body}>{v}</Text></Pressable>)}
            <Button label="Confirmar elección" disabled={choice===undefined||busy} run={()=>{if(choice!==undefined)next({choices:[...s.choices,choice]});}}/>
          </>:step===11?<><Text style={u.h1}>Revisar las respuestas</Text>
            <Text style={u.body}>Si te acompaña alguien, deja que corrija sin decirle qué historia releíste. Marca solo las ideas que aparecen en la respuesta, aunque estén expresadas con otras palabras.</Text>
            {passages.map((passage,k)=><View key={k} style={u.card}><Text style={u.h2}>{passage.title}</Text><Text style={u.body}>{s.answers[k]||'Sin respuesta'}</Text>
              {passage.ideas.map((idea,j)=>{
                const key=k*2+j,marked=s.marks.includes(key);
                return <Pressable key={j} accessibilityRole="checkbox" accessibilityState={{checked:marked}} disabled={busy||!s.answers[k]} style={[u.row,{minHeight:48}]}
                  onPress={()=>void save({...s,marks:marked?s.marks.filter(m=>m!==key):[...s.marks,key]})}>
                  <Ionicons name={marked?'checkbox':'square-outline'} size={23} color={ink}/><Text style={[u.body,{flex:1}]}>{idea}</Text>
                </Pressable>;
              })}
            </View>)}
            <Button label="Ver resultados" disabled={busy} run={()=>next()}/>
          </>:<><Text style={u.h1}>Tus dos lecturas</Text>
            <Text style={u.body}>Dictado · {s.voice}</Text>
            {passages.map((passage,k)=>{
              const result=pilotResult(s,k);
              return <View style={u.card} key={k}><Text style={u.label}>{result.method} · {result.seconds} s</Text>
                <Text style={u.h2}>{passage.title}</Text>
                <Text style={[u.body,{fontFamily:font.bodyBold}]}>{result.recalled} de 2 ideas · {result.applied?'Caso resuelto':'Caso por revisar'}</Text>
                <Text style={u.note}>Mejor opción · {passage.choices[passage.correct]}</Text>
              </View>;
            })}
            <Text style={u.note}>Son dos historias distintas. Este resultado individual no basta para decidir qué método funciona mejor. Puedes mostrar este resumen a quien te acompaña.</Text>
          </>}
        </Reveal>
        {error&&<Text accessibilityRole="alert" style={u.body}>No se pudo guardar. Revisa el almacenamiento y vuelve a intentarlo.</Text>}
        {step>0&&(confirm?<View style={u.card}><Text style={u.body}>¿Borrar solo esta prueba y sus respuestas en este dispositivo?</Text>
          <Button secondary label="Sí, borrar la prueba" run={()=>void save()} disabled={busy}/><Link label="Cancelar" run={()=>ask(false)}/></View>:
          <Link icon="trash-outline" label="Borrar mi prueba" run={()=>ask(true)}/>)}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
