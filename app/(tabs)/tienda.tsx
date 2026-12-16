import React from 'react';
import { router } from 'expo-router';
import { Collection } from '../../components/quests/Collection';

export default function TiendaScreen() {
  return <Collection onBack={()=>router.canGoBack()?router.back():router.navigate('/(tabs)/ruta')}/>;
}
