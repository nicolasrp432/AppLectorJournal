import React from 'react';
import { Redirect } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { Intro } from '../../components/quests/Intro';
import { useTrail } from '../../store/useTrail';

export default function WelcomeScreen() {
  const {owner,ready,trail,send}=useTrail();
  if (!ready) return <ActivityIndicator/>;
  if(owner!=='guest'||trail.introduced||trail.draft||Object.keys(trail.records).length)
    return <Redirect href="/(tabs)/ruta"/>;
  return <Intro welcome done={()=>send({type:'introDone'})}/>;
}
