import React from 'react';
import { Linking, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { QUESTS } from '../../constants/quests';
import { dueAt, solved, summary } from '../../lib/trail';
import { useTrail } from '../../store/useTrail';
import { Button, Link, Meter, font, paper, teal, u, useNow } from './ui';

export default function Progress({onBack}:{onBack?:()=>void}){
  const [learn,setLearn]=React.useState(false);
  const [urlError,setUrlError]=React.useState(false);
  const source=(id:string)=>Linking.openURL('https://pubmed.ncbi.nlm.nih.gov/'+id+'/').catch(()=>setUrlError(true));
  const {trail,ready}=useTrail();
  const {width}=useWindowDimensions();
  const now=useNow();
  const s=summary(trail);
  if(!ready) return null;
  return <SafeAreaView style={{flex:1,backgroundColor:paper}} edges={['top','left','right']}>
    <ScrollView contentContainerStyle={{width:'100%',maxWidth:900,padding:width>620?32:18,gap:20,alignSelf:'center'}}>
      <View style={u.between}><Text accessibilityRole="header" style={[u.h1,{flex:1}]}>Mi progreso</Text>
        {onBack?<Link label="Volver" icon="arrow-back" run={onBack}/>:
          <Link icon="person-circle" label="Perfil" run={()=>router.navigate('/(tabs)/perfil')}/>}</View>
      <View style={[u.card,{backgroundColor:'#E2F8EE',borderColor:'#B4E5D3'}]}>
        <Text style={u.label}>El valle de las pistas</Text>
        <View style={u.row}><Meter value={s.completed/QUESTS.length}/><Text style={u.body}>{s.completed} de {QUESTS.length}</Text></View>
        <Text style={u.body}>Misiones completadas · {s.completed}   Repasos · {s.reviewed}</Text>
      </View>
      <View style={{flexDirection:width>740?'row':'column',gap:12}}>
        <View style={[u.card,width>740&&{flex:1}]}>
          <Text style={u.label}>Aplicación</Text>
          <Text style={u.h2}>{s.completed?`${s.applied} de ${s.completed} casos`:'Sin intentos'}</Text>
          <Text style={u.note}>Casos nuevos que resolviste a la primera.</Text>
        </View>
        <View style={[u.card,width>740&&{flex:1}]}>
          <Text style={u.label}>Recuerdo diferido</Text>
          <Text style={u.h2}>{s.possible?`${s.remembered} de ${s.possible} ideas`:'Aún sin repasos'}</Text>
          <Text style={u.note}>Ideas que marcaste como recordadas al volver otro día. Es tu autoevaluación.</Text>
        </View>
      </View>
      <Link icon={learn?'chevron-up':'help-circle-outline'} label="¿Por qué volver a intentarlo?" run={()=>setLearn(v=>!v)}/>
      {learn&&<View style={u.card}>
        <Text style={u.body}>Al intentar recordar sin mirar, practicas cómo recuperar una idea. Después la comparas con el texto para detectar qué te faltó.</Text>
        <Text style={u.body}>Aquí espaciamos los intentos a uno y siete días. Es un calendario de prueba. El intervalo más útil depende de cuánto tiempo quieras recordar algo.</Text>
        <Text style={u.note}>Estudios en inglés en PubMed</Text>
        <Link label="Recuerdo activo · Roediger y Karpicke" icon="open-outline" run={()=>source('16507066')}/>
        <Link label="Práctica espaciada · Cepeda y otros" icon="open-outline" run={()=>source('16719566')}/>
        {urlError&&<Text style={u.note}>No se pudo abrir la fuente en el navegador.</Text>}
      </View>}
      {QUESTS.filter(q=>trail.records[q.id]).map(q=>{
        const entry=trail.records[q.id], when=dueAt(entry);
        return <View style={u.card} key={q.id}>
          <View style={u.row}><Ionicons name="checkmark-circle" size={24} color={teal}/>
            <Text style={[u.h2,{flex:1}]}>{q.title}</Text></View>
          <Text style={u.body}>{q.skill} · {solved(q,entry)?'Caso resuelto':'Caso corregido'}</Text>
          <Text style={u.note}>Autoevaluación inicial · {entry.checks.length}/{q.ideas.length} ideas</Text>
          {entry.reviews.map((r,i)=><Text key={i} style={u.note}>Repaso {i+1} · {new Date(r.at).toLocaleDateString('es-ES')} · {r.skipped?'Sin recuerdo':r.checks.length+'/'+q.ideas.length+' ideas'}</Text>)}
          <Text style={[u.note,{color:teal,fontFamily:font.body}]}>{when<=now?'Tienes un repaso disponible en el valle':Number.isFinite(when)?'Siguiente repaso · '+new Date(when).toLocaleString('es-ES',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):'Repasos completados'}</Text>
        </View>;
      })}
      <Button label={onBack?'Volver al valle':'Volver a Hoy'} run={onBack??(()=>router.navigate('/(tabs)/ruta'))}/>
      <Text style={u.note}>Tu avance se guarda en este dispositivo. Las estrellas cuentan las misiones y los repasos completados.</Text>
      {!onBack&&<Link icon="time-outline" label="Historial y ejercicios clásicos" run={()=>router.navigate('/(tabs)/historial')}/>}
    </ScrollView>
  </SafeAreaView>;
}
