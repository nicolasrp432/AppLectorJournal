import React, { useState } from 'react';
import { Image, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInstall } from '../../lib/install';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { art } from './Valley';
import { Guide, Wordmark } from './Guide';
import { Button, Link, Meter, Reveal, ink, serif, u, useReduced } from './ui';
import { useAppearance } from './useAppearance';

const tour=[
  {name:'focus',title:'El faro te espera.',text:'Soy Focus. Sigue el camino de Inicio. El círculo dorado señala tu siguiente reto. Tócalo para ver cómo se juega.',example:'En Mundos puedes cambiar de historia. Guardaré tu posición en cada una.',icon:'map-outline'},
  {name:'memo',title:'Cuéntalo a tu manera.',text:'Soy Memo. Te pediré recordar una historia del faro. Al día siguiente volveremos a ella para descubrir qué se quedó contigo.',example:'Un detalle de la historia puede ser la pista que necesitas mañana.',icon:'mic-outline'},
  {name:'swift',title:'Encuentra tu ritmo.',text:'Soy Swift. En Ejercicios puedes practicar con la tabla de Schulte o probar otro ritmo de lectura. Usa − y + para ajustarlo.',example:'Sube el ritmo solo si puedes contar lo que leíste.',icon:'layers-outline'},
] as const;

export function Intro({welcome,done}:{welcome:boolean;done:()=>void}){
  const [step,go]=useState(welcome?-1:0);
  const {width,height}=useWindowDimensions();
  const wide=width>=900;
  const reduced=useReduced();
  const look=useAppearance();
  const installed = useInstall(s => s.status === 'installed' || s.status === 'accepted');
  const page=tour[step];
  return <SafeAreaView style={{flex:1,backgroundColor:look.paper}}>
    <ScrollView contentContainerStyle={{flexGrow:1,width:'100%',maxWidth:1260,alignSelf:'center',paddingHorizontal:wide?48:22,paddingBottom:24}}>
      <View style={[u.between,{paddingVertical:12}]}>
        <Wordmark/>
        {step<0?<Link label="Entrar" icon="log-in-outline" run={()=>router.push('/(auth)/login')}/>:
          <Link label="Saltar tour" run={done}/>}
      </View>
      <View style={{flexDirection:wide?'row':'column',flex:1,alignItems:'center',justifyContent:'center',gap:wide?76:24}}>
        {wide?<Image source={art.study} resizeMode="cover" style={{width:'48%',height:Math.min(690,Math.max(480,height-145)),borderRadius:24,borderTopLeftRadius:260,borderTopRightRadius:260}}/>:
          step<0?<View style={{width:'100%',maxWidth:540,overflow:'hidden',borderRadius:22}}>
            <Image source={art.sea} resizeMode="cover" style={{height:Math.min(285,Math.max(160,height*.28)),width:'150%',marginLeft:'-3%'}}/>
          </View>:null}
        <View style={{width:'100%',maxWidth:wide?458:540,flexShrink:1,gap:22}}>
          {step<0?<View style={{gap:17}}>
            <Text style={u.label}>LectorApp  /  por LectorLab</Text>
            <Text accessibilityRole="header" style={[u.h1,{fontSize:wide?62:width<360?36:43,lineHeight:wide?67:48,letterSpacing:-1.9}]}>Lee a tu ritmo.{'\n'}<Text style={{fontStyle:'italic'}}>Recuerda más.</Text></Text>
            <Text style={[u.body,{fontSize:wide?19:17,lineHeight:wide?29:26}]}>Explora la costa con ejercicios breves de lectura, atención y memoria.</Text>
            <View style={u.row}><Guide size={44}/><Text style={[u.note,{flex:1}]}>Tu primer paso dura unos 3 minutos.</Text></View>
            <Button label="Probar sin cuenta" run={()=>go(0)}/>
            <Link label="Crear una cuenta" icon="person-add-outline" run={()=>router.push('/(auth)/register')}/>
            {!installed && <Link label="Instalar LectorApp" icon="download-outline" run={()=>router.push('/instalar')}/>}
          </View>:<>
            <View style={u.row}><Meter value={(step+1)/tour.length}/><Text style={u.note}>{step+1} de 3</Text></View>
            <Reveal key={step} reduced={reduced} style={{gap:18}}>
              <Guide interactive mood={step===0?"read":step===1?"think":"success"} name={page.name} size={86}/>
              <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={u.h1}>{page.title}</Text>
              <Text style={u.body}>{page.text}</Text>
              <View style={[u.card,u.row,{backgroundColor:look.tint,minHeight:104}]}>
                <Ionicons name={page.icon} color={ink} size={25}/>
                <Text style={{fontFamily:serif,fontSize:21,color:ink,flex:1,lineHeight:28}}>{page.example}</Text>
              </View>
            </Reveal>
            <Button label={step===2?'Ir al inicio':'Siguiente'} run={()=>step===2?done():go(step+1)}/>
            {(step>0||welcome)&&<Link label="Atrás" icon="arrow-back" run={()=>go(step-1)}/>}
          </>}
        </View>
      </View>
    </ScrollView>
  </SafeAreaView>;
}
