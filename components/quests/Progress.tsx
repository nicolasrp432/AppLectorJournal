import { LinearGradient } from 'expo-linear-gradient';
import { WeekChart } from './WeekChart';
import { SerialSummary } from './SerialLink';
import {LearningLink} from './LearningLink';
import {directions,diagnostics} from '../../lib/training';
import {useReader} from '../../store/useReaderSettings';
import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Icon as Ionicons } from '../ui/Icon';
import { useAdventure, useAppearance } from './useAppearance';
import { SyncPanel } from './SyncPanel';
import { extraWorlds } from '../../lib/worlds';
import { worldThemes } from './worldKit';
import { QUESTS } from '../../constants/quests';
import { dueAt, solved } from '../../lib/trail';
import { activityReport, calendarDay, asLocalDate, calendarWindow, type DayCounts } from '../../lib/activity';
import { useSessionStore } from '../../store/useSessionStore';
import { useTrail } from '../../store/useTrail';
import { Reveal,useReduced,Button, Link, Meter, font, ink, teal, u, useNow, type Icon } from './ui';

const worldOrder = ([1, ...extraWorlds, 5] as const).slice().sort((a,b)=>a-b);
const levels = ['#E6EAE2', '#ACD8AD', '#69B487', '#338462', '#14523F'];
const labels = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const dateLabel = (day: number, full = false) => asLocalDate(day).toLocaleDateString('es-ES',
  full ? { weekday:'long', day:'numeric', month:'long', year:'numeric' } : { day:'numeric', month:'short' });
const plural = (n: number, singular: string, multiple = singular + 's') =>
  n + ' ' + (n === 1 ? singular : multiple);

function detail(counts?: DayCounts) {
  if (!counts) return 'Sin actividad registrada';
  return [
    counts.mission && plural(counts.mission, 'misión', 'misiones'),
    counts.review && plural(counts.review, 'repaso'),
    counts.practice && plural(counts.practice, 'práctica libre', 'prácticas libres'),
    counts.classic && plural(counts.classic, 'sesión clásica', 'sesiones clásicas'),
  ].filter(Boolean).join(' · ');
}

type Report = ReturnType<typeof activityReport>;

