import React, { useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, useWindowDimensions, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTrail } from '../../store/useTrail';
import { summary } from '../../lib/trail';
import { expeditionXP, milestones } from '../../lib/expedition';
import { REWARDS } from '../../constants/rewards';
import { useProfileStore } from '../../store/useProfileStore';
import { useRewardsStore } from '../../store/useRewardsStore';
import { usePrefsStore } from '../../store/usePrefsStore';
import { FONTS } from '../../constants/typography';
import type { RewardItem, RewardCategory, RewardType } from '../../types/rewards';
import { Guide } from './Guide';
import { useAppearance, useGuestLook, palette, papers } from './useAppearance';

const names:Record<RewardCategory,string>={
  themes:'Colores', avatars:'Personajes', vibes:'Fondos', badges:'Insignias',
  reading:'Lectura', powerups:'Extras clásicos',
};
const icons:Record<RewardType,React.ComponentProps<typeof Ionicons>['name']>={
  theme:'color-palette', avatar:'person-circle', background:'image', badge:'ribbon', pack:'book', powerup:'flash',
};
const serif=Platform.OS==='android'?'serif':'Georgia';
const rewardName=(item:RewardItem)=>item.id==='pkg-dyslexia'?'Lectura espaciada':item.title;
function description(item:RewardItem){
  switch(item.type){
    case 'background':return 'Tono del papel de lectura';
    case 'badge':return 'Distintivo de perfil';
    case 'pack':return item.id==='pkg-dyslexia'?'Más espacio entre letras y líneas':'Colección anterior';
    default:return item.desc;
  }
}

