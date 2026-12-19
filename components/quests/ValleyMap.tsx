import { landscape, landmarkY } from '../../lib/landscape';
import { Fieldbook, TrailGuide } from './Fieldbook';
import { Scenery } from './Landmark';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { MapPreview } from './MapPreview';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { QUESTS } from '../../constants/quests';
import { valleyLayout, type valleySelection } from '../../lib/valleyMap';
import { tap } from '../../lib/haptics';
import { useReader } from '../../store/useReaderSettings';
import { font, ink } from './ui';

const amber = '#94460F',
  cream = '#FFF9E8',
  jade = '#0F6153';
type Props = {
  selection: ReturnType<typeof valleySelection>;
  onChoose: (id: string) => void;
  paused: boolean;
  reduced: boolean;
};

export function ValleyMap({ selection, onChoose, paused, reduced }: Props) {
  const scroll = useRef<ScrollView>(null);
  const [{ width, height }, measure] = useState({ width: 0, height: 0 });
  const { points, total, curves } = useMemo(() => valleyLayout(width), [width]);
  const { index, status } = selection;
  const [preview, play] = useState(false);
  const [book, page] = useState<number>();
  const atlas = landscape(5, status.filter((s) => s.done).length, useReader().journal);
  const focused = useIsFocused();
  const animate = focused && !paused && !reduced;
  const pulse = useRef(new Animated.Value(0)).current;
  const center = Math.max(0, Math.min(total - height, points[index].y - height * 0.4));
  const last = useRef(index);
  const [scrolled, setScrolled] = useState(false);
  const [away, move] = useState(false);

  useEffect(() => {
    if (!animate) {
      play(false);
      return;
    }
    const animation = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 1900,
        easing: Easing.out(Easing.quad),
        isInteraction: false,
        useNativeDriver: false,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [animate, pulse]);

  useEffect(() => {
    if (!width || !height || !focused || paused) return;
    const animated = animate && index !== last.current;
    last.current = index;
    const frame = requestAnimationFrame(() => scroll.current?.scrollTo({ y: center, animated }));
    return () => cancelAnimationFrame(frame);
  }, [width, height, focused, paused, center, animate, index]);

  useEffect(() => {
    if (!preview || !animate) return;
    const start = performance.now();
    let frame: number;
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / 6700);
      const y = Math.max(0, total - height) * (1 - Math.cos(t * Math.PI)) * 0.5;
      scroll.current?.scrollTo({ y, animated: false });
      if (t < 1) frame = requestAnimationFrame(tick);
      else {
        play(false);
        scroll.current?.scrollTo({ y: center, animated: true });
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [preview, animate, center, total, height]);

  return (
    <View
      style={s.wrap}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        measure({ width, height });
      }}
    >
      {!!width && !!height && (
        <>
          <ScrollView
            ref={scroll}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ height: total }}
            onScrollBeginDrag={() => play(false)}
            scrollEventThrottle={64}
            onScroll={(e) => {
              const y = e.nativeEvent.contentOffset.y;
              setScrolled(y > 18);
              move(Math.abs(y - center) > height * 0.53);
            }}
          >
            <Image
              accessible={false}
              style={{ width, height: total, position: 'absolute' }}
              resizeMode="stretch"
              source={require('../../assets/quests/atlas5.jpg')}
            />
            <Scenery
              atlas={atlas}
              width={width}
              total={total}
              motion={animate && book === undefined}
            />
            <Svg width={width} height={total} pointerEvents="none" style={{ position: 'absolute' }}>
              {curves.map(({ from, to, d }) => {
                const joined = status[from].done && status[to].done;
                return (
                  <React.Fragment key={from + '-' + to}>
                    <Path d={d} fill="none" stroke={cream} strokeWidth={10} opacity={0.88} />
                    <Path
                      d={d}
                      fill="none"
                      stroke={joined ? jade : amber}
                      strokeWidth={4}
                      strokeLinecap="round"
                      strokeDasharray={joined ? undefined : '3 10'}
                    />
                  </React.Fragment>
                );
              })}
            </Svg>
            {points.map(({ x, y, icon, name }, i) => {
              const quest = QUESTS[i],
                { active, pending, done, disabled } = status[i];
              const size = active ? 66 : 52;
              const color = pending ? amber : done ? jade : active ? ink : '#64422D';
              const fill = active ? color : pending ? '#FFE2A4' : cream;
              const span = Math.min(width * 0.46, 158);
              return (
                <Pressable
                  key={quest.id}
                  accessibilityRole="button"
                  accessibilityLabel={
                    'Misión ' +
                    (i + 1) +
                    ', ' +
                    quest.title +
                    (pending ? ', repaso pendiente' : done ? ', completada' : '')
                  }
                  disabled={disabled}
                  accessibilityState={{ selected: active, disabled }}
                  onPress={() => {
                    play(false);
                    void tap();
                    onChoose(quest.id);
                  }}
                  style={({ pressed }) => [
                    s.stop,
                    {
                      width: span,
                      left: x - span / 2,
                      top: y - size / 2,
                      opacity: disabled ? 0.68 : 1,
                      transform: [{ scale: pressed ? 0.94 : 1 }],
                    },
                  ]}
                >
                  <View style={[s.seal, { width: size, height: size, borderColor: color }]}>
                    {active && animate && book === undefined && (
                      <Animated.View
                        pointerEvents="none"
                        style={[
                          StyleSheet.absoluteFill,
                          {
                            borderRadius: 56,
                            borderColor: color,
                            borderWidth: 2,
                            transform: [
                              {
                                scale: pulse.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: [1, 1.56],
                                }),
                              },
                            ],
                            opacity: pulse.interpolate({
                              inputRange: [0, 0.18, 1],
                              outputRange: [0, 0.68, 0],
                            }),
                          },
                        ]}
                      />
                    )}
                    <View style={[s.face, { backgroundColor: fill }]}>
                      <Ionicons
                        name={pending ? 'time-outline' : done ? 'checkmark' : icon}
                        color={active ? cream : color}
                        size={active ? 30 : 24}
                      />
                    </View>
                    {active && (
                      <View pointerEvents="none" style={s.guide}>
                        <TrailGuide
                          atlas={atlas}
                          name="memo"
                          size={40}
                          still={!animate || book !== undefined}
                        />
                      </View>
                    )}
                  </View>
                  <Text
                    style={[
                      s.label,
                      { backgroundColor: active ? color : cream, color: active ? cream : color },
                    ]}
                  >
                    {pending ? 'Repasar · ' : ''}
                    {name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {!preview && (
            <Fieldbook
              atlas={atlas}
              index={book}
              select={page}
              close={() => page(undefined)}
              compact={width < 350 || scrolled}
              reduced={reduced}
              visit={(entry) =>
                scroll.current?.scrollTo({ y: landmarkY(entry, total, height), animated: !reduced })
              }
            />
          )}
          {(!reduced || away) && (
            <MapPreview
              preview={preview}
              away={away}
              compact={width < 350 || (scrolled && width < 660)}
              valley
              onPress={() => {
                if (preview || away) {
                  play(false);
                  scroll.current?.scrollTo({ y: center, animated: animate });
                } else play(true);
              }}
            />
          )}
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#F7E5C5', overflow: 'hidden' },
  stop: { position: 'absolute', alignItems: 'center', gap: 6 },
  seal: {
    borderRadius: 42,
    borderWidth: 2,
    padding: 3,
    backgroundColor: cream,
    elevation: 3,
    shadowColor: '#402C0B',
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 3,
    shadowOpacity: 0.23,
  },
  face: { flex: 1, borderRadius: 42, alignItems: 'center', justifyContent: 'center' },
  label: {
    fontSize: 13,
    fontFamily: font.bodyBold,
    textAlign: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  guide: { position: 'absolute', top: -36, left: 11 },
});
