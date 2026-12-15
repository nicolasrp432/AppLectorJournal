import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Circle, G, Ellipse } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Focus } from './Focus';

export function Valley({reduced, size, done=false}:{reduced:boolean;size:number;done?:boolean}){
  return <View style={{height:size+42,alignItems:'center',justifyContent:'flex-end',paddingBottom:8,overflow:'hidden'}} accessible={false}>
    <LinearGradient style={StyleSheet.absoluteFill} colors={['#B1E5FF','#E2FAFD','#D6F4DC']}/>
    <Svg width="100%" height="100%" viewBox="0 0 540 240" preserveAspectRatio="xMidYMax slice" style={StyleSheet.absoluteFill}>
      <Circle cx="398" cy="68" r="44" fill="#FFF6BF"/>
      <Circle cx="398" cy="68" r="34" fill="#FFDA76"/>
      <Path fill="#fff" opacity={0.88} d="M56 79q0-13 18-13a21 21 0 0 1 41 1q17-1 18 12ZM368 92q0-11 13-11a16 16 0 0 1 31-4q21-5 23 15ZM160 42q0-11 14-10a13 13 0 0 1 26 1q12-1 13 9Z"/>
      <Path fill="#97D6D5" d="M0 166L54 109Q66 96 76 108L113 134L179 67Q191 56 203 71L282 160L337 103Q351 91 366 106L388 126L459 69Q472 57 487 76L540 131V240H0Z"/>
      <Path fill="#E9FEFB" d="M147 100L179 67Q191 56 203 71L228 100L201 90L191 102L176 90ZM429 93L459 69Q472 57 487 76L508 100L476 87L463 95L454 84Z"/>
      <Path fill="#60BFA9" d="M0 133Q124 117 253 186Q441 107 540 154V240H0Z"/>
      {[28,65,112,148,377,430,465,520].map((x,i)=><G key={x} transform={`translate(${x} ${i%2?109:131}) scale(${i%2?1:0.72})`}>
        <Path fill="#177F77" d="M-5 45h10v45H-5Z"/>
        <Path fill={i%3?'#1B9281':'#299F8B'} d="M0 0L-24 41h10L-32 68H32L14 41h10Z"/>
      </G>)}
      <Path fill="#8FD797" d="M0 190Q128 141 286 199Q431 155 540 177V240H0Z"/>
      <Path fill="#B2E589" d="M0 212Q289 154 540 216V240H0Z"/>
      <Ellipse cx="270" cy="230" rx="97" ry="7" fill="#8ACE82"/>
      {[56,82,145,163,401,440,487].map((x,i)=><G key={x} transform={`translate(${x} ${196+13*(i%3)})`}>
        <Path d="M0 9L-4 3L1 6L5 0L4 9Z" fill="#53AF74"/>
        <Circle cy="0" r="4" fill={i%2?'#FFBE40':'#FFFFFF'}/>
      </G>)}
    </Svg>
    <Focus mood={done?'cheer':'welcome'} size={size} reduced={reduced}/>
  </View>;
}
