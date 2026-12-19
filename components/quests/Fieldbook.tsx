import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Pressable,
  Modal,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { Landscape, Scene } from '../../lib/landscape';
import { Guide } from './Guide';
import { plates } from './CoastMap';
import { Landmark, Sky } from './Landmark';
import { Button, font, ink, u, Reveal, type Icon } from './ui';
import { worldThemes } from './worldKit';
import { useAppearance } from './useAppearance';
import { voices } from './Coach';
import { openSeries } from './SerialLink';

const badges: Icon[] = ['compass', 'leaf', 'ribbon', 'star'];
export function TrailGuide({
  atlas,
  ...props
}: { atlas: Landscape } & React.ComponentProps<typeof Guide>) {
  const size = props.size ?? 56;
  const d = Math.round(size * 0.41);
  return (
    <View style={{ alignSelf: 'center' }}>
      <Guide {...props} />
      {atlas.count > 0 && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            right: -2,
            bottom: 0,
            width: d,
            height: d,
            borderRadius: d,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: atlas.count === 4 ? '#FFCE64' : ink,
            borderWidth: 1,
            borderColor: '#FFE6AC',
          }}
        >
          <Ionicons
            name={badges[atlas.count - 1]}
            size={d * 0.65}
            color={atlas.count === 4 ? ink : '#FFE6AC'}
          />
        </View>
      )}
    </View>
  );
}

function Postcard({ atlas, entry, reduced }: { atlas: Landscape; entry: Scene; reduced: boolean }) {
  const [width, measure] = useState(0);
  const height = Math.round(Math.min(238, Math.max(164, width * 0.51)));
  const { world } = atlas;
  const large = entry.motif === 'aurora' || entry.motif === 'beam';
  const full = width * (large ? 1 : 1.41),
    total = full * 3;
  const top = Math.max(height - total, Math.min(0, height * 0.44 - total * entry.y));
  const left = Math.max(width - full, Math.min(0, width * 0.5 - full * entry.x));
  return (
    <View
      onLayout={(e) => measure(e.nativeEvent.layout.width)}
      style={{ height, overflow: 'hidden', backgroundColor: '#DFD6BF' }}
    >
      {width > 0 && (
        <View style={{ position: 'absolute', top, left, width: full, height: total }}>
          <Image
            source={world === 5 ? require('../../assets/quests/atlas5.jpg') : plates[world]}
            resizeMode="stretch"
            accessible={false}
            style={{ width: full, height: total }}
          />
          <Sky world={world} index={atlas.entries.indexOf(entry)} />
          <Landmark
            entry={entry}
            world={world}
            total={total}
            width={full}
            motion={!reduced}
            detail
          />
        </View>
      )}
      <LinearGradient
        style={StyleSheet.absoluteFill}
        colors={['#10162600', '#10162600', '#101626B8']}
        locations={[0, 0.53, 1]}
      />
      <View style={[u.row, { position: 'absolute', bottom: 14, left: 20 }]}>
        <Ionicons
          name={entry.unlocked ? 'checkmark-circle' : 'eye-outline'}
          color="white"
          size={18}
        />
        <Text style={[u.label, { color: 'white', letterSpacing: 1.7 }]}>
          {entry.unlocked ? 'Descubierto' : 'Vista previa'}
        </Text>
      </View>
    </View>
  );
}

