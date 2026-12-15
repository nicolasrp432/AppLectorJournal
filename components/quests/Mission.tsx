import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { QUESTS } from '../../constants/quests';
import { useTrail } from '../../store/useTrail';
import { usePrefsStore } from '../../store/usePrefsStore';
import { dueAt, solved, summary, type Draft } from '../../lib/trail';
import { Button, Link, Meter, Reveal, font, ink, paper, teal, u } from './ui';
import { Focus } from './Focus';

export function Mission({reduced,onClose}:{reduced:boolean;onClose:()=>void}) {
  const {trail,send,error} = useTrail();
  const [finished,setFinished] = useState<Draft>();
  const [leaving,setLeaving] = useState(false);
  const [big,setBig] = useState(false);
  const {width} = useWindowDimensions();
  const size=usePrefsStore(s=>s.prefs.font_size);
  const textSize=Math.max(18,Math.min(30,size||18))+(big?4:0);
  const d=finished??trail.draft;
  const quest=QUESTS.find(q=>q.id===d?.id);
  const scroll=useRef<ScrollView>(null);
  const step = finished?'done':d?.step;
  const review = d?.mode==='review';
  const page = leaving?'leave':step;
  const correct = !!d && !!quest && solved(quest,d);
  const title = leaving?'¿Hacemos una pausa?':step==='read'?quest?.title:
    step==='recall'?'¿Qué recuerdas?':step==='compare'?'Compara las pistas':
    step==='apply'?(d?.sequence?'Ordena las pistas':'Un caso nuevo'):step==='explain'?(correct?'¡Bien visto!':'Volvamos a la pista'):
    review?'¡Repaso completado!':d?.mode==='practice'?'¡Práctica completada!':'¡Misión completada!';
  useEffect(()=>{
    scroll.current?.scrollTo({y:0,animated:false});
    if (title && Platform.OS!=='web') AccessibilityInfo.announceForAccessibility(title);
  },[page,title]);
  if(!d||!quest) return null;
  const record=trail.records[d.id];
  const steps=review?['recall','compare']:['read','recall','compare','apply','explain'];
  const n=finished?steps.length:steps.indexOf(d.step)+1;
  const wide=width>=900 && step==='compare';
  const close=()=>{ if(finished) onClose(); else setLeaving(v=>!v); };
  const finish=()=>{
    if(!trail.draft) return;
    setFinished(d); send({type:'finish',now:Date.now()});
    if(!reduced && Platform.OS!=='web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(()=>{});
  };
  const report=summary(trail);
  const choice=d.choice??0;
  const sequence=d.sequence;
  const puzzle=quest.sequence;
  const when=record?dueAt(record):Infinity;
  return <Modal visible animationType={reduced?"none":"fade"} presentationStyle="fullScreen" onRequestClose={close}>
    <SafeAreaView style={{flex:1,backgroundColor:paper}}>
      <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
        <View style={[u.row,{paddingHorizontal:16,width:'100%',maxWidth:960,alignSelf:'center',paddingTop:8,paddingBottom:6,gap:16}]}>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={leaving?'Volver':'Salir'}
            style={{width:46,height:46,justifyContent:'center',alignItems:'center'}}>
            <Ionicons name={leaving?'arrow-back':'close'} size={25} color={ink}/>
          </Pressable>
          <Meter value={n/steps.length}/><Text style={u.label}>{review?'Repaso':'Misión'} {n}/{steps.length}</Text>
        </View>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{
          alignSelf:'center',width:'100%',maxWidth:wide?960:700,paddingHorizontal:width>=600?32:18,paddingTop:width>=600?30:14,paddingBottom:48}}>
          <Reveal reduced={reduced} key={page} style={{gap:19}}>
            <View style={u.between}>
              <View style={{flex:1,gap:6}}>
                <Text style={u.label}>{review?'Recuerdo diferido':quest.skill}</Text>
                <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[u.h1,width<390&&{fontSize:26,lineHeight:31}]}>{title}</Text>
              </View>
              {!leaving&&step!=='done'&&<Focus key={page} size={width>=600?102:73} reduced={reduced}
                mood={step==='read'?'read':step==='compare'?'hint':step==='explain'?(correct?'cheer':'hint'):'think'}/>}
            </View>
            {error&&<Text style={u.note}>No se pudo guardar en el dispositivo. Esta sesión es temporal.</Text>}
            {leaving?<View style={{gap:12}}>
              <Text style={u.body}>{error?'Vuelve para no perder este intento.':'Podrás retomar este paso en el mismo dispositivo.'}</Text>
              <Button label="Seguir jugando" run={()=>setLeaving(false)}/>
              <Button secondary icon="bookmark-outline" label={error?'Salir':'Guardar y salir'} run={onClose}/>
              <Link label="Descartar este intento" run={()=>{send({type:'discard'});onClose();}}/>
            </View>:step==='read'?<>
              <View style={u.card}>
                {quest.story.split('\n\n').map((p,i)=><Text key={i} selectable style={[u.body,{fontSize:textSize,lineHeight:Math.round(textSize*1.6)}]}>{p}</Text>)}
              </View>
              <Text style={u.note}>Lee a tu ritmo. En el siguiente paso se ocultará la historia.</Text>
              <Button label="Ya lo leí" run={()=>send({type:'recall'})}/>
              <Link icon="text" label={big?'Tamaño normal':'Aumentar texto'} run={()=>setBig(!big)}/>
            </>:step==='recall'?<>
              <Text style={u.body}>{review?quest.review:quest.prompt}</Text>
              <TextInput value={d.answer} onChangeText={text=>send({type:'write',text})} multiline maxLength={800}
                textAlignVertical="top" accessibilityLabel="Tu explicación" placeholder="Escribe con tus palabras…" placeholderTextColor="#66788A"
                style={[u.card,u.body,{minHeight:156,fontSize:18,lineHeight:27,borderColor:'#9BBAC2'}]}/>
              <Button label="Comprobar" disabled={!d.answer.trim()} run={()=>send({type:'compare',skip:false})}/>
              <Link label="No lo recuerdo" run={()=>send({type:'compare',skip:true})}/>
              <Text style={u.note}>Tu respuesta se queda en este dispositivo. Tú la compararás con el relato.</Text>
            </>:step==='compare'?<>
              <View style={{flexDirection:wide?'row':'column',gap:12}}>
                <View style={[u.card,wide&&{flex:1}]}>
                  <Text style={u.label}>Tu explicación</Text>
                  <Text style={u.body}>{d.skipped?'No lo recuerdo.':d.answer}</Text>
                </View>
                <View style={[u.card,{backgroundColor:'#E2F8EE',borderColor:'#B4E5D3'},wide&&{flex:1}]}>
                  <Text style={u.label}>En el relato</Text><Text style={u.body}>«{quest.evidence}»</Text>
                </View>
              </View>
              {review&&record&&<View style={{gap:4}}>
                <Text style={u.label}>Tu primer intento</Text>
                <Text style={u.note}>{record.skipped?'Pediste una pista.':record.answer}</Text>
              </View>}
              <Text style={u.body}>{d.skipped?'Estas eran las dos ideas clave. Puedes intentarlo de nuevo más adelante.':'Marca solo las ideas que ya incluía tu respuesta, aunque usaras otras palabras.'}</Text>
              {quest.ideas.map((idea,index)=><Pressable key={index} disabled={d.skipped}
                accessibilityRole={d.skipped?'text':'checkbox'} accessibilityState={{checked:d.checks.includes(index)}}
                onPress={()=>send({type:'toggle',index})} style={[u.card,u.row,{padding:15},d.checks.includes(index)&&{borderColor:teal,backgroundColor:'#EEFAF3'}]}>
                <Ionicons name={d.skipped?'bulb-outline':d.checks.includes(index)?'checkbox':'square-outline'} size={24} color={teal}/>
                <Text style={[u.body,{flex:1}]}>{idea}</Text>
              </Pressable>)}
              {!d.skipped&&<Text style={u.note}>Autoevaluación · {d.checks.length} de {quest.ideas.length} ideas. Puedes seguir sin marcar ninguna.</Text>}
              <Button label={review?'Terminar repaso':'Resolver otro caso'} run={review?finish:()=>send({type:'apply'})}/>
            </>:step==='apply'&&sequence&&puzzle?<>
              <Text style={[u.body,{fontSize:18,lineHeight:28}]}>{puzzle.task}</Text>
              <Text style={u.note}>Toca cada ficha en orden. Vuelve a tocarla para quitarla.</Text>
              <View style={{gap:10}}>
                {d.order.map(index=>{
                  const position=sequence.indexOf(index)+1;
                  return <Pressable key={index} accessibilityRole="button"
                    accessibilityState={{selected:!!position}}
                    accessibilityLabel={puzzle.tiles[index]+(position?', posición '+position+', quitar':'')}
                    onPress={()=>send({type:'tile',index})}
                    style={({pressed})=>[u.card,u.row,{padding:13,borderColor:position?teal:'#CDDDE5',
                      backgroundColor:position?'#E2F8EE':pressed?'#EFF4F9':'white'}]}>
                    <View style={{width:36,height:36,borderRadius:18,backgroundColor:position?teal:'#EAF0F7',alignItems:'center',justifyContent:'center'}}>
                      <Reveal reduced={reduced} key={position}>
                        <Text style={{fontFamily:font.heading,color:position?'white':teal,fontSize:19}}>{position||'+'}</Text>
                      </Reveal>
                    </View>
                    <Text style={[u.body,{flex:1}]}>{puzzle.tiles[index]}</Text>
                    {!!position&&<Ionicons name="close" size={18} color={teal}/>}
                  </Pressable>;
                })}
              </View>
              <Button label="Comprobar orden" disabled={sequence.length!==puzzle.tiles.length} run={()=>send({type:'submitOrder'})}/>
            </>:step==='apply'?<>
              <Text style={[u.body,{fontSize:18,lineHeight:28}]}>{quest.question}</Text>
              {d.order.map((option,i)=><Pressable key={option} accessibilityRole="button" onPress={()=>send({type:'pick',choice:option})}
                style={({pressed})=>[u.card,u.row,{padding:16,backgroundColor:pressed?'#DAF6E9':'white'}]}>
                <Text style={[u.label,{fontSize:16,width:25}]}>{'ABC'[i]}</Text>
                <Text style={[u.body,{flex:1}]}>{quest.options[option].label}</Text>
              </Pressable>)}
            </>:step==='explain'&&sequence&&puzzle?<>
              <View style={[u.card,{backgroundColor:correct?'#E2F8EE':'#FFF3D6'}]}>
                <Text style={u.label}>Tu orden</Text>
                {sequence.map((index,i)=><Text key={index} style={u.body}>{i+1}. {puzzle.tiles[index]}</Text>)}
              </View>
              <View style={u.card}>
                {!correct&&<>
                  <Text style={u.label}>Orden correcto</Text>
                  {puzzle.tiles.map((tile,i)=><Text key={tile} style={u.body}>{i+1}. {tile}</Text>)}
                </>}
                <Text style={u.body}>{puzzle.why}</Text>
              </View>
              <Button label="Terminar misión" icon="checkmark" run={finish}/>
            </>:step==='explain'?<>
              <View style={[u.card,{backgroundColor:correct?'#E2F8EE':'#FFF3D6'}]}>
                <Text style={u.label}>Elegiste</Text>
                <Text style={[u.body,{fontFamily:font.bodyBold}]}>{quest.options[choice].label}</Text>
                <Text style={u.body}>{quest.options[choice].feedback}</Text>
              </View>
              {!correct&&<View style={u.card}><Text style={u.label}>Mejor opción</Text>
                <Text style={[u.body,{fontFamily:font.bodyBold}]}>{quest.options[quest.correct].label}</Text>
                <Text style={u.body}>{quest.options[quest.correct].feedback}</Text></View>}
              <Button label="Terminar misión" icon="checkmark" run={finish}/>
            </>:<>
              <View style={{alignItems:'center',gap:14}}>
                <Focus mood="cheer" size={width<400?130:172} reduced={reduced}/>
                <View style={u.row}><Ionicons name="star" color="#DB8D04" size={26}/>
                  <Text style={u.h2}>{d.mode==='practice'?'Práctica libre':'+1 estrella'} · {report.stars} en total</Text>
                </View>
              </View>
              <View style={u.card}>
                <Text style={u.body}>{d.skipped?'Has visto las pistas tras pedir ayuda.':`Autoevaluación · ${d.checks.length} de ${quest.ideas.length} ideas recordadas.`}</Text>
                {!review&&<Text style={u.body}>{correct?'Resolviste el nuevo caso.':'Ya sabes qué pista revisar en el nuevo caso.'}</Text>}
                {d.mode==='practice'&&<Text style={u.note}>Se conserva el resultado del primer intento.</Text>}
                <Text style={u.note}>{Number.isFinite(when)?'Próximo repaso a partir del '+new Date(when).toLocaleString('es-ES',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+'.':'Has terminado los dos repasos de esta misión.'}</Text>
              </View>
              <Button label="Volver al valle" icon="map-outline" run={onClose}/>
            </>}
          </Reveal>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </Modal>;
}
