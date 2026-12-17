import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Keyboard, Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { TabIcon, TAB_LABELS, TABS, type TabBarProps } from './GlassNavbarShared';
import { font, sub, useReduced } from '../quests/ui';
import * as haptics from '../../lib/haptics';

export function GlassNavbar({ state, navigation, accentColor = '#123E34' }:TabBarProps) {
  const {width,fontScale}=useWindowDimensions();
  const wide=width>=980;
  const insets=useSafeAreaInsets();
  const reduced=useReduced();
  const [keyboard,hide]=useState(false);
  const [size,measure]=useState(0);
  const route=state.routes[state.index].name;
  const active=route==='clasica'?'ruta':route==='historial'?'progreso':route;
  const index=Math.max(0,TABS.findIndex(t=>t===active));
  const position=useRef(new Animated.Value(index)).current;
  useEffect(()=>{
    if (reduced) {position.setValue(index);return;}
    const glide=Animated.timing(position,{toValue:index,duration:310,
      easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS!=='web'});
    glide.start();
    return ()=>glide.stop();
  },[position,index,reduced]);
  useEffect(()=>{
    const show=Keyboard.addListener('keyboardDidShow',()=>hide(true));
    const close=Keyboard.addListener('keyboardDidHide',()=>hide(false));
    return ()=>{show.remove();close.remove();};
  },[]);
  if(keyboard&&!wide) return null;
  const label=wide||size>=280*fontScale;
  return <View style={{paddingHorizontal:10,paddingTop:wide?insets.top+10:5,paddingBottom:wide?6:Math.max(9,insets.bottom)}}>
    <View style={{width:'100%',maxWidth:wide?800:560,alignSelf:'center',borderRadius:32,overflow:'hidden',
      borderColor:'#D8E0D9',borderWidth:1,backgroundColor:'rgba(255,255,255,0.89)'}}>
      {Platform.OS==='ios'&&<BlurView intensity={75} tint="light" style={{position:'absolute',top:0,bottom:0,left:0,right:0}}/>}
      <View style={{margin:5,flexDirection:'row'}} onLayout={e=>measure(e.nativeEvent.layout.width)}>
        {size>0&&<Animated.View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:0,
          width:size/TABS.length,backgroundColor:accentColor,borderRadius:24,
          transform:[{translateX:Animated.multiply(position,size/TABS.length)}]}}/>}
        {TABS.map(name=>{
          const selected=name===active;
          const color=selected?'white':sub;
          return <Pressable key={name} accessibilityRole="tab" accessibilityLabel={TAB_LABELS[name]}
            aria-selected={selected} accessibilityState={{selected}} onPress={()=>{
              if(route===name) return;
              if(!reduced) haptics.tap();
              navigation.navigate(name);
            }}
            style={({pressed})=>({flex:1,minHeight:wide?52:54,paddingVertical:4,alignItems:'center',
              justifyContent:'center',gap:wide?6:0,flexDirection:wide?'row':'column',opacity:pressed?.72:1})}>
            <TabIcon name={name} color={color} size={wide?28:25}/>
            {(label||selected)&&<Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}
              style={{color,fontFamily:font.headingBold,fontSize:wide?16:11,maxWidth:'100%'}}>{TAB_LABELS[name]}</Text>}
          </Pressable>;
        })}
      </View>
    </View>
  </View>;
}