export function Collection({onBack}:{onBack:()=>void}){
  const {accent,tint,paper,theme,guest,avatar,badge,background}=useAppearance();
  const setLook=useGuestLook(s=>s.setLook);
  const {width}=useWindowDimensions();
  const [filter,setFilter]=useState<RewardCategory>('themes');
  const [confirm,setConfirm]=useState<RewardItem>();
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const processing=useRef(false);
  const profile=useProfileStore(s=>s.profile);
  const owner=useTrail(s=>s.owner);
  const points=useTrail(s=>expeditionXP(summary(s.trail)));
  const xp=profile?.id===owner?profile.xp:0;
  const earned=(id:string)=>!guest&&profile?.id===owner&&owned.includes(id);
  const {owned,equip,buy}=useRewardsStore();
  const spaced=usePrefsStore(s=>s.prefs.dyslexia_font);
  const update=usePrefsStore(s=>s.update);
  const wide=width>=980;
  const categories=(Object.keys(names) as RewardCategory[]).filter(key=>!guest||!['powerups','reading','badges'].includes(key));
  const options=REWARDS.filter(r=>r.cat===filter && r.id!=='pw-skip' && (!guest||!r.locked));
  const active=(r:RewardItem)=>r.id===theme?.id||r.id===badge?.id||r.id===background?.id||
    (!!r.mascot&&r.mascot===avatar)||(r.id==='pkg-dyslexia'&&!!spaced);
  const apply=async(item:RewardItem,approved=false)=>{
    if(processing.current) return;
    setMessage('');
    const threshold=milestones[item.id];
    if(threshold && points<threshold && !earned(item.id)) return;
    if(guest){
      setLook(item);
      setMessage(item.title+' en uso en este dispositivo.');
      return;
    }
    const current=useProfileStore.getState().profile;
    if(!current||current.id!==profile?.id||current.id!==owner||useRewardsStore.getState().owner!==owner||owner!==useTrail.getState().owner){setMessage('Espera a que termine de cargar tu cuenta.');return;}
    const have=useRewardsStore.getState().isOwned(item.id);
    if(threshold&&!have){
      buy(item.id,0,item.type,item.value,item.mascot);
      setMessage(item.title+' en uso. Conservas tus XP del valle.');
      return;
    }
    if(!have){
      if(item.locked||item.type==='pack') return;
      if(current.xp<item.cost){setMessage('Te faltan '+(item.cost-current.xp)+' XP.');return;}
      if(!approved){setConfirm(item);return;}
    }
    processing.current=true; setBusy(true);
    try {
      if(item.id==='pkg-dyslexia'){
        await update({dyslexia_font:!spaced});
        setMessage(spaced?'Espaciado habitual.':'Espaciado amplio en el lector.');
      }else if(!have){
        await useProfileStore.getState().addXP(-item.cost);
        if(useProfileStore.getState().profile?.id!==current.id||useRewardsStore.getState().owner!==current.id) return;
        buy(item.id,item.cost,item.type,item.value,item.mascot);
        setMessage(item.title+(item.consumable?' en tu inventario.':' en uso.'));
      }else if(!item.consumable){
        equip(item.id,item.type,item.value,item.mascot);
        setMessage(item.title+' en uso.');
      }
    }catch{
      setMessage('No se pudo completar la operación. Revisa tu colección antes de intentarlo de nuevo.');
    }finally{
      setConfirm(undefined); processing.current=false; setBusy(false);
    }
  };
  return <SafeAreaView style={{flex:1,backgroundColor:paper}} edges={guest?['top','left','right','bottom']:['top','left','right']}>
    <ScrollView contentContainerStyle={s.wrap}>
      <View style={s.row}>
        <Pressable accessibilityRole="button" onPress={onBack} style={s.back}>
          <Ionicons name="arrow-back" size={20} color={accent}/><Text style={[s.action,{color:accent}]}>Volver</Text>
        </Pressable>
        <Text style={s.label}>{points} XP del valle</Text>
      </View>
      <View style={{flexDirection:wide?'row':'column',gap:wide?44:18}}>
        <View style={{width:wide?'32%':'100%',gap:14}}>
          <Text style={s.title}>{guest?'A tu manera':'Tu colección'}</Text>
          <Text style={s.muted}>Las misiones desbloquean Laguna, Cereza e Índigo. Tus XP del valle se conservan al aplicar un color.</Text>
          <Text style={s.muted}>{guest?'Puedes probar los demás estilos en este dispositivo.':('Saldo para otras compras · '+xp+' XP de la ruta clásica.')}</Text>
          <View style={[s.preview,{backgroundColor:tint}]}>
            <Guide name={avatar} key={avatar} size={62} interactive/>
            <View style={{flex:1,gap:4}}>
              <Text style={[s.name,{color:accent}]}>{theme?.title} · {background?.title??'Papel'}</Text>
              <Text style={s.muted}>{badge?.title??'Así se verá tu selección'}</Text>
            </View>
            <Ionicons name="checkmark-circle" size={23} color={accent}/>
          </View>
          {guest&&<Pressable accessibilityRole="button" style={s.reset} onPress={()=>{setLook();setMessage('Aspecto original restaurado.');}}>
            <Text style={[s.action,{color:accent}]}>Restaurar aspecto original</Text>
          </Pressable>}
        </View>
        <View style={{flex:1,gap:16}}>
          <View style={s.filters}>
            {categories.map(key=><Pressable key={key} accessibilityRole="button" accessibilityState={{selected:filter===key}}
              disabled={busy} onPress={()=>{setFilter(key);setConfirm(undefined);setMessage('');}}
              style={[s.filter,filter===key&&{backgroundColor:accent}]}>
              <Text style={[s.action,{color:filter===key?'#fff':accent}]}>{names[key]}</Text>
            </Pressable>)}
          </View>
          {!!message&&<Text accessibilityLiveRegion="polite" style={[s.muted,{color:accent}]}>{message}</Text>}
          <View style={s.grid}>
            {options.map(r=>{
              const threshold=milestones[r.id];
              const have=earned(r.id)||(threshold?points>=threshold:guest);
              const applied=active(r);
              const unavailable=(!!threshold&&!have)||(r.locked&&!have)||(r.type==='pack'&&r.id!=='pkg-dyslexia');
              const disabled=busy||unavailable||(have&&r.consumable)||(applied&&r.id!=='pkg-dyslexia');
              const label=threshold&&!have?(threshold-points)+' XP más':unavailable?(r.requires??(have?'En colección':'No disponible')):applied?
                (r.id==='pkg-dyslexia'?'Desactivar':'En uso'):have?(r.consumable?'En inventario':'Aplicar'):r.cost+' XP';
              const selected=confirm?.id===r.id;
              return <View key={r.id} style={[s.card,{width:wide?'31%':width>=560?'31%':'48%'},applied&&{borderColor:accent,backgroundColor:tint}]}>
                <View style={{height:62,justifyContent:'center',alignItems:'center'}}>
                  {r.mascot?<Guide name={r.mascot} size={56}/>:
                    r.type==='theme'?<View style={[s.swatch,{backgroundColor:palette[r.id]}]}/>:
                    r.type==='background'?<View style={[s.paper,{backgroundColor:papers[r.id]}]}><Text style={{fontSize:25,fontFamily:serif,color:accent}}>Aa</Text></View>:
                    <Ionicons name={icons[r.type]} size={34} color={r.color??accent}/>}
                </View>
                <Text style={s.name}>{rewardName(r)}</Text>
                <Text style={[s.muted,{flexGrow:1,fontSize:13,lineHeight:18}]}>{description(r)}</Text>
                {selected&&<Text style={s.muted}>¿Usar {r.cost} XP?</Text>}
                <Pressable accessibilityRole="button" accessibilityLabel={rewardName(r)+', '+(selected?'Confirmar compra por '+r.cost+' XP':label)}
                  accessibilityState={{selected:applied,disabled:!!disabled}} disabled={!!disabled} onPress={()=>apply(r,selected)}
                  style={[s.button,{backgroundColor:applied||selected?accent:'#ECEFE9'}]}>
                  <Text style={[s.action,{textAlign:'center',color:applied||selected?'white':accent}]}>{selected?'Confirmar':label}</Text>
                </Pressable>
                {selected&&<Pressable disabled={busy} onPress={()=>setConfirm(undefined)} accessibilityRole="button" style={s.reset}>
                  <Text style={s.action}>Cancelar</Text></Pressable>}
              </View>;
            })}
          </View>
        </View>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

const s=StyleSheet.create({
  wrap:{width:'100%',maxWidth:1120,alignSelf:'center',paddingHorizontal:18,paddingTop:12,paddingBottom:48,gap:16},
  row:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  back:{flexDirection:'row',alignItems:'center',gap:8,minHeight:44},
  title:{fontFamily:serif,fontSize:36,letterSpacing:-1.3,color:'#122F29'},
  name:{fontFamily:FONTS.bodyBold,fontSize:16,color:'#122F29'},
  muted:{fontFamily:FONTS.bodyLight,fontSize:14,lineHeight:21,color:'#526159'},
  action:{fontFamily:FONTS.body,fontSize:13,color:'#123E34'},
  label:{fontFamily:FONTS.bodyBold,color:'#944625',fontSize:13,letterSpacing:1},
  preview:{borderRadius:18,padding:12,alignItems:'center',flexDirection:'row',gap:9},
  filters:{flexDirection:'row',flexWrap:'wrap',gap:6},
  filter:{minHeight:44,paddingHorizontal:12,borderRadius:14,justifyContent:'center',backgroundColor:'#EAECE3'},
  grid:{flexDirection:'row',flexWrap:'wrap',gap:10},
  card:{padding:12,borderRadius:17,backgroundColor:'#FFFEFA',borderWidth:1,borderColor:'#DBDED3',gap:8},
  swatch:{height:44,width:44,borderRadius:24},
  paper:{width:54,height:54,borderWidth:1,borderColor:'#D1D4C9',borderRadius:10,alignItems:'center',justifyContent:'center'},
  button:{minHeight:44,borderRadius:12,justifyContent:'center',padding:6},
  reset:{minHeight:44,justifyContent:'center',alignItems:'center'},
});
