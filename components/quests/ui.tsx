import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Icon as Ionicons, type IconName } from '../ui/Icon';
import { useReader } from '../../store/useReaderSettings';
import { useTrail } from '../../store/useTrail';
import { usePrefsStore } from '../../store/usePrefsStore';
import { useAppearance } from './useAppearance';
import { FONTS } from '../../constants/typography';

export const hair = '#DEDCCF';
export const ink = '#122F29', sub = '#586962', teal = '#123E34', green = teal, paper = '#F9F8F2';
export const serif = Platform.OS==='android'?'serif':'Georgia';
export const font = FONTS;
export type Icon = IconName;
// One OS subscription for the entire tree, including buttons in inactive tabs.
const media = Platform.OS === 'web' && typeof window !== 'undefined'
  ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : undefined;
let nativeReduced = true;
const subscribers = new Set<() => void>();
let stopListening: (() => void) | undefined;
const motionSnapshot = () => media?.matches ?? nativeReduced;
const serverSnapshot = () => true;
function subscribeMotion(listener: () => void) {
  subscribers.add(listener);
  if (subscribers.size === 1) {
    const notify = () => subscribers.forEach(update => update());
    if (media) {
      media.addEventListener?.('change', notify);
      stopListening = () => media.removeEventListener?.('change', notify);
    } else if (Platform.OS !== 'web') {
      let live = true;
      const sync = (value: boolean) => {
        if (!live || nativeReduced === value) return;
        nativeReduced = value;
        notify();
      };
      const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', sync);
      AccessibilityInfo.isReduceMotionEnabled().then(sync).catch(() => {});
      stopListening = () => { live = false; subscription.remove(); };
    }
  }
  return () => {
    subscribers.delete(listener);
    if (!subscribers.size) {
      stopListening?.();
      stopListening = undefined;
    }
  };
}

export function useReduced() {
  const owner = useTrail(s => s.owner);
  const account = usePrefsStore(s => s.prefs.user_id === owner && s.prefs.reduce_motion);
  const device = useReader();
  const os = React.useSyncExternalStore(subscribeMotion, motionSnapshot, serverSnapshot);
  return !!account || device.reduce || os;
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
  const host=useRef<View>(null);
  const progress = useRef(new Animated.Value(reduced||Platform.OS==='web'?1:0)).current;
  React.useLayoutEffect(()=>{
    if(reduced||Platform.OS!=='web')return;
    const element=host.current as unknown as HTMLElement|null;
    const motion=element?.animate?.([
      {opacity:.25,transform:'translateY(9px)'},
      {opacity:1,transform:'translateY(0px)'},
    ],{duration:225,easing:'cubic-bezier(.2,.8,.22,1)'});
    return ()=>motion?.cancel();
  },[reduced]);
  useEffect(()=>{
    if (reduced||Platform.OS==='web') {progress.setValue(1);return;}
    const transition = Animated.timing(progress, {toValue:1,duration:225,
      easing:Easing.out(Easing.cubic),useNativeDriver:true});
    transition.start();
    return ()=>transition.stop();
  },[progress,reduced]);
  return <Animated.View ref={host} style={[style, {opacity:progress, transform:[{translateY:progress.interpolate({
    inputRange:[0,1],outputRange:[12,0]})}]}]}>{children}</Animated.View>;
}

export function Button({label,run,icon='arrow-forward',disabled=false,secondary=false}:{
  label:string;run:()=>void;icon?:Icon;disabled?:boolean;secondary?:boolean;
}) {
  const {accent,vivid}=useAppearance();
  const reduced=useReduced();
  const scale=useRef(new Animated.Value(1)).current;
  const press=(down:boolean)=>{
    if(reduced)return;
    Animated.timing(scale,{toValue:down?.975:1,duration:down?85:150,easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS!=='web'}).start();
  };
  return <Animated.View style={{transform:[{scale:reduced?1:scale}]}}><Pressable accessibilityRole="button" onPressIn={()=>press(true)} onPressOut={()=>press(false)} disabled={disabled} accessibilityState={{disabled}}
    onPress={run} style={({pressed})=>[u.button,{backgroundColor:vivid?.value??accent},secondary&&u.secondary, disabled&&{opacity:0.45},
      pressed&&{opacity:.9}]}>
    {!secondary&&!vivid&&<LinearGradient pointerEvents="none" style={[StyleSheet.absoluteFill,{borderRadius:26}]} colors={['#FFFFFF1F','#FFFFFF00','#0000001A']} />}
    <Text style={{fontFamily:font.bodyBold,fontSize:16,color:secondary?ink:vivid?.foreground??'white',textAlign:'center',flexShrink:1}}>{label}</Text>
    <Ionicons name={icon} size={20} color={secondary?ink:vivid?.foreground??'#EDFFAC'}/>
  </Pressable></Animated.View>;
}

export function Link({label,run,icon}:{label:string;run:()=>void;icon?:Icon}) {
  return <Pressable accessibilityRole="button" onPress={run}
    style={({pressed})=>[u.row,{paddingHorizontal:6,minHeight:46,opacity:pressed?0.55:1}]}>
    {icon&&<Ionicons name={icon} size={18} color={teal}/>}
    <Text style={{fontFamily:font.headingBold,fontSize:15,color:teal,flexShrink:1}}>{label}</Text>
  </Pressable>;
}

export function Meter({value}:{value:number}) {
  const {accent,vivid}=useAppearance();
  const pct = Math.max(0, Math.min(100, Math.round(value*100)));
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
    <Animated.View style={{width:fill.interpolate({inputRange:[0,100],outputRange:['0%','100%']}),height:7,borderRadius:8,backgroundColor:accent}}>
      <LinearGradient colors={['#FFFFFF00',vivid?.value??'#CBFF715E']} start={{x:0,y:0}} end={{x:1,y:0}} style={StyleSheet.absoluteFill} />
    </Animated.View>
  </View>;
}

export const u = StyleSheet.create({
  row:{flexDirection:'row',alignItems:'center',gap:9},
  between:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
  button:{backgroundColor:green,borderRadius:26,
    minHeight:52,paddingHorizontal:18,paddingVertical:13,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10},
  secondary:{backgroundColor:'#FFFFFFD9',borderWidth:1,borderColor:'#153F3226'},
  card:{padding:18,borderRadius:22,borderColor:'#163C300F',borderWidth:1,backgroundColor:'#FFFFFF',gap:14,...Platform.select({web:{boxShadow:'0 4px 18px rgba(27,56,45,.045), 0 1px 3px rgba(27,56,45,.03)'},ios:{shadowColor:'#163D32',shadowRadius:10,shadowOpacity:.065,shadowOffset:{width:0,height:4}},android:{elevation:1}})},
  h1:{fontFamily:font.bodyBold,fontSize:36,lineHeight:41,letterSpacing:-1.35,color:ink},
  h2:{fontFamily:font.bodyBold,fontSize:25,lineHeight:30,color:ink,letterSpacing:-0.7},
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
