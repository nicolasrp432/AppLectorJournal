import { challenge, reasons, xpFor } from '../../lib/expedition';
import { useReader } from '../../store/useReaderSettings';
import { StoryReader } from './StoryReader';
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { QUESTS } from '../../constants/quests';
import { useTrail } from '../../store/useTrail';
import { usePrefsStore } from '../../store/usePrefsStore';
import { dueAt, solved, type Draft } from '../../lib/trail';
import { Button, Link, Meter, Reveal, font, ink, u } from './ui';
import { Coach } from './Coach';
import { Guide } from './Guide';
import { Practice } from './Practice';
import { Tutor } from './Tutor';
import { Dictation } from '../ui/Dictation';
import { Valley } from './Valley';
import { useAdventure, useAppearance } from './useAppearance';
import { ExerciseDemo } from './ExerciseDemo';
import { VideoLesson } from './VideoLesson';
import { exerciseFilms } from '../../constants/lessons';

export function Mission({reduced,onClose}:{reduced:boolean;onClose:()=>void}) {
  const {trail,send,error} = useTrail();
  const [finished,setFinished] = useState<Draft>();
  const [leaving,setLeaving] = useState(false);
  const [extra,setExtra] = useState(false);
  const [big,setBig] = useState(false);
  const [tutor,setTutor] = useState(false);
  const {accent:teal,paper,tint,guest}=useAppearance();
  const reader=useReader();
  const {points}=useAdventure();
  const spaced=usePrefsStore(s=>guest?reader.spaced:s.prefs.dyslexia_font);
  const {width} = useWindowDimensions();
  const size=usePrefsStore(s=>guest?reader.size:s.prefs.font_size);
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
  if (extra) return <Practice initial={d.id} onClose={onClose}/>;
  const stage=challenge(d.id);
  const reason=reasons[d.id];
  const film=exerciseFilms[d.id];
  const record=trail.records[d.id];
  const steps=review?['recall','compare']:['read','recall','compare','apply','explain'];
  const n=finished?steps.length:steps.indexOf(d.step)+1;
  const desktop=width>=970&&!leaving;
  const wide=desktop&&step==='compare';
  const close=()=>{ if(tutor) setTutor(false); else if(finished) onClose(); else setLeaving(v=>!v); };
  const finish=()=>{
    if(!trail.draft) return;
    setFinished(d); send({type:'finish',now:Date.now()});
    if(!reduced && Platform.OS!=='web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(()=>{});
  };
  const choice=d.choice??0;
  const selection=d.selection;
  const sequence=d.sequence;
  const puzzle=quest.sequence;
  const when=record?dueAt(record):Infinity;
  const guide=step==='read'?'calm':step==='recall'?'memo':step==='apply'&&sequence?'swift':
    step==='explain'&&correct?'joy':step==='apply'&&d.id==='maleta'?'boss':'focus';
  return <Modal visible animationType={reduced?"none":"fade"} presentationStyle="fullScreen" onRequestClose={close}>
    <SafeAreaView style={{flex:1,backgroundColor:paper}}>
      {tutor&&<Tutor quest={quest} step={step??d.step} guest={guest} onClose={()=>setTutor(false)}/>}<KeyboardAvoidingView style={{flex:1,display:tutor?'none':'flex'}} behavior={Platform.OS==='ios'?'padding':undefined}>
        <View style={[u.row,{paddingHorizontal:16,width:'100%',maxWidth:960,alignSelf:'center',paddingTop:8,paddingBottom:6,gap:9}]}>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={leaving?'Volver':'Salir'}
            style={{width:46,height:46,justifyContent:'center',alignItems:'center'}}>
            <Ionicons name={leaving?'arrow-back':'close'} size={25} color={ink}/>
          </Pressable>
          <Meter value={n/steps.length}/><Text style={u.note}>{n} / {steps.length}</Text>
          {!leaving&&<Link label="Tutor" icon="chatbubble-ellipses-outline" run={()=>setTutor(true)}/>}
        </View>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{
          alignSelf:'center',width:'100%',maxWidth:desktop?1190:700,paddingHorizontal:width>=600?32:20,paddingTop:width>=600?30:14,paddingBottom:46,flexGrow:1,justifyContent:desktop?'center':'flex-start'}}>
          <Reveal reduced={reduced} key={page} style={{gap:desktop?54:19,flexDirection:desktop?'row':'column',alignItems:desktop?'center':'stretch'}}>
            <View style={[desktop&&{flex:0.84},{gap:20}]}>
            <View style={u.between}>
              <View style={{flex:1,gap:6}}>
                <Text style={u.label}>{review?'Recuerdo diferido':quest.skill}</Text>
                <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[u.h1,desktop&&{fontSize:48,lineHeight:54},width<390&&{fontSize:30,lineHeight:35}]}>{title}</Text>
              </View>

            </View>
            {!leaving&&step!=='done'&&<Coach key={page} name={guide} mood={step==='read'?'read':step==='explain'?(correct?'success':'retry'):'think'}
              message={step==='read'?'Lee a tu ritmo. Con Guía puedes seguir el texto palabra a palabra. Después lo ocultaré.':
                step==='recall'?'Cuéntamelo como si habláramos. Puedes usar el micrófono o escribir.':
                step==='compare'?'Marca solo las ideas que ya estaban en tu respuesta. Las palabras pueden ser distintas.':
                step==='apply'?(sequence?'Ordena las pistas. Toca otra vez una ficha si quieres cambiarla.':'Busca qué tiene en común este caso con la historia.'):
                correct?'Encontraste la pista clave. Prueba a explicarla en una frase.':'Vamos a revisar la pista que cambia la respuesta.'}/>}
            {desktop&&(step==='read'||step==='done')&&<View style={{borderRadius:18,overflow:'hidden'}}><Valley id={d.id} height={180}/></View>}
            {desktop&&step==='recall'&&<Text style={u.body}>{review?quest.review:quest.prompt}</Text>}
            {desktop&&step==='apply'&&<Text style={[u.body,{fontSize:19,lineHeight:29}]}>{sequence&&puzzle?puzzle.task:quest.question}</Text>}
            {desktop&&(step==='apply'||step==='read')&&<ExerciseDemo id={d.id} spoils/>}
            </View>
            <View style={[desktop&&{flex:1.26},{gap:16}]}>
            {error&&<Text style={u.note}>No se pudo guardar en el dispositivo. Esta sesión es temporal.</Text>}
            {leaving?<View style={{gap:12}}>
              <Text style={u.body}>{error?'Vuelve para no perder este intento.':'Podrás retomar este paso en el mismo dispositivo.'}</Text>
              <Button label="Seguir jugando" run={()=>setLeaving(false)}/>
              <Button secondary icon="bookmark-outline" label={error?'Salir':'Guardar y salir'} run={onClose}/>
              <Link label="Descartar este intento" run={()=>{send({type:'discard'});onClose();}}/>
            </View>:step==='read'?<>
              {stage.goal&&<Text style={[u.note,{color:teal}]}>{stage.goal}</Text>}
              <StoryReader text={quest.story} size={textSize+(desktop?4:1)} spaced={spaced} paused={tutor}/>
              <Button label="Ya lo leí" run={()=>send({type:'recall'})}/>
              {!desktop&&<ExerciseDemo id={d.id} spoils/>}
              <Link icon="text" label={big?'Tamaño normal':'Aumentar texto'} run={()=>setBig(!big)}/>
            </>:step==='recall'?<>
              {!desktop&&<Text style={u.body}>{review?quest.review:quest.prompt}</Text>}
              <TextInput value={d.answer} onChangeText={text=>send({type:'write',text})} multiline maxLength={800}
                textAlignVertical="top" accessibilityLabel="Tu explicación" placeholder="Escribe o dicta tu respuesta…" placeholderTextColor="#66788A"
                style={[u.card,u.body,{minHeight:156,fontSize:18,lineHeight:27,borderColor:'#9BBAC2'}]}/>
              <View style={u.between}>
                <Dictation draftField={`mission:${d.id}`} value={d.answer} onChangeText={text=>send({type:'write',text})} maxLength={800}/>
                <Text style={u.note}>{d.answer.length} / 800</Text>
              </View>
              <Button label="Comprobar" disabled={!d.answer.trim()} run={()=>send({type:'compare',skip:false})}/>
              {!d.answer.trim()&&<Link label="No lo recuerdo" run={()=>send({type:'compare',skip:true})}/>}
              <Text style={u.note}>Revisa tu respuesta antes de comprobarla. Después verás la cita del relato.</Text>
            </>:step==='compare'?<>
              <View style={{flexDirection:wide?'row':'column',gap:12}}>
                <View style={[u.card,wide&&{flex:1}]}>
                  <Text style={u.label}>Tu explicación</Text>
                  <Text style={u.body}>{d.skipped?'No lo recuerdo.':d.answer}</Text>
                </View>
                <View style={[u.card,{backgroundColor:tint,borderColor:'#CCD9CB'},wide&&{flex:1}]}>
                  <Text style={u.label}>En el relato</Text><Text style={u.body}>«{quest.evidence}»</Text>
                </View>
              </View>
              {review&&record&&<View style={{gap:4}}>
                <Text style={u.label}>Tu primer intento</Text>
                <Text style={u.note}>{record.skipped?'Elegiste «No lo recuerdo».':record.answer||'Respuesta guardada en otro dispositivo.'}</Text>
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
              {!desktop&&<Text style={[u.body,{fontSize:18,lineHeight:28}]}>{puzzle.task}</Text>}
              <Text style={u.note}>Toca cada ficha en orden. Vuelve a tocarla para quitarla.</Text>
              <View style={{gap:10}}>
                {d.order.map(index=>{
                  const position=sequence.indexOf(index)+1;
                  return <Pressable key={index} accessibilityRole="button"
                    accessibilityState={{selected:!!position}}
                    accessibilityLabel={puzzle.tiles[index]+(position?', posición '+position+', quitar':'')}
                    onPress={()=>send({type:'tile',index})}
                    style={({pressed})=>[u.card,u.row,{padding:13,borderColor:position?teal:'#CDDDE5',
                      backgroundColor:position?tint:pressed?'#EFF4F9':'white'}]}>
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
              {!desktop&&<ExerciseDemo id={d.id} spoils/>}
              <Button label="Comprobar orden" disabled={sequence.length!==puzzle.tiles.length} run={()=>send({type:'submitOrder'})}/>
            </>:step==='apply'?<>
              {!desktop&&<Text style={[u.body,{fontSize:18,lineHeight:28}]}>{quest.question}</Text>}
              {d.order.map((option,i)=><Pressable key={option} accessibilityRole="button" accessibilityState={{selected:selection===option}} onPress={()=>send({type:'select',choice:option})}
                style={({pressed})=>[u.card,u.row,{padding:16,backgroundColor:pressed||selection===option?tint:'white',borderColor:selection===option?teal:'#DEDFD5'}]}>
                <Text style={[u.label,{fontSize:16,width:25}]}>{'ABC'[i]}</Text>
                <Text style={[u.body,{flex:1}]}>{quest.options[option].label}</Text>
                {selection===option&&<Ionicons name="radio-button-on" size={20} color={teal}/>}
              </Pressable>)}
              {reason&&selection!==undefined&&<Reveal reduced={reduced} style={u.card}>
                <Text style={u.label}>Justifica tu decisión</Text>
                <Text style={u.body}>¿En qué regla te apoyas?</Text>
                {[...d.order,-1].map(index=><Pressable key={index} accessibilityRole="radio"
                  aria-checked={d.reason===index} accessibilityState={{checked:d.reason===index}} onPress={()=>send({type:'reason',index})}
                  style={[u.row,{padding:10,minHeight:48,borderRadius:12,backgroundColor:d.reason===index?tint:'transparent'}]}>
                  <Ionicons name={d.reason===index?'radio-button-on':'radio-button-off'} size={19} color={teal}/>
                  <Text style={[u.body,{flex:1}]}>{index===-1?'Aún no lo sé':reason.options[index]}</Text>
                </Pressable>)}
              </Reveal>}
              <Button label="Comprobar respuesta" disabled={selection===undefined||!!reason&&d.reason===undefined} run={()=>{if(selection!==undefined)send({type:'pick',choice:selection});}}/>
              {!desktop&&<ExerciseDemo id={d.id} spoils/>}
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
              {reason&&d.reason!==undefined&&<View style={[u.card,{backgroundColor:tint}]}>
                <Text style={u.label}>{reason.correct===d.reason?'Regla identificada':'La regla que ayuda'}</Text>
                <Text style={u.body}>{reason.why}</Text>
              </View>}
              {!correct&&<View style={u.card}><Text style={u.label}>Mejor opción</Text>
                <Text style={[u.body,{fontFamily:font.bodyBold}]}>{quest.options[quest.correct].label}</Text>
                <Text style={u.body}>{quest.options[quest.correct].feedback}</Text></View>}
              <Button label="Terminar misión" icon="checkmark" run={finish}/>
            </>:<>
              <View style={{alignItems:'center',gap:14}}>
                <Guide name="joy" interactive mood="success" size={112} still={reduced}/>
                <View style={u.row}><Ionicons name="star" color="#DB8D04" size={26}/>
                  <Text style={u.h2}>{d.mode==='practice'?'Práctica libre':'+'+xpFor(d.mode)+' XP · '+points+' disponibles'}</Text>
                </View>
              </View>
              <View style={u.card}>
                <Text style={u.body}>{d.skipped?'Elegiste «No lo recuerdo» y revisaste las pistas.':`Autoevaluación · ${d.checks.length} de ${quest.ideas.length} ideas recordadas.`}</Text>
                {!review&&<Text style={u.body}>{correct?'Resolviste el nuevo caso.':'Ya sabes qué pista revisar en el nuevo caso.'}</Text>}
                {d.mode==='practice'&&<Text style={u.note}>Se conserva el resultado del primer intento.</Text>}
                {d.mode!=='practice'&&<Text style={u.note}>Los premios por progreso son gratis. Solo gastas XP al confirmar una compra.</Text>}
                <Text style={u.note}>{Number.isFinite(when)?'Próximo repaso a partir del '+new Date(when).toLocaleString('es-ES',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+'.':'Has terminado los dos repasos de esta misión.'}</Text>
              </View>
              {film&&<VideoLesson label="La historia detrás del caso" lesson={film}/>}
              <Button label="Volver al valle" icon="map-outline" run={onClose}/>
              <Button secondary label="Probar un reto extra" icon="grid-outline" run={()=>setExtra(true)}/>
            </>}
            </View>
          </Reveal>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </Modal>;
}
