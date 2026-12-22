import React, { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon as Ionicons } from '../ui/Icon';
import { router } from 'expo-router';
import { Guide, Wordmark } from './Guide';
import { Reveal,useReduced,Button, Link, ink, paper, sub, u } from './ui';
import { LegalNote } from './Legal';
import { art } from './Valley';

type Props = {
  error:string; busy:boolean; name?:string; setName?:(s:string)=>void;
  email:string; setEmail:(s:string)=>void; password:string; setPassword:(s:string)=>void;
  submit:()=>void; google:()=>void; confirmed?:boolean;
};
export function Access(props:Props){
  const reduced=useReduced();
  const [focus,mark]=useState('');
  const [show,setShow]=useState(false);
  const {width,height}=useWindowDimensions();
  const wide=width>=920;
  const register=!!props.setName;
  const field=(title:string,value:string,set:(s:string)=>void,type:'name'|'email'|'password')=>
    <View style={{gap:6}}>
      <Text style={u.note}>{title}</Text>
      <View style={[u.card,u.row,{paddingHorizontal:14,paddingVertical:2,borderRadius:14},focus===type&&{borderColor:ink,backgroundColor:'#F3F7EF'}]}>
        <TextInput onFocus={()=>mark(type)} onBlur={()=>mark('')} value={value} onChangeText={set} accessibilityLabel={title}
          editable={!props.busy} keyboardType={type==='email'?'email-address':'default'} autoCorrect={false}
          secureTextEntry={type==='password'&&!show} autoCapitalize={type==='name'?'words':'none'}
          autoComplete={type==='password'?(register?'new-password':'current-password'):type}
          style={[u.body,{flex:1,minHeight:48}]} onSubmitEditing={type==='password'?props.submit:undefined}/>
        {type==='password'&&<Pressable accessibilityRole="button" accessibilityLabel={show?'Ocultar contraseña':'Mostrar contraseña'}
          onPress={()=>setShow(!show)} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}>
          <Ionicons name={show?'eye-off-outline':'eye-outline'} color={sub} size={22}/>
        </Pressable>}
      </View>
    </View>;
  return <SafeAreaView style={{flex:1,backgroundColor:paper}}>
    <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1}}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{flexGrow:1,paddingHorizontal:wide?48:22,paddingBottom:24}}>
        <View style={[u.between,{paddingVertical:12}]}>
          <Wordmark/><Link label="Volver" icon="arrow-back" run={()=>router.canGoBack()?router.back():router.replace('/(auth)/welcome')}/>
        </View>
        <View style={{flex:1,flexDirection:wide?'row':'column',alignItems:'center',justifyContent:'center',gap:wide?72:0}}>
          {wide&&<Image source={art.study} style={{flex:1,maxWidth:520,height:Math.max(500,Math.min(700,height-142)),borderRadius:24,borderTopLeftRadius:230,borderTopRightRadius:230}}/>}
          <Reveal reduced={reduced} key={String(props.confirmed)} style={{width:'100%',maxWidth:wide?430:520,flexShrink:1,gap:16,paddingVertical:18}}>
            <View style={u.between}>
              <View style={{flex:1,gap:10}}>
                <Text style={u.label}>Tu cuenta</Text>
                <Text accessibilityRole="header" style={[u.h1,wide&&{fontSize:47,lineHeight:52}]}>{props.confirmed?'Revisa tu correo':register?'Crea tu cuenta':'Qué bueno verte de nuevo.'}</Text>
              </View>
              <Guide name={register?'joy':'focus'} interactive mood={props.error?'retry':focus?'read':'idle'} size={64}/>
            </View>
            {props.confirmed?<><Text style={u.body}>Abre el enlace enviado a {props.email} para confirmar tu cuenta y vuelve para entrar.</Text>
              <Button label="Ir al inicio de sesión" run={()=>router.replace('/(auth)/login')}/></>:<>
              {register&&field('Nombre',props.name??'',props.setName!,'name')}
              {field('Correo electrónico',props.email,props.setEmail,'email')}
              {field('Contraseña',props.password,props.setPassword,'password')}
              {register?<Text style={u.note}>Usa al menos seis caracteres. La partida de invitado se conserva por separado.</Text>:
                <View style={{alignItems:'flex-end'}}><Link label="Olvidé mi contraseña" run={()=>router.push('/(auth)/forgot-password')}/></View>}
              <Text style={u.note}>Tu progreso se sincroniza al entrar. Puedes pausarlo en Perfil → Cuenta y privacidad.</Text>
              {!!props.error&&<Text accessibilityRole="alert" style={[u.note,{color:'#9F3F25'}]}>{props.error}</Text>}
              <Button label={props.busy?'Un momento…':register?'Crear cuenta':'Entrar'} disabled={props.busy} run={props.submit}/>
              <Button label="Continuar con Google" icon="logo-google" secondary run={props.google} disabled={props.busy}/>
              <LegalNote agree/>
              <View style={{alignItems:'center'}}>
                <Link label={register?'Ya tengo una cuenta':'Crear una cuenta'} run={()=>router.replace(register?'/(auth)/login':'/(auth)/register')}/>
                <Pressable accessibilityRole="button" onPress={()=>router.replace('/(auth)/welcome')} style={{padding:13}}>
                  <Text style={[u.note,{color:ink}]}>Seguir sin cuenta</Text>
                </Pressable>
              </View>
            </>}
          </Reveal>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
