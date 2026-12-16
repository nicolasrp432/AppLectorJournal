import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useWindowDimensions } from 'react-native';
import { useAppearance } from '../../components/quests/useAppearance';
import { font, sub } from '../../components/quests/ui';

export default function TabLayout() {
  const {width} = useWindowDimensions();
  const wide = width >= 980;
  const {accent,tint}=useAppearance();
  return (
    <Tabs initialRouteName="ruta" screenOptions={{
      headerShown:false, tabBarHideOnKeyboard:true, tabBarPosition:wide?'top':'bottom',
      tabBarLabelPosition:wide?'beside-icon':'below-icon',
      tabBarActiveTintColor:accent, tabBarInactiveTintColor:sub, tabBarActiveBackgroundColor:tint,
      tabBarLabelStyle:{fontFamily:font.headingBold,fontSize:wide?16:13},
      tabBarStyle:wide?{height:75,paddingHorizontal:Math.max(30,(width-720)/2),paddingTop:10,borderBottomColor:'#DEDFD5',borderBottomWidth:1}:
        {paddingTop:5,minHeight:65,borderTopColor:'#DCE6ED'},
      tabBarItemStyle:wide?{height:56,paddingHorizontal:8,borderRadius:16,marginBottom:8}:
        {minHeight:50,marginHorizontal:5,borderRadius:15},
    }}>
      <Tabs.Screen name="ruta" options={{title:'Hoy',tabBarIcon:({color})=><Ionicons name="home-outline" size={24} color={color}/>}}/>
      <Tabs.Screen name="libros" options={{title:'Biblioteca',tabBarIcon:({color})=><Ionicons name="book-outline" size={23} color={color}/>}}/>
      <Tabs.Screen name="progreso" options={{title:'Progreso',tabBarIcon:({color})=><Ionicons name="stats-chart-outline" size={23} color={color}/>}}/>
      <Tabs.Screen name="perfil" options={{href:null}}/>
      <Tabs.Screen name="tienda" options={{href:null}}/>
      <Tabs.Screen name="clasica" options={{href:null}}/>
      <Tabs.Screen name="historial" options={{href:null}}/>
    </Tabs>
  );
}
