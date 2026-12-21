import React from 'react';
import { View } from 'react-native';
import { Guide } from '../quests/Guide';

export type MascotKey = 'focus' | 'calm' | 'joy' | 'swift' | 'memo' | 'loci' | 'boss';
export type Expression = 'calm' | 'happy' | 'wow' | 'sleepy' | 'wink' | 'fast' | 'serious' | 'angry' | 'defeated';
export type MotionIntent = 'idle' | 'coach' | 'focus' | 'celebrate' | 'defeat';

interface MascotCharProps {
  which?: MascotKey;
  expression?: Expression;
  size?: number;
  breathing?: boolean;
  blinking?: boolean;
  /** Semantic animation. Prefer event meaning over decorative perpetual motion. */
  motion?: MotionIntent;
}

export function MascotChar({which='focus',size=80,breathing=true,blinking=true,motion,expression}:MascotCharProps){
  const mood = motion==='celebrate' || expression==='happy' || expression==='wink' ? 'success' :
    motion==='defeat' || expression==='defeated' ? 'retry' :
    expression==='fast' ? 'read' : motion==='coach' || expression==='serious' ? 'think' : 'idle';
  return <Guide expression={expression} mood={mood} name={which} size={size} still={motion==='focus'||(!breathing&&!blinking)}/>;
}

export const CharShape = MascotChar;

export function CharGroup({size=70}:{size?:number}){
  return <View style={{flexDirection:'row',alignItems:'flex-end'}}>
    {(['memo','swift','focus','loci','calm'] as const).map(name=>
      <Guide name={name} size={size*(name==='focus'?1:.8)} key={name}/>)}
  </View>;
}
