import React, { useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useLibraryStore } from '../../store/useLibraryStore';
import type { LibraryItem } from '../../types/db';
import { paperBook, readingOrder } from '../../lib/quickRead';
import { Icon } from '../ui/Icon';
import { font, serif } from './ui';

export function readNow(book: LibraryItem) {
  useLibraryStore.getState().pick(book);
  if (paperBook(book)) router.push({ pathname: '/aula', params: { vista: 'leer-' + book.id } });
  else router.push({ pathname: '/reader/[id]', params: { id: book.id, mode: 'direct' } });
}

function Cover({book}: {book: LibraryItem}) {
  return <View style={[s.cover, {backgroundColor: book.cover_color || '#477261'}]}>
    <Icon name={paperBook(book) ? 'timer-outline' : 'book-outline'} size={21} color="white" />
    {book.cover_url ? <Image source={{uri: book.cover_url}} style={StyleSheet.absoluteFill} /> : null}
  </View>;
}

const action = (book: LibraryItem) => paperBook(book) ? 'Abrir reloj' :
  book.progress >= 1 ? 'Releer' : book.progress > 0 ? 'Continuar' : 'Leer';
const percent = (book: LibraryItem) => book.progress > 0 ? ' · ' + Math.round(book.progress * 100) + ' %' : '';
const library = () => router.navigate('/(tabs)/libros');

export function QuickRead({owner, inLibrary = false}: {owner: string; inLibrary?: boolean}) {
  const [open, show] = useState(false);
  const {items, picked, hasMore, isLoadingMore, fetchMore} = useLibraryStore();
  const books = useMemo(() => readingOrder(items, owner, picked), [items,owner,picked]);
  const active = books[0];
  const insets = useSafeAreaInsets();
  const close = () => show(false);
  if (!active) return inLibrary ? null :
    <Pressable accessibilityRole="button" onPress={library} style={[s.card,s.empty]}>
      <Icon name="book-outline" size={22} color="#e2f5af" />
      <Text style={[s.accent,{flex:1}]}>Elegir libro</Text>
      <Icon name="arrow-forward" size={19} color="white" />
    </Pressable>;

  return <View style={s.card}>
    <Pressable accessibilityRole="button" accessibilityLabel={action(active) + ' · ' + active.title + percent(active)}
      onPress={() => readNow(active)} style={({pressed})=>[s.main,pressed && s.dim]}>
      <Cover book={active}/>
      <View style={s.copy}>
        <Text numberOfLines={2} style={s.title}>{active.title}</Text>
        <Text style={s.accent}>{action(active)}{percent(active)} →</Text>
      </View>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Cambiar libro" onPress={()=>show(true)}
      style={({pressed})=>[s.switch,pressed && s.dim]}>
      <Icon name="swap-horizontal-outline" size={21} color="#fff" />
      <Text style={s.small}>Cambiar</Text>
    </Pressable>
    {open && <Modal transparent animationType="fade" onRequestClose={close} visible>
      <View style={[s.shade,{paddingTop:insets.top+16,paddingBottom:insets.bottom+16}]}>
        <Pressable accessibilityLabel="Cerrar" accessibilityRole="button" style={StyleSheet.absoluteFill} onPress={close}/>
        <View accessibilityViewIsModal style={s.sheet}>
          <View style={s.row}>
            <Text accessibilityRole="header" style={[s.heading,{flex:1}]}>¿Qué vas a leer?</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Cerrar selector" onPress={close} style={s.close}>
              <Icon name="close" size={22} color="#173d33"/>
            </Pressable>
          </View>
          <ScrollView style={{flexShrink:1}}>
            {books.map(book=><Pressable key={book.id} accessibilityRole="button"
              onPress={()=>{close();readNow(book)}} style={({pressed})=>[s.row,s.choice,pressed && s.dim]}>
              <Cover book={book}/>
              <View style={s.copy}>
                <Text numberOfLines={2} style={s.name}>{book.title}</Text>
                <Text style={s.meta}>{action(book)}{percent(book)}</Text>
              </View>
              <Icon name="chevron-forward" size={19} color="#466d60"/>
            </Pressable>)}
            {hasMore && <Pressable accessibilityRole="button" disabled={isLoadingMore} onPress={()=>void fetchMore(owner)} style={s.more}>
              <Text style={s.name}>{isLoadingMore ? 'Cargando…' : 'Ver más libros'}</Text>
            </Pressable>}
          </ScrollView>
          <Pressable accessibilityRole="button" style={s.more} onPress={()=>{close(); if(!inLibrary) library()}}>
            <Text style={s.name}>{inLibrary?'Volver a la biblioteca':'Ver biblioteca y catálogo'}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>}
  </View>;
}

const s=StyleSheet.create({
  card:{flexDirection:'row',alignItems:'center',backgroundColor:'#123e33',borderRadius:20,paddingRight:10},
  empty:{gap:12,padding:18},
  main:{flex:1,flexDirection:'row',alignItems:'center',padding:14,gap:12},
  cover:{width:40,height:57,borderRadius:5,overflow:'hidden',alignItems:'center',justifyContent:'center'},
  copy:{flex:1,gap:4,minWidth:0},
  title:{fontFamily:serif,fontSize:18,lineHeight:22,color:'#fffcf3'},
  accent:{fontFamily:font.bodyBold,fontSize:14,color:'#dcf5a6'},
  switch:{alignItems:'center',justifyContent:'center',borderRadius:13,backgroundColor:'#285346',minHeight:59,padding:8,gap:4},
  small:{fontFamily:font.bodyBold,color:'#fff',fontSize:12},
  dim:{opacity:0.65},
  shade:{flex:1,backgroundColor:'rgba(5,28,21,.58)',alignItems:'center',justifyContent:'center',paddingHorizontal:14},
  sheet:{backgroundColor:'#fcfbf6',borderRadius:24,width:'100%',maxWidth:480,maxHeight:'90%',padding:18,gap:10},
  row:{flexDirection:'row',alignItems:'center',gap:12},
  heading:{fontFamily:serif,fontSize:24,color:'#163e32'},
  close:{width:44,height:44,alignItems:'center',justifyContent:'center',backgroundColor:'#eef1eb',borderRadius:22},
  choice:{paddingVertical:12,borderTopWidth:1,borderTopColor:'#dae4dc'},
  name:{fontFamily:font.bodyBold,fontSize:16,lineHeight:21,color:'#133c31'},
  meta:{fontFamily:font.bodyBold,fontSize:13,color:'#466d60'},
  more:{minHeight:48,alignItems:'center',justifyContent:'center',borderRadius:14,backgroundColor:'#e7eee6'},
});
