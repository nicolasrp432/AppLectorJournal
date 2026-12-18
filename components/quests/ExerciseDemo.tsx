import {sequence,type Direction} from '../../lib/training';
import { HintDiagram } from './HintDiagram';
import { videos, whyPractice } from '../../constants/explainers';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ink, paper, Reveal, serif, teal, useReduced, type Icon } from './ui';

type Frame = [Icon, string, string];
const examples: Record<string, [Frame, Frame, Frame]> = {
  panaderia: [
    ['bus-outline','La parada se llena.','Busca el punto donde algo deja de avanzar.'],
    ['ticket-outline','Se agotan los billetes.','Pregunta qué falta justo en ese punto.'],
    ['git-compare-outline','¿Qué probarías?','Elige un cambio y observa si disminuye la espera.'],
  ],
  audio: [
    ['camera-outline','Foto, desayuno, paseo','Lee las tres fichas antes de ordenar.'],
    ['sunny-outline','1. Desayuno    2. Paseo','Toca primero el hecho más temprano, luego el siguiente.'],
    ['image-outline','3. Foto','Si te equivocas, vuelve a tocar una ficha. Confirma la secuencia completa.'],
  ],
  butacas: [
    ['chatbubbles-outline','Preguntamos a quienes llegaron.','Localiza el grupo que dio su opinión.'],
    ['people-outline','¿Quién quedó fuera?','Busca a las personas que no pudieron responder.'],
    ['help-circle-outline','¿Qué dirían los que faltan?','Elige qué otra voz te ayudaría a comprobar la conclusión.'],
  ],
  tazas: [
    ['pie-chart-outline','2 de 10 y 3 de 30','Para comparar usa el mismo total.'],
    ['swap-horizontal-outline','2 de 10 y 1 de 10','Divide por tres la segunda cantidad y su total.'],
    ['list-outline','1 de 10 → 2 de 10','Toca las fichas de menor a mayor proporción.'],
  ],
  terraza: [
    ['ticket-outline','Entrada con invitación.','Identifica qué condición es obligatoria.'],
    ['people-outline','Aforo de diez personas.','Busca si también hay otros requisitos.'],
    ['help-circle-outline','¿Tengo plaza segura?','Distingue lo que necesitas de lo que ya está garantizado.'],
  ],
  zumbido: [
    ['leaf-outline','Dos plantas parecidas.','Decide si quieres probar el efecto de la luz o del agua.'],
    ['water-outline','La misma cantidad de agua.','Conserva todo igual salvo la condición que quieres comprobar.'],
    ['sunny-outline','Cambia solo la luz.','Elige la prueba que permite saber qué cambió el resultado.'],
  ],
  maleta: [
    ['bus-outline','Líneas rojas · 1 y 2','Identifica qué opciones cumplen la primera pista.'],
    ['time-outline','Nocturnas · 2 y 3','Haz lo mismo con la segunda.'],
    ['checkmark-circle-outline','Línea 2','Elige la opción que cumple todas las condiciones.'],
  ],
  reading_test: [
    ['book-outline','La barca salió al alba.','Lee a tu ritmo, sin correr.'],
    ['stopwatch-outline','Terminé de leer','Al acabar la última frase, detén el tiempo.'],
    ['checkmark-circle-outline','¿Cuándo salió?  Al alba.','Responde sobre lo leído. El tiempo es solo una parte del resultado.'],
  ],
  focus_circle: [
    ['ellipse-outline','','Busca el punto blanco en el centro.'],
    ['expand-outline','','Observa cómo crece el círculo. Respira con comodidad.'],
    ['contract-outline','','Mantén la mirada en el punto cuando el círculo se haga pequeño.'],
  ],
  schulte: [
    ['grid-outline','','Localiza y toca el 1.'],
    ['grid-outline','','Busca el 2 sin volver a tocar el 1.'],
    ['grid-outline','','Continúa con el 3. Si la ronda indica orden inverso, empieza por el mayor.'],
  ],
  reading: [
    ['options-outline','Ritmo y modo','Ajusta el ritmo. Aquí verás un ejemplo por bloques.'],
    ['eye-outline','Al otro lado','Lee el primer grupo de palabras.'],
    ['eye-outline','de la ventana','Une el siguiente bloque con el anterior para entender la frase.'],
  ],
  wordspan: [
    ['sunny-outline','Sol','Mira la primera palabra e imagina la escena.'],
    ['boat-outline','Barco','Imagina un barco bajo el sol.'],
    ['list-outline','1. Sol     2. Barco','Elige las palabras en el orden en que aparecieron.'],
  ],
  loci: [
    ['home-outline','Entrada','Imagina que llegas a la puerta de casa.'],
    ['key-outline','Entrada  +  llave','Coloca una llave gigantesca en la puerta.'],
    ['help-circle-outline','¿Qué había en la entrada?','Recorre la casa en tu imaginación y recupera el objeto de cada lugar.'],
  ],
  comprehension: [
    ['book-outline','Llovía. Ana abrió el paraguas.','Lee el fragmento y relaciona sus ideas.'],
    ['help-circle-outline','¿Por qué lo abrió?','Piensa en una respuesta antes de elegir.'],
    ['checkmark-circle-outline','Para evitar mojarse.','Elige la opción que mejor encaja con la pista de la lluvia.'],
  ],
  boss: [
    ['speedometer-outline','Primera ronda · Ritmo','Sigue el ritmo de lectura sin perder el sentido.'],
    ['layers-outline','Segunda ronda · Memoria','Observa la serie e intenta reconstruirla en orden.'],
    ['help-circle-outline','Tercera ronda · Comprensión','Resuelve la pregunta apoyándote en lo que leíste.'],
  ],
  freereading: [
    ['book-outline','El faro iluminaba el puerto.','Lee con calma y desplázate por el texto.'],
    ['arrow-undo-outline','El faro iluminaba…','Si pierdes el hilo, vuelve a la frase anterior.'],
    ['checkmark-outline','¿Qué iluminaba el faro?','Indica que has terminado y responde sin mirar el texto.'],
  ],
};

