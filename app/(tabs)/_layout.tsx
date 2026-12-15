import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useWindowDimensions } from 'react-native';
import { font, teal, sub } from '../../components/quests/ui';

export default function TabLayout() {
  const {width} = useWindowDimensions();
  const wide = width >= 1030;
  return (
    <Tabs initialRouteName="ruta" screenOptions={{
      headerShown:false, tabBarHideOnKeyboard:true, tabBarPosition:wide?'left':'bottom',
      tabBarLabelPosition:wide?'beside-icon':'below-icon',
      tabBarActiveTintColor:teal, tabBarInactiveTintColor:sub, tabBarActiveBackgroundColor:'#E2F8EE',
      tabBarLabelStyle:{fontFamily:font.headingBold,fontSize:wide?16:13},
      tabBarStyle:wide?{width:192,paddingHorizontal:12,paddingTop:36,borderRightColor:'#DCE6ED'}:
        {paddingTop:5,minHeight:65,borderTopColor:'#DCE6ED'},
      tabBarItemStyle:wide?{height:56,paddingHorizontal:8,borderRadius:16,marginBottom:8}:
        {minHeight:50,marginHorizontal:5,borderRadius:15},
    }}>
      <Tabs.Screen name="ruta" options={{title:'Hoy',tabBarIcon:({color})=><Ionicons name="compass" size={24} color={color}/>}}/>
      <Tabs.Screen name="libros" options={{title:'Biblioteca',tabBarIcon:({color})=><Ionicons name="library" size={23} color={color}/>}}/>
      <Tabs.Screen name="progreso" options={{title:'Progreso',tabBarIcon:({color})=><Ionicons name="stats-chart" size={23} color={color}/>}}/>
      <Tabs.Screen name="perfil" options={{href:null}}/>
      <Tabs.Screen name="tienda" options={{href:null}}/>
      <Tabs.Screen name="clasica" options={{href:null}}/>
      <Tabs.Screen name="historial" options={{href:null}}/>
    </Tabs>
  );
}
