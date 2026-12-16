import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Text, View } from 'react-native';
import Svg, { Ellipse, Path, Rect } from 'react-native-svg';
import type { MascotKey } from '../ui/MascotChar';
import { ink, u, useReduced } from './ui';

type Shape = { color:string; y:number; path:string };
const cast: Record<MascotKey,Shape> = {
  focus:{color:'#A3C632',y:55,path:'M18 94V42a32 32 0 0 1 64 0v52Q82 104 50 104T18 94'},
  calm:{color:'#72ADD6',y:39,path:'M4 95V58a46 46 0 0 1 92 0v37Q96 102 89 102H73Q66 102 66 95V78a16 16 0 0 0-32 0v17Q34 102 27 102H11Q4 102 4 95Z'},
  joy:{color:'#F5C64C',y:54,path:'M5 57a45 45 0 1 0 90 0a45 45 0 1 0 -90 0'},
  swift:{color:'#F08D48',y:61,path:'M37 20Q50 -1 63 20L93 82Q99 102 81 102H19Q1 102 7 82Z'},
  memo:{color:'#E99B92',y:65,path:'M24 55C22 14 76 9 77 54C105 56 106 100 80 101H22C-5 100 -5 59 24 55'},
  loci:{color:'#B798D3',y:65,path:'M69 8Q62 24 77 44C102 79 80 104 49 104C11 104 1 66 27 42Q37 31 69 8'},
  boss:{color:'#E87761',y:52,path:'M50 6L90 30V80L50 105L10 80V30Z'},
};

export function Guide({name='focus',size=56,still=false}:{name?:MascotKey;size?:number;still?:boolean}){
  const reduced=useReduced();
  const shape=cast[name]??cast.focus;
  const move=useRef(new Animated.Value(0)).current;
  const blink=useRef(new Animated.Value(1)).current;
  const stop=reduced||still;
  useEffect(()=>{
    move.setValue(0);
    blink.setValue(1);
    if(stop) return;
    const shift=(v:Animated.Value,toValue:number,duration:number)=>Animated.timing(v,{toValue,duration,
      easing:Easing.inOut(Easing.cubic),useNativeDriver:Platform.OS!=='web'});
    const ms=name==='joy'?210:name==='calm'?750:365;
    const greeting=Animated.parallel([
      Animated.sequence([shift(move,1,ms),shift(move,0,ms)]),
      Animated.sequence([Animated.delay(420),shift(blink,.12,80),shift(blink,1,100)]),
    ]);
    greeting.start();
    return ()=>greeting.stop();
  },[move,blink,name,stop]);
  const unit=size/112;
  const interp=(v:number)=>move.interpolate({inputRange:[0,1],outputRange:[0,v*unit]});
  return <View style={{width:size,height:size}} accessible={false} pointerEvents="none">
    <Svg width={size} height={size} viewBox="0 0 100 112"><Ellipse cx={50} cy={102} rx={39} ry={5} fill="#192612" opacity={0.09}/></Svg>
    <Animated.View style={{position:'absolute',width:size,height:size,transform:[
      {translateY:interp(name==='joy'?-10:name==='memo'?-4:0)},
      {translateX:interp(name==='loci'?5:0)},
      {rotate:move.interpolate({inputRange:[0,1],outputRange:['0deg',name==='boss'?'-7deg':name==='focus'||name==='loci'?'5deg':'0deg']})},
      {scale:move.interpolate({inputRange:[0,1],outputRange:[1,name==='calm'?1.045:1]})}]}}>
      <Svg width={size} height={size} viewBox="0 0 100 112"><Path d={shape.path} fill={shape.color}/></Svg>
      <Animated.View style={{position:'absolute',width:size,top:(shape.y-7)*unit,height:unit*14,
        transform:[{scaleY:blink},{translateX:interp(name==='swift'?7:0)}]}}>
        <Svg height={unit*14} width={size} viewBox="0 0 112 14">
          <Rect width="7" height="14" x="44" rx="3.5" fill="#152D22"/><Rect width="7" height="14" x="61" rx="3.5" fill="#152D22"/>
        </Svg>
      </Animated.View>
    </Animated.View>
  </View>;
}

export function Wordmark(){
  return <View style={[u.row,{gap:7}]} accessibilityLabel="LectorApp">
    <Svg width={31} height={30} viewBox="0 0 34 32">
      <Path fill={ink} d="M1 5Q10 5 15 11V30Q9 25 1 25ZM18 11Q23 5 33 5V25Q24 25 18 30Z"/>
      <Path fill="#BE542C" d="M15 8Q11 3 6 2Q14 -1 18 3L22 1Q21 5 15 8"/>
    </Svg>
    <Text style={{fontWeight:'700',fontSize:22,color:ink,letterSpacing:-1}}>Lector<Text style={{fontWeight:'400'}}>App</Text></Text>
  </View>;
}
