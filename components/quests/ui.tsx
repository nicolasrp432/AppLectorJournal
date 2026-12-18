import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePrefsStore } from '../../store/usePrefsStore';
import { useAppearance } from './useAppearance';
import { FONTS } from '../../constants/typography';

export const ink = '#122F29', sub = '#586962', teal = '#123E34', green = teal, paper = '#F9F8F2';
export const serif = Platform.OS==='android'?'serif':'Georgia';
export const font = FONTS;
export type Icon = React.ComponentProps<typeof Ionicons>['name'];
export function useReduced() {
  const saved = usePrefsStore(s => s.prefs.reduce_motion);
  const [os, set] = useState(true);
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
      const query = window.matchMedia('(prefers-reduced-motion: reduce)');
      const sync = () => set(query.matches);
      sync(); query.addEventListener?.('change', sync);
      return () => query.removeEventListener?.('change', sync);
    }
    let live=true;
    AccessibilityInfo.isReduceMotionEnabled().then(x=>{ if(live) set(x); }).catch(()=>{});
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', set);
    return () => { live=false; listener.remove(); };
  },[]);
  return !!saved || os;
}

export function useNow() {
  const [now,set] = useState(Date.now);
  useEffect(()=>{
    const tick = ()=>set(Date.now());
    const timer=setInterval(tick, 30000);
    const sub = AppState.addEventListener('change',tick);
    return ()=>{clearInterval(timer); sub.remove();};
  },[]);
  return now;
}

export function Reveal({children,reduced,style}:{children:React.ReactNode;reduced:boolean;style?:ViewStyle}) {
  const progress = useRef(new Animated.Value(reduced?1:0)).current;
  useEffect(()=>{
    if (reduced) {progress.setValue(1);return;}
    const transition = Animated.timing(progress, {toValue:1,duration:265,
      easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS!=='web'});
    transition.start();
    return ()=>transition.stop();
  },[progress,reduced]);
  return <Animated.View style={[style, {opacity:progress, transform:[{translateY:progress.interpolate({
    inputRange:[0,1],outputRange:[12,0]})}]}]}>{children}</Animated.View>;
}

export function Button({label,run,icon='arrow-forward',disabled=false,secondary=false}:{
  label:string;run:()=>void;icon?:Icon;disabled?:boolean;secondary?:boolean;
}) {
  const {accent}=useAppearance();
  return <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{disabled}}
    onPress={run} style={({pressed})=>[u.button,{backgroundColor:accent},secondary&&u.secondary, disabled&&{opacity:0.45},
      pressed&&{transform:[{scale:0.986}],opacity:.88}]}>
    <Text style={{fontFamily:font.bodyBold,fontSize:16,color:secondary?ink:'white',textAlign:'center',flexShrink:1}}>{label}</Text>
    <Ionicons name={icon} size={20} color={secondary?ink:'white'}/>
  </Pressable>;
}

export function Link({label,run,icon}:{label:string;run:()=>void;icon?:Icon}) {
  return <Pressable accessibilityRole="button" onPress={run}
    style={({pressed})=>[u.row,{paddingHorizontal:6,minHeight:46,opacity:pressed?0.55:1}]}>
    {icon&&<Ionicons name={icon} size={18} color={teal}/>}
    <Text style={{fontFamily:font.headingBold,fontSize:15,color:teal,flexShrink:1}}>{label}</Text>
  </Pressable>;
}

export function Meter({value}:{value:number}) {
  const {accent}=useAppearance();
  const pct = Math.round(value*100);
  const reduced=useReduced();
  const fill=useRef(new Animated.Value(pct)).current;
  useEffect(()=>{
    if (reduced) {fill.setValue(pct);return;}
    const motion=Animated.timing(fill,{toValue:pct,duration:390,easing:Easing.out(Easing.cubic),useNativeDriver:false});
    motion.start();
    return ()=>motion.stop();
  },[pct,reduced,fill]);
  return <View accessibilityRole="progressbar" accessibilityValue={{min:0,max:100,now:pct}}
    style={{height:7,borderRadius:8,backgroundColor:'#E1E4DA',flex:1,overflow:'hidden'}}>
    <Animated.View style={{width:fill.interpolate({inputRange:[0,100],outputRange:['0%','100%']}),height:7,borderRadius:8,backgroundColor:accent}}/>
  </View>;
}

export const u = StyleSheet.create({
  row:{flexDirection:'row',alignItems:'center',gap:9},
  between:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
  button:{backgroundColor:green,borderRadius:15,
    minHeight:56,paddingHorizontal:18,paddingVertical:13,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10},
  secondary:{backgroundColor:'white',borderWidth:1,borderColor:'#C9CFC5'},
  card:{padding:18,borderRadius:19,borderColor:'#DEDFD5',borderWidth:1,backgroundColor:'#FFFEFA',gap:14},
  h1:{fontFamily:serif,fontSize:36,lineHeight:41,letterSpacing:-1.35,color:ink},
  h2:{fontFamily:serif,fontSize:25,lineHeight:30,color:ink,letterSpacing:-0.3},
  body:{fontFamily:font.bodyLight,color:ink,fontSize:16,lineHeight:25},
  note:{fontFamily:font.bodyLight,color:sub,fontSize:14,lineHeight:21},
  label:{fontFamily:font.bodyBold,fontSize:11,letterSpacing:1.25,color:'#A64622',textTransform:'uppercase'},
});

// Pressable en web solo gestiona Espacio para botones. En móvil se conserva
// el tipo de selección que anuncian VoiceOver y TalkBack.
export function choiceProps(checked:boolean, multiple=false){
  return Platform.OS==='web'
    ? {accessibilityRole:'button' as const,'aria-pressed':checked}
    : {accessibilityRole:multiple?'checkbox' as const:'radio' as const,'aria-checked':checked};
}