function Calendar({ report }: { report: Report }) {
  const reduced=useReduced();
  const { days, today, earliest } = report;
  const [size, setSize] = useState(280);
  const [picked, setPicked] = useState<number>();
  const [page, setPage] = useState(0);
  const columns = Math.max(4, Math.min(20, Math.floor((size - 25) / 26)));
  const rowHeight = Math.min(32, Math.max(24, Math.floor((size - 25) / columns)));
  const lastSunday = calendarWindow(today, columns, 0).first + columns * 7 - 1;
  const offset = Math.min(page, Math.floor((lastSunday - earliest) / (7 * columns)));
  const { weeks, first, last } = calendarWindow(today, columns, offset);
  const selected = picked !== undefined && picked >= first && picked <= last ? picked : last;
  let active = 0;
  let sessions = 0;
  for (let day = first; day <= last; day++) {
    if (days.has(day)) active++;
    sessions += days.get(day)?.total ?? 0;
  }

  function browse(previous: boolean) {
    const disabled = previous ? first <= earliest : !offset;
    return <Pressable disabled={disabled} accessibilityRole="button"
      accessibilityState={{ disabled }} accessibilityLabel={previous ? 'Semanas anteriores' : 'Semanas siguientes'}
      onPress={() => { setPicked(undefined); setPage(offset + (previous ? 1 : -1)); }}
      style={({pressed})=>({width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center',
        backgroundColor:pressed?'#DDEBDC':'#EFF1E9',opacity:disabled?0.42:1})}>
      <Ionicons name={previous?'chevron-back':'chevron-forward'} size={18} color={ink}/>
    </Pressable>;
  }

  return <View style={[u.card,{padding:16,gap:12}]}>
    <View style={u.between}>
      <View style={{flex:1,gap:4}}>
        <Text style={u.h2} accessibilityRole="header">Actividad</Text>
        <Text style={u.note}>{dateLabel(first)} – {dateLabel(last)} {asLocalDate(last).getFullYear()}</Text>
      </View>
      <View style={u.row}>{browse(true)}{browse(false)}</View>
    </View>
    <Text style={[u.note,{color:ink}]}>{plural(active,'día activo','días activos')} · {plural(sessions,'sesión','sesiones')}</Text>
    <View onLayout={e=>setSize(e.nativeEvent.layout.width)}>
    <Reveal key={first} reduced={reduced} style={{flexDirection:'row'}}>
      <View style={{width:25}}>
        {labels.map(label=><View key={label} style={{height:rowHeight,justifyContent:'center'}}>
          <Text accessible={false} style={[u.note,{fontSize:12}]}>{label}</Text>
        </View>)}
      </View>
      {weeks.map(week=><View key={week[0]} style={{flex:1}}>
        {week.map(day=>{
          if (day > today) return <View key={day} style={{height:rowHeight}}/>;
          const counts = days.get(day);
          const isSelected = day === selected;
          const color = levels[Math.min(levels.length - 1,counts?.total ?? 0)];
          return <Pressable key={day} accessibilityRole="button" accessibilityState={{selected:isSelected}}
            accessibilityLabel={dateLabel(day,true) + ', ' + detail(counts)}
            onPress={()=>setPicked(day)}
            style={({pressed})=>({height:rowHeight,padding:isSelected?0:2,opacity:pressed?0.58:1})}>
            <View style={{flex:1,borderWidth:isSelected?2:0,borderColor:ink,borderRadius:6,
              padding:isSelected?2:0}}>
              <View style={{flex:1,backgroundColor:color,borderRadius:isSelected?2:4,
                justifyContent:'center',alignItems:'center'}}>
                {day===today&&<View style={{width:6,height:6,borderRadius:3,
                  backgroundColor:(counts?.total??0)>=3?'white':ink}}/>}
              </View>
            </View>
          </Pressable>;
        })}
      </View>)}
    </Reveal></View>
    <View style={[u.between,{flexWrap:'wrap'}]}>
      <Text style={u.note}>Sesiones al día</Text>
      <View style={[u.row,{gap:5}]}>
        {levels.map((color,i)=><View key={color} style={{width:25,height:22,borderRadius:5,
          backgroundColor:color,alignItems:'center',justifyContent:'center'}}>
          <Text style={{fontFamily:font.body,color:i>2?'white':ink,fontSize:12}}>{i===4?'4+':i}</Text>
        </View>)}
      </View>
    </View>
    <View accessibilityLiveRegion="polite" style={{padding:13,gap:4,borderRadius:13,backgroundColor:'#F3F4EC'}}>
      <Text style={[u.note,{fontFamily:font.bodyBold,color:ink}]}>{selected===today?'Hoy · ':''}{dateLabel(selected,true)}</Text>
      <Text style={u.note}>{detail(days.get(selected))}</Text>
    </View>
    {selected!==today&&<Link label="Volver a hoy" icon="today-outline" run={()=>{setPage(0);setPicked(undefined);}}/>}
  </View>;
}

function Metric({title,icon,color,accent,value,caption}:{
  title:string;icon:Icon;color:string;accent:string;value:string;caption:string;
}) {
  return <LinearGradient start={{x:0,y:0}} end={{x:1,y:1}} colors={['#FFFEFA',color]}
    style={{flex:1,padding:15,borderRadius:22,gap:6,borderWidth:1,borderColor:color}}>
    <View style={[u.row,{gap:6}]}>
      <View style={{width:28,height:28,borderRadius:14,backgroundColor:color,alignItems:'center',justifyContent:'center'}}>
        <Ionicons name={icon} color={accent} size={17}/>
      </View>
      <Text style={[u.label,{color:accent,flexShrink:1,fontSize:11,letterSpacing:0.6}]}>{title}</Text>
    </View>
    <Text style={[u.h2,{fontSize:27,lineHeight:33}]}>{value}</Text>
    <Text style={[u.note,{color:ink,fontSize:13,lineHeight:19}]}>{caption}</Text>
  </LinearGradient>;
}

