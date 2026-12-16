import React from 'react';
import { Image } from 'react-native';

export const art = {
  sea: require('../../assets/quests/sea.jpg'),
  bakery: require('../../assets/quests/bakery.jpg'),
  study: require('../../assets/quests/study.jpg'),
};

export function Valley({id,height}:{id:string;height:number}){
  const image=id==='panaderia'?art.bakery:id==='audio'?art.sea:art.study;
  return <Image source={image} resizeMode="cover" accessible={false}
    style={{width:'100%',height,backgroundColor:'#DFE9D7'}}/>;
}
