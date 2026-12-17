import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { font, ink, type Icon } from './ui';

type Item=[string,Icon,number,number,number];
// Una misma ficha mantiene su identidad al cambiar de posición o de estado.
// 0 = por explorar, 1 = pista, 2 = descartada, 3 = seleccionada.
const scenes:Record<string,Item[]>={
  panaderia:[['Cola','people-outline',1,1,1],['Taquilla','ticket-outline',0,1,3],['Autobús','bus-outline',0,2,2]],
  audio:[['Foto','camera-outline',0,0,3],['Desayuno','cafe-outline',0,1,3],['Paseo','walk-outline',0,1,3]],
  butacas:[['Asistió','person-outline',1,2,2],['Asistió','person-outline',1,2,2],['Faltó','person-add-outline',0,1,3]],
  tazas:[['2 de 10','pie-chart-outline',1,1,3],['3 de 30','pie-chart-outline',1,1,3]],
  terraza:[['Invitación','mail-outline',1,3,3],['Plazas','people-outline',0,1,1],['¿Entro?','help-outline',0,0,1]],
  zumbido:[['Planta A','leaf-outline',1,1,3],['Planta B','leaf-outline',1,1,3]],
  maleta:[['Línea 1','bus-outline',1,2,2],['Línea 2','bus-outline',1,1,3],['Línea 3','bus-outline',0,1,2]],
};
const colors=['#FAFBF7','#FFE29B','#D9DDD6','#165448'];
function Chip({item,step,index,count,id,reduced,width}:{item:Item;step:number;index:number;count:number;id:string;reduced:boolean;width:number}){
  const rank=id==='audio'&&step>0?[2,0,1][index]:id==='tazas'&&step===2?1-index:index;
  const status=Number(item[step+2]);
  const x=useRef(new Animated.Value(rank)).current;
  const pulse=useRef(new Animated.Value(1)).current;
  useEffect(()=>{
    if(reduced){x.setValue(rank);pulse.setValue(1);return;}
    const native=Platform.OS!=='web';
    const motion=Animated.parallel([
      Animated.timing(x,{toValue:rank,duration:450,easing:Easing.inOut(Easing.cubic),useNativeDriver:native}),
      Animated.sequence([
        Animated.timing(pulse,{toValue:status===2?.9:1.04,duration:200,useNativeDriver:native}),
        Animated.timing(pulse,{toValue:1,duration:250,useNativeDriver:native}),
      ]),
    ]);
    motion.start();
    return ()=>motion.stop();
  },[x,pulse,status,rank,reduced,step]);
  const color=status===3?'white':ink;
  const plant=id==='zumbido'&&step>0;
  const glyph=plant?(step===1?'water-outline':index===0?'sunny-outline':'cloudy-outline'):item[1];
  const label=plant?(step===1?'100 ml':index===0?'Con luz':'A la sombra'):id==='tazas'&&index===1&&step>0?'1 de 10':item[0];
  return <Animated.View style={{position:'absolute',left:0,width:width/count-5,height:56,
    transform:[{translateX:Animated.multiply(x,width/count)},{scale:pulse}],borderRadius:11,
    backgroundColor:colors[status],justifyContent:'center',alignItems:'center',gap:2}}>
    <Ionicons name={glyph} color={color} size={19}/>
    <Text numberOfLines={1} adjustsFontSizeToFit style={{fontFamily:font.body,fontSize:12,color,
      textDecorationLine:status===2?'line-through':'none'}}>{label}</Text>
  </Animated.View>;
}
export function HintDiagram({id,step,reduced}:{id:string;step:number;reduced:boolean}){
  const [width,measure]=React.useState(0);
  const items=scenes[id];
  if(!items) return null;
  return <View aria-hidden style={{width:'100%',maxWidth:330,alignSelf:'center',height:58,marginBottom:8}}
    onLayout={e=>measure(e.nativeEvent.layout.width)}>
    {width>10&&items.map((item,index)=><Chip key={index} {...{id,item,index,width,reduced,step,count:items.length}}/>)}
  </View>;
}
