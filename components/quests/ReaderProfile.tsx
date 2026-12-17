import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTrail } from '../../store/useTrail';
import { summary } from '../../lib/trail';
import { expeditionXP } from '../../lib/expedition';
import { useAppearance } from './useAppearance';
import { Button, Link, u } from './ui';
import { Guide } from './Guide';
import { SyncPanel } from './SyncPanel';

export function ValleyProfile(){
  const stats=summary(useTrail(s=>s.trail));
  const {tint}=useAppearance();
  return <View style={[u.card,{backgroundColor:tint}]}>
    <Text style={u.label}>El valle de las pistas</Text>
    <Text style={u.h2}>{expeditionXP(stats)} XP del valle</Text>
    <Text style={u.body}>Misiones · {stats.completed} de 7     Repasos · {stats.reviewed}</Text>
    <Link label="Mis premios" icon="gift-outline" run={()=>router.navigate('/(tabs)/tienda')}/>
    <SyncPanel/>
  </View>;
}

export function GuestProfile(){
  const {avatar,paper}=useAppearance();
  return <SafeAreaView style={{flex:1,backgroundColor:paper}}>
    <ScrollView contentContainerStyle={{alignSelf:'center',maxWidth:620,width:'100%',padding:22,gap:20}}>
      <View style={u.between}>
        <View style={{flex:1,gap:5}}>
          <Text style={u.label}>Perfil de invitado</Text>
          <Text accessibilityRole="header" style={u.h1}>Tu espacio</Text>
        </View>
        <Guide name={avatar} size={86} interactive/>
      </View>
      <ValleyProfile/>
      <Text style={u.body}>Tu partida de invitado queda en este dispositivo. Al entrar en tu cuenta tendrás una partida independiente.</Text>
      <Button label="Entrar en mi cuenta" run={()=>router.push('/(auth)/login')}/>
      <Link label="Crear cuenta" icon="person-add-outline" run={()=>router.push('/(auth)/register')}/>
    </ScrollView>
  </SafeAreaView>;
}