function Circle({step,reduced}:{step:number;reduced:boolean}) {
  const scale = useRef(new Animated.Value(0.65)).current;
  useEffect(()=>{
    const toValue = step === 1 ? 1 : 0.65;
    if (reduced) { scale.setValue(toValue); return; }
    const motion=Animated.timing(scale,{toValue,duration:1900,
      easing:Easing.inOut(Easing.sin),useNativeDriver:Platform.OS!=='web'});
    motion.start();
    return ()=>motion.stop();
  },[step,reduced,scale]);
  return <Animated.View style={[s.circle,{transform:[{scale}]}]}><View style={s.dot}/></Animated.View>;
}

type DemoProps={id:string;direction?:Direction;onOpen?:()=>void};
export function ExerciseDemo({id,onOpen,direction=0}:DemoProps) {
  return examples[id] ? <Example key={id+direction} id={id} direction={direction} onOpen={onOpen} /> : null;
}

function Example({id,onOpen,direction=0}:DemoProps) {
  const reduced=useReduced();
  const [shown,show]=useState(false);
  const [running,play]=useState(false);
  const [step,go]=useState(0);
  const [icon,word,base]=examples[id][step];
  const order=sequence(3,direction);
  const caption=id!=='schulte'?base:direction===2?
    ['En una tabla de 3 × 3, empieza por el menor, el 1.','Salta al mayor, el 9.','Vuelve al menor que queda, el 2. Continúa con 8, 3, 7…'][step]:
    direction===1?['En una tabla de 3 × 3, empieza por el 9.','Resta uno y localiza el 8.','Sigue con el 7 hasta llegar al 1.'][step]:base;
  useEffect(()=>{
    if (!running) return;
    if (reduced || step===2) { play(false); return; }
    const timer=setTimeout(()=>go(step+1),3600);
    return ()=>clearTimeout(timer);
  },[running,step,reduced]);
  function begin() { onOpen?.(); go(0); show(true); play(!reduced); }
  function move(next:number) { play(false); go(next); }
  const action=(glyph:Icon,label:string,run:()=>void)=>
    <Pressable accessibilityRole="button" onPress={run}
      style={({pressed})=>[s.action,pressed&&{opacity:.6}]}>
      <Ionicons name={glyph} color={teal} size={18}/><Text style={s.label}>{label}</Text>
    </Pressable>;
  const video=videos[id];
  const [failed,setFailed]=useState(false);
  if (!shown) return <View style={s.row}>
    {action('play-circle-outline','Ver ejemplo y por qué funciona',begin)}
    {video&&video.url.startsWith('https://')&&action('videocam-outline','Ver vídeo',()=>{
      Linking.openURL(video.url).catch(()=>setFailed(true));
    })}
    {video&&failed&&<Text style={s.caption}>{video.transcript}</Text>}
  </View>;
  return <View style={s.panel}>
    <View style={s.row}>
      <Text style={s.label}>Ejemplo · {step+1} de 3</Text>
      {action('close-outline','Cerrar',()=>{play(false);show(false);})}
    </View>
    <View style={s.stage}>
      <HintDiagram id={id} step={step} reduced={reduced}/>
      {id==='focus_circle' ? <Circle step={step} reduced={reduced}/> :
        id==='schulte' ? <View style={s.grid}>
          {[4,1,7,3,6,9,8,2,5].map(n=><View key={n} style={[s.cell,order.indexOf(n)<step&&s.done,n===order[step]&&s.active]}>
            <Text style={[s.label,n===order[step]&&{color:'white'}]}>{n}</Text>
          </View>)}
        </View> :
        <Reveal key={step} reduced={reduced} style={{alignItems:'center',gap:6}}>
          <Ionicons name={icon} color={teal} size={26}/>
          <Text style={s.word}>{word}</Text>
        </Reveal>}
    </View>
    <Text accessibilityLiveRegion="polite" style={s.caption}>{caption}</Text>
    {step===2&&<Reveal reduced={reduced} style={{gap:6,padding:12,borderRadius:12,backgroundColor:'#F7EBCF'}}>
      <Text style={s.label}>¿Por qué practicarlo?</Text>
      <Text accessibilityLiveRegion="polite" style={s.caption}>{whyPractice[id]}</Text>
    </Reveal>}
    {video&&<Text selectable style={s.caption}>{video.transcript}</Text>}
    <View style={s.row}>
      {step>0 && action('arrow-back','Atrás',()=>move(step-1))}
      {running && action('pause','Pausa',()=>play(false))}
      {step===2 ? action('refresh','Repetir',begin) : action('arrow-forward','Siguiente',()=>move(step+1))}
    </View>
  </View>;
}

const s=StyleSheet.create({
  panel:{backgroundColor:paper,borderRadius:18,paddingHorizontal:14,paddingVertical:4,gap:9,
    borderWidth:1,borderColor:'#DBE0D4',width:'100%'},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:5},
  action:{flexShrink:1,minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:5},
  label:{flexShrink:1,fontSize:14,color:teal,fontWeight:'600'},
  stage:{backgroundColor:'#E7EEE5',borderRadius:13,minHeight:92,padding:9,alignItems:'center',justifyContent:'center'},
  circle:{width:76,height:76,borderRadius:38,backgroundColor:teal,alignItems:'center',justifyContent:'center'},
  dot:{width:11,height:11,borderRadius:6,backgroundColor:'white'},
  grid:{flexDirection:'row',flexWrap:'wrap',gap:5,width:112},
  cell:{width:34,height:30,borderRadius:7,backgroundColor:'white',alignItems:'center',justifyContent:'center'},
  done:{backgroundColor:'#BFD8BB'},
  active:{backgroundColor:teal},
  word:{fontFamily:serif,fontSize:21,lineHeight:26,color:ink,textAlign:'center'},
  caption:{fontSize:15,lineHeight:21,color:ink,minHeight:44},
});