function Sources({ guest }: { guest: boolean }) {
  const [learn,setLearn]=useState(false);
  const [urlError,setUrlError]=useState(false);
  const source=(id:string)=>Linking.openURL('https://pubmed.ncbi.nlm.nih.gov/'+id+'/').catch(()=>setUrlError(true));
  return <View style={{gap:6}}>
    <Link icon={learn?'chevron-up':'help-circle-outline'} label="Cómo se mide y por qué repasamos" run={()=>setLearn(v=>!v)}/>
    {learn&&<View style={u.card}>
      <Text style={u.body}>Un día cuenta una sola vez para la racha aunque termines varias sesiones. La racha sigue activa si practicaste ayer y aún no has completado nada hoy. Usamos el calendario de tu dispositivo.</Text>
      <Text style={u.note}>Contamos las misiones, los repasos y las prácticas libres guardados aquí. {!guest&&'También contamos las sesiones clásicas recientes confirmadas de tu cuenta. Si faltan sesiones antiguas o pendientes de sincronización, la racha puede quedar incompleta.'}</Text>
      <Text style={u.body}>El resultado del primer caso se conserva al repetirlo. La práctica libre suma actividad. Las estrellas cuentan misiones y repasos programados.</Text>
      <Text style={u.body}>Al intentar recordar sin mirar, practicas cómo recuperar una idea. Después la comparas con el texto para detectar qué te faltó.</Text>
      <Text style={u.body}>Espaciamos los intentos a uno y siete días. Es un calendario de prueba. El intervalo más útil depende de cuánto tiempo quieras recordar algo.</Text>
      <Text style={u.note}>Estudios en inglés en PubMed</Text>
      <Link label="Recuerdo activo · Roediger y Karpicke" icon="open-outline" run={()=>source('16507066')}/>
      <Link label="Práctica espaciada · Cepeda y otros" icon="open-outline" run={()=>source('16719566')}/>
      <Link label="Ritmo y comprensión · Rayner y otros" icon="open-outline" run={()=>source('26769745')}/>
      {urlError&&<Text style={u.note}>No se pudo abrir la fuente en el navegador.</Text>}
    </View>}
  </View>;
}