export function Fieldbook({
  atlas,
  compact,
  reduced,
  select,
  close,
  visit,
  index,
}: {
  atlas: Landscape;
  compact: boolean;
  reduced: boolean;
  select: (index: number) => void;
  close: () => void;
  visit: (entry: Scene) => void;
  index?: number;
}) {
  const { accent, paper } = useAppearance();
  const { width } = useWindowDimensions();
  const { world, entries, count, seals, guide } = atlas;
  const page = index ?? 0;
  const scene = entries[page];
  const title = world === 5 ? 'El valle de las pistas' : worldThemes[world].title;
  const open = () => select(entries.reduce((latest, e, i) => (e.unlocked ? i : latest), 0));
  const action = () => {
    close();
    if (scene.unlocked) visit(scene);
    else if (!scene.goal) openSeries(world);
  };
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={'Paisaje de ' + title + ', ' + count + ' de 4 descubrimientos'}
        onPress={open}
        style={({ pressed }) => [
          s.pill,
          compact && { width: 44, paddingHorizontal: 0 },
          { opacity: pressed ? 0.72 : 1 },
        ]}
      >
        <Ionicons name={count === 4 ? 'sparkles' : 'image-outline'} color={ink} size={18} />
        {!compact && (
          <Text style={{ fontFamily: font.bodyBold, fontSize: 13, color: ink }}>Paisaje</Text>
        )}
        {count > 0 && (
          <View style={s.count}>
            <Text style={{ fontFamily: font.bodyBold, color: 'white', fontSize: 11 }}>{count}</Text>
          </View>
        )}
      </Pressable>
      {index !== undefined && (
        <Modal transparent visible onRequestClose={close} animationType={reduced ? 'none' : 'fade'}>
          <SafeAreaView
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: width < 360 ? 8 : 16,
              paddingVertical: 10,
            }}
          >
            <Pressable
              onPress={close}
              accessibilityRole="button"
              accessibilityLabel="Cerrar paisaje"
              style={[StyleSheet.absoluteFill, { backgroundColor: '#0D1D28A8' }]}
            />
            <View
              style={{
                maxHeight: '100%',
                borderRadius: 26,
                backgroundColor: paper,
                width: '100%',
                maxWidth: 510,
                overflow: 'hidden',
              }}
            >
              <View style={[u.between, { paddingLeft: 20, paddingRight: 7, minHeight: 56 }]}>
                <Text style={[u.label, { color: accent, flex: 1, letterSpacing: 1.2 }]}>
                  Mundo 0{world} · {title}
                </Text>
                <Pressable
                  onPress={close}
                  style={s.close}
                  accessibilityLabel="Cerrar cuaderno"
                  accessibilityRole="button"
                >
                  <Ionicons name="close" size={23} color={ink} />
                </Pressable>
              </View>
              <ScrollView bounces={false} contentContainerStyle={{ paddingBottom: 20 }}>
                <Postcard atlas={atlas} entry={scene} reduced={reduced} />
                <View style={{ paddingHorizontal: 18, paddingTop: 14, gap: 12 }}>
                  <Text style={[u.note, { fontFamily: font.bodyBold, color: ink }]}>
                    {count} de 4 descubrimientos
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 7 }}>
                    {entries.map((item, i) => (
                      <Pressable
                        key={item.motif}
                        accessibilityRole="button"
                        accessibilityState={{ selected: page === i }}
                        accessibilityLabel={
                          'Escena ' +
                          (i + 1) +
                          ', ' +
                          item.title +
                          (item.unlocked ? ', descubierta' : ', vista previa')
                        }
                        onPress={() => select(i)}
                        style={({ pressed }) => [
                          s.tile,
                          {
                            backgroundColor: i === page ? accent : '#FFFDF5',
                            borderColor: i === page ? accent : '#D7D1C0',
                            opacity: pressed ? 0.68 : 1,
                          },
                        ]}
                      >
                        <Ionicons
                          name={
                            item.unlocked
                              ? 'checkmark-circle'
                              : i === 3
                                ? 'sparkles-outline'
                                : 'lock-closed-outline'
                          }
                          size={width < 400 ? 13 : 16}
                          color={page === i ? 'white' : ink}
                        />
                        <Text
                          style={{
                            fontSize: width < 400 ? 12 : 14,
                            fontFamily: font.bodyBold,
                            color: page === i ? 'white' : ink,
                          }}
                        >
                          {i === 3 ? 'Sellos' : (world === 5 ? 'Misión ' : 'Paso ') + item.goal}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  <Reveal reduced={reduced} key={scene.motif} style={{ gap: 10 }}>
                    <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={u.h2}>
                      {scene.title}
                    </Text>
                    <View style={[u.row, { alignItems: 'flex-start', gap: 12 }]}>
                      <TrailGuide
                        atlas={atlas}
                        name={guide}
                        size={54}
                        interactive
                        still={reduced}
                        mood={scene.unlocked ? 'success' : 'think'}
                      />
                      <View style={{ flex: 1, gap: 3 }}>
                        <Text style={[u.label, { color: accent }]}>{voices[guide][0]}</Text>
                        <Text style={u.body}>
                          {scene.unlocked
                            ? scene.story
                            : scene.requirement +
                              (scene.goal
                                ? ' para que aparezca en tu ruta.'
                                : ' para dibujar esta constelación. Ya tienes ' + seals + ' de 4.')}
                        </Text>
                      </View>
                    </View>
                  </Reveal>
                  <Button
                    label={
                      scene.unlocked
                        ? 'Localizar en el mapa'
                        : scene.goal
                          ? 'Volver a la ruta'
                          : 'Ir a las historias'
                    }
                    icon={
                      scene.unlocked
                        ? 'locate-outline'
                        : scene.goal
                          ? 'map-outline'
                          : 'book-outline'
                    }
                    run={action}
                  />
                </View>
              </ScrollView>
            </View>
          </SafeAreaView>
        </Modal>
      )}
    </>
  );
}
const s = StyleSheet.create({
  pill: {
    position: 'absolute',
    left: 8,
    top: 10,
    backgroundColor: '#FFFAE9',
    minHeight: 44,
    borderColor: '#DBBD8C',
    borderWidth: 1,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 5,
    flexDirection: 'row',
  },
  count: {
    position: 'absolute',
    right: -4,
    top: -4,
    borderRadius: 11,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ink,
    borderColor: '#FFFAE9',
    borderWidth: 1,
  },
  tile: {
    flex: 1,
    minHeight: 53,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: 'column',
  },
  close: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
});