export default function Progress({onBack}:{onBack?:()=>void}){
  const {paper}=useAppearance();
  const {trail,ready,owner}=useTrail();
  const sessions=useSessionStore(store=>store.sessions);
  const {width,fontScale}=useWindowDimensions();
  const tick=useNow();
  const [available,setAvailable]=useState(width);
  const wide=available>=820;
  const pairs={flexDirection:available<315||fontScale>1.3?'column' as const:'row' as const,gap:12};
  // A mission may finish while this tab is mounted and the clock is between ticks.
  const reader=useReader();
  const attempts=[...(reader.attempts??[])].reverse();
  const tests=attempts.filter(a=>a.kind==='baseline').slice(0,2);
  const table=attempts.find(a=>a.kind==='schulte');
  const attention=attempts.find(a=>a.kind==='attention');
  const answers=Object.values(reader.readingFirst??{});
  const report=React.useMemo(()=>activityReport(trail,owner,sessions,Math.max(tick,Date.now()),reader.practiceTimes),
    [trail,owner,sessions,tick,reader.practiceTimes]);
  const {coast,worlds,points,valley:s,valleyXP}=useAdventure();
  if(!ready) return null;
  const guest=!!onBack||owner==='guest';
  return <SafeAreaView style={{flex:1,backgroundColor:paper}} edges={guest?['top','left','right','bottom']:['top','left','right']}>
    <ScrollView contentContainerStyle={{width:'100%',maxWidth:1160,padding:width>620?32:16,alignSelf:'center'}}>
      <View style={{gap:20}} onLayout={e=>setAvailable(e.nativeEvent.layout.width)}>
        <View style={u.between}>
          <Text accessibilityRole="header" style={[u.h1,{flex:1}]}>Tu progreso</Text>
          {onBack?<Link label="Volver" icon="arrow-back" run={onBack}/>:
            guest?<Link label="Entrar" icon="log-in-outline" run={()=>router.push('/(auth)/login')}/>:
            <Link icon="person-circle" label="Perfil"  run={()=>router.navigate('/(tabs)/perfil')}/>}
        </View>
        <View style={{flexDirection:wide?'row':'column',gap:wide?28:16}}>
          <View style={wide?{flex:1,gap:16}:{gap:16}}>
            <WeekChart key={owner} report={report} detail={detail}/>
            <View style={pairs}>
              <Metric title="Racha" icon="flame" color="#FBE2CA" accent="#91411D"
                value={plural(report.streak,'día')}
                caption={report.days.has(report.today)?'Hoy ya has practicado.':report.streak?'Sigue hoy tu racha de ayer.':'Completa una sesión para empezar.'}/>
              <Metric title="Actividad" icon="calendar" color="#DCEAF7" accent="#25587B"
                value={plural(report.days.size,'día')}
                caption={'Mejor racha · '+plural(report.best,'día')}/>
            </View>
            <View style={pairs}>
              <Metric title="Aplicación" icon="checkmark-circle" color="#DFEED7" accent="#265536"
                value={s.completed?s.applied+' de '+s.completed:'—'}
                caption={s.completed?'Casos resueltos a la primera.':'Aún sin casos resueltos.'}/>
              <Metric title="Recuerdo" icon="layers" color="#EDE4F7" accent="#624586"
                value={s.possible?s.remembered+' de '+s.possible:'—'}
                caption={s.possible?'Ideas que marcaste al repasar. Autoevaluación.':'Aparecerá tras el primer repaso.'}/>
            </View>
          </View>
          <View style={wide?{flex:1.12,gap:12}:{gap:12}}>
            <LearningLink />
            {tests.length>0&&<View style={[u.card,{gap:8}]}>
              <Text style={u.label}>Últimas lecturas medidas</Text>
              {tests.map(r=><View key={r.at}>
                <Text style={u.note}>{dateLabel(calendarDay(r.at))} · {diagnostics[r.index].title}</Text>
                <Text style={u.h2}>{r.ppm} palabras/min · {r.hits}/3</Text>
              </View>)}
              <Text style={u.note}>Tiempo de lectura y aciertos. La dificultad de cada texto y haberlo leído antes pueden influir.</Text>
            </View>}
            {(attention||table)&&<View style={[u.card,{gap:7}]}>
              <Text style={u.label}>Atención · Últimas rondas</Text>
              {table&&<Text style={u.body}>Schulte {table.size} × {table.size} · {directions[table.direction]} · {table.seconds.toFixed(2).replace('.',',')} s · {plural(table.errors,'fallo')}</Text>}
              {attention&&<Text style={u.body}>{attention.mode==='center'?'Punto central':'Buscar figuras'} · Nivel {attention.level+1} · {attention.hits}/{attention.total} aciertos</Text>}
            </View>}
            {answers.length>0&&<View style={[u.card,{gap:6}]}>
              <Text style={u.label}>Ritmo de lectura</Text>
              <Text style={u.h2}>{answers.filter(Boolean).length} de {answers.length} a la primera</Text>
              <Text style={u.note}>Una pregunta por texto. Repetirlo no cambia el primer resultado. El ritmo elegido indica cómo se muestra el texto.</Text>
            </View>}
            <Calendar key={String(owner)+'-'+wide} report={report}/>
            <Text style={u.note}>{guest?'Actividad guardada en este dispositivo.':'Configura la sincronización de tus ejercicios y misiones más abajo.'} Toca un día para consultar sus sesiones.</Text>
            <View style={[u.card,{gap:10}]}>
              <View style={u.between}>
                <Text style={[u.h2,{flex:1}]}>Mi aventura</Text>
                <View style={u.row}>
                  <Ionicons name="flash" color="#915411" size={19}/>
                  <Text style={[u.body,{fontFamily:font.bodyBold}]}>{points} XP</Text>
                </View>
              </View>
              <Text style={u.note}>Ganas XP al avanzar. Tu comprensión se mide con las preguntas de lectura.</Text>
              <SerialSummary />
              <Link label="Mis guías" icon="chatbubbles-outline" run={()=>router.push('/guias')} />
              {worldOrder.map(world=>{
                const valley=world===5;
                const route=world===1?coast:world===5?null:worlds[world];
                const theme=world===5?null:worldThemes[world];
                const total=valley?QUESTS.length:12;
                const completed=route?.completed??s.completed;
                return <View key={world} style={{gap:6,paddingTop:10,borderTopWidth:1,borderColor:'#DBDFD5'}}>
                  <View style={u.between}>
                    <Ionicons name={theme?.icon??'map-outline'} color={theme?.color??teal} size={19}/>
                    <Text style={[u.body,{flex:1,fontFamily:font.bodyBold}]}>{theme?.title??'El valle de las pistas'}</Text>
                    <Text style={u.note}>{route?.xp??valleyXP} XP</Text>
                  </View>
                  <View style={u.row}>
                    <Meter value={completed/total}/>
                    <Text style={u.note}>{completed} de {total} {valley?'misiones':'pasos'}</Text>
                  </View>
                  {route?.chest&&theme&&<View style={u.row}>
                    <Ionicons name="ribbon" color={theme.color} size={18}/>
                    <Text style={u.note}>{theme.badge}</Text>
                  </View>}
                  {world===1&&coast.completed===10&&coast.due!==null&&<Text style={u.note}>
                    {coast.due<=Math.max(tick,Date.now())?'Ya puedes recordar la historia del faro.':'Repaso del faro · '+new Date(coast.due).toLocaleString('es-ES',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}
                  </Text>}
                  {valley&&<View style={u.row}>
                    <Ionicons name="star" color="#B36315" size={18}/>
                    <Text style={u.note}>{plural(s.stars,'estrella')} · {plural(s.reviewed,'repaso')}</Text>
                  </View>}
                </View>;
              })}
            </View>
          </View>
        </View>
        {!guest&&<SyncPanel key={owner}/> }
        <View style={[u.card,{gap:6}]}>
          <Text style={u.label}>Prueba voluntaria · 7 días</Text>
          <Text style={u.h2}>¿Qué recordarás en una semana?</Text>
          <Text style={u.note}>Lee dos historias y vuelve en siete días para comprobar qué recuerdas. Usa el mismo dispositivo y perfil. Esta prueba se guarda aquí y queda fuera de la sincronización.</Text>
          <Link icon="calendar-outline" label="Conocer la prueba" run={()=>router.push('/piloto')}/>
        </View>
        <Sources guest={guest}/>
        {!!s.completed&&<Text accessibilityRole="header" style={u.h2}>Tus misiones</Text>}
        {QUESTS.filter(q=>trail.records[q.id]).map(q=>{
          const entry=trail.records[q.id], when=dueAt(entry);
          return <View style={u.card} key={q.id}>
            <View style={u.row}><Ionicons name="checkmark-circle" size={24} color={teal}/>
              <Text style={[u.h2,{flex:1}]}>{q.title}</Text></View>
            <Text style={u.body}>{q.skill} · {solved(q,entry)?'Caso resuelto':'Caso corregido'}</Text>
            <Text style={u.note}>Autoevaluación inicial · {entry.checks.length}/{q.ideas.length} ideas</Text>
            {entry.reviews.map((r,i)=><Text key={i} style={u.note}>Repaso {i+1} · {new Date(r.at).toLocaleDateString('es-ES')} · {r.skipped?'Sin recuerdo':r.checks.length+'/'+q.ideas.length+' ideas'}</Text>)}
            <Text style={[u.note,{color:teal,fontFamily:font.body}]}>{when<=tick?'Tienes un repaso disponible en el valle':Number.isFinite(when)?'Siguiente repaso · '+new Date(when).toLocaleString('es-ES',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):'Repasos completados'}</Text>
          </View>;
        })}
        {!guest&&<Link icon="time-outline" label="Historial y ejercicios clásicos" run={()=>router.navigate('/(tabs)/historial')}/>}
        <Button label={onBack?'Volver al valle':'Volver a la ruta'} run={onBack??(()=>router.navigate('/(tabs)/ruta?vista=mapa'))}/>
      </View>
    </ScrollView>
  </SafeAreaView>;
}
