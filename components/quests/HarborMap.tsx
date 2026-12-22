import { LinearGradient } from 'expo-linear-gradient';
import { landscape, landmarkY } from '../../lib/landscape';
import { Fieldbook, TrailGuide } from './Fieldbook';
import { Scenery } from './Landmark';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SceneEdges, WorldScene } from './WorldScene';
import { MapPreview } from './MapPreview';
import { Icon as Ionicons } from '../ui/Icon';
import { useIsFocused } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { cameraY, harborLayout, trace } from '../../lib/harbor';
import type { Detour } from '../../lib/harbor';
import { useReader } from '../../store/useReaderSettings';
import { Guide } from './Guide';
import { worldThemes, type WorldStep, type MapWorld } from './worldKit';
import { Weather, RouteStroke } from './CoastMap';
import { useAppearance } from './useAppearance';
import { font, useReduced } from './ui';
import * as haptics from '../../lib/haptics';

type Props = {
  world: MapWorld;
  steps: WorldStep[];
  completed: number;
  selected: number;
  waiting: boolean;
  center: number;
  paused: boolean;
  onChoose: (n: number) => void;
  onExtra: (game: Detour) => void;
};
type Layout = ReturnType<typeof harborLayout>;
const cream = '#FFFAE9',
  amber = '#AC570E';
const stepOf = (completed: number) => Math.min(11, completed);
type Trip = { start: number; end: number; preview: boolean };

// Only the short-lived overlay repaints while the guide travels. The map stays interactive.
function Crossing({
  world,
  steps,
  trip,
  layout,
  width,
  scroll,
  height,
  finish,
}: {
  world: MapWorld;
  steps: WorldStep[];
  trip: Trip;
  layout: Layout;
  width: number;
  height: number;
  scroll: React.RefObject<ScrollView | null>;
  finish: () => void;
}) {
  const [position, setPosition] = useState(trip.start);
  const end = useRef(finish);
  end.current = finish;
  useEffect(() => {
    let frame: number;
    const start = performance.now();
    const duration = (trip.end - trip.start) * (trip.preview ? 870 : 1060);
    const tick = () => {
      const fraction = Math.min(1, (performance.now() - start) / duration);
      const n = fraction * (trip.end - trip.start);
      const partial = n - Math.floor(n);
      const smooth = partial * partial * (3 - 2 * partial);
      const at = trip.start + Math.floor(n) + smooth;
      const i = Math.min(10, Math.floor(at));
      const { tip } = trace(layout.curves[i], at - i, world);
      scroll.current?.scrollTo({ y: cameraY(tip.y, height, layout.total), animated: false });
      setPosition(at);
      if (fraction < 1) frame = requestAnimationFrame(tick);
      else end.current();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [trip, layout, scroll, height, world]);
  const i = Math.min(10, Math.floor(position));
  const { tip, d } = trace(layout.curves[i], position - i, world);
  const line =
    layout.curves
      .slice(trip.start, i)
      .map((c) => trace(c, 1, world).d)
      .join(' ') + d;
  return (
    <>
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={width} height={layout.total}>
        <Path d={line} fill="none" stroke={cream} strokeWidth={10} strokeLinecap="round" />
        <Path
          d={line}
          fill="none"
          stroke={trip.preview ? amber : worldThemes[world].color}
          strokeWidth={5}
          strokeLinecap="round"
        />
      </Svg>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          zIndex: 4,
          left: tip.x - 23,
          top: tip.y - 49 - 6 * Math.sin((position - i) * Math.PI),
        }}
      >
        <Guide size={46} still name={steps[i].guide} />
      </View>
    </>
  );
}

function Beacon({ motion, color }: { motion: boolean; color: string }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!motion) return;
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 2100,
        easing: Easing.out(Easing.quad),
        isInteraction: false,
        useNativeDriver: false,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [motion, pulse]);
  if (!motion) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          borderRadius: 90,
          borderColor: color,
          borderWidth: 2,
          opacity: pulse.interpolate({ inputRange: [0, 0.16, 1], outputRange: [0, 0.65, 0] }),
          transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.52] }) }],
        },
      ]}
    />
  );
}

// Only the light and a few independent wave crests move. No transforms on the print.
function Tide({ width, total }: { width: number; total: number }) {
  const cycle = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(cycle, {
        toValue: 1,
        duration: 7400,
        easing: Easing.linear,
        isInteraction: false,
        useNativeDriver: false,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [cycle]);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {[
        [0.84, 0.113],
        [0.82, 0.33],
        [0.9, 0.441],
        [0.79, 0.616],
      ].map(([x, y], i) => {
        const t = Animated.modulo(Animated.add(cycle, i * 0.29), 1);
        return (
          <Animated.View
            key={y}
            style={{
              position: 'absolute',
              left: width * x,
              top: total * y,
              opacity: t.interpolate({
                inputRange: [0, 0.28, 0.56, 0.8, 1],
                outputRange: [0, 0.78, 0.26, 0, 0],
              }),
              transform: [
                {
                  translateX: t.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -width * 0.134],
                  }),
                },
              ],
            }}
          >
            <Svg width={width * 0.1} height={15} viewBox="0 0 46 15">
              <Path
                d="M1 7 Q6 3 12 6 T24 6 L35 6 M16 12 L28 12 M32 12 L38 12"
                fill="none"
                stroke="#FFF9DF"
                strokeWidth={1.6}
                strokeLinecap="round"
              />
            </Svg>
          </Animated.View>
        );
      })}
      <Animated.View
        style={{
          position: 'absolute',
          left: width * 0.86 - 17,
          top: total * 0.721 - 17,
          width: 34,
          height: 34,
          borderRadius: 17,
          backgroundColor: '#FFE496',
          opacity: cycle.interpolate({
            inputRange: [0, 0.04, 0.16, 0.22, 0.27, 0.39, 1],
            outputRange: [0, 0.87, 0, 0, 0.68, 0, 0],
          }),
          transform: [
            {
              scale: cycle.interpolate({
                inputRange: [0, 0.16, 0.22, 0.39, 1],
                outputRange: [0.21, 1.42, 0.22, 1.36, 0.21],
              }),
            },
          ],
        }}
      />
    </View>
  );
}
export function HarborMap({
  world,
  steps,
  completed,
  selected,
  center,
  waiting,
  paused,
  onChoose,
  onExtra,
}: Props) {
  const [{ width, height }, measure] = useState({ width: 0, height: 0 });
  const layout = useMemo(() => harborLayout(width, height, world), [width, height, world]);
  const sea = worldThemes[world].color;
  const shape =
    world === 2
      ? { borderRadius: 15 }
      : world === 3
        ? { borderTopLeftRadius: 9, borderBottomRightRadius: 9 }
        : world === 4
          ? { borderRadius: 9, borderTopRightRadius: 20 }
          : undefined;
  const { points, total, extras, curves } = layout;
  const scroll = useRef<ScrollView>(null);
  const focused = useIsFocused();
  const reduced = useReduced();
  const { discoveries: stamps, journal } = useReader();
  const atlas = landscape(world, completed, journal);
  const [book, page] = useState<number>();
  const [trip, travel] = useState<Trip>();
  const [scrolled, setScrolled] = useState(false);
  const [away, setAway] = useState(false);
  const index = stepOf(completed);
  const previous = useRef(index);
  const { paper } = useAppearance();
  const motion = focused && !paused && !reduced;
  const target = cameraY(points[index].y, height, total);
  const home = (animated: boolean) => scroll.current?.scrollTo({ y: target, animated });
  useEffect(() => {
    if (!focused || paused || !width || !height) {
      travel(undefined);
      return;
    }
    const from = previous.current;
    previous.current = index;
    // Do not play through a whole cloud restore, or advance behind the result modal.
    if (motion && index === from + 1) {
      travel({ start: from, end: index, preview: false });
    } else {
      travel(undefined);
      const frame = requestAnimationFrame(() =>
        scroll.current?.scrollTo({ y: target, animated: false }),
      );
      return () => cancelAnimationFrame(frame);
    }
  }, [index, motion, focused, paused, center, height, width, target]);
  const stop = () => {
    travel(undefined);
    home(motion);
  };
  const preview = !!trip?.preview;
  const large = width >= 500;
  const ready = width > 0 && height > 0;
  const solid = trip && !preview ? trip.start : index;
  return (
    <View
      style={{
        flex: 1,
        overflow: 'hidden',
        // Daylight worlds melt into the page. The night sky is the only one with an edge.
        ...(world === 6
          ? { marginHorizontal: 10, borderRadius: 26, backgroundColor: '#0E1E3C' }
          : { backgroundColor: paper, borderRadius: width >= 560 ? 28 : 0 }),
      }}
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        measure({ width: w, height: h });
      }}
    >
      {ready && (
        <>
          <ScrollView
            ref={scroll}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={50}
            onScrollBeginDrag={() => travel(undefined)}
            onScroll={(e) => {
              const y = e.nativeEvent.contentOffset.y;
              setScrolled(y > 18);
              setAway(Math.abs(y - target) > height * 0.53);
            }}
            contentContainerStyle={{ height: total }}
          >
            <WorldScene world={world} width={width} height={total} />
            <Scenery
              atlas={atlas}
              width={width}
              total={total}
              motion={motion && book === undefined}
            />
            {motion &&
              book === undefined &&
              (world === 1 ? <Tide width={width} total={total} /> : <Weather world={world} />)}
            <Svg width={width} height={total} style={{ position: 'absolute' }} pointerEvents="none">
              {curves.map((curve, i) => (
                <RouteStroke key={i} world={world} d={trace(curve, 1, world).d} done={i < solid} />
              ))}
              {extras.map((b) => (
                <React.Fragment key={b.game}>
                  <Path d={b.d} stroke={cream} strokeWidth={7} fill="none" opacity={0.9} />
                  <Path
                    d={b.d}
                    stroke={amber}
                    strokeWidth={3}
                    strokeDasharray="5 7"
                    strokeLinecap="round"
                    fill="none"
                  />
                </React.Fragment>
              ))}
            </Svg>
            {trip && motion && (
              <Crossing
                world={world}
                steps={steps}
                trip={trip}
                layout={layout}
                width={width}
                height={height}
                scroll={scroll}
                finish={() => {
                  travel(undefined);
                  if (preview) home(true);
                }}
              />
            )}
            {extras.map((b) => {
              const level = stamps?.[b.game] ?? 0;
              const span = Math.min(width * 0.38, 138);
              return (
                <Pressable
                  key={b.game}
                  accessibilityRole="button"
                  accessibilityLabel={
                    b.name + ', reto opcional' + (level ? ', nivel ' + level + ' superado' : '')
                  }
                  onPress={() => {
                    travel(undefined);
                    onExtra(b.game);
                  }}
                  style={({ pressed }) => [
                    s.extra,
                    {
                      left: b.x - span / 2,
                      top: b.y - 24,
                      width: span,
                      transform: [{ scale: pressed ? 0.94 : 1 }],
                    },
                  ]}
                >
                  <View style={s.gold}>
                    <Ionicons name={level ? 'checkmark' : b.icon} size={23} color="#75350C" />
                  </View>
                  <Text style={s.name}>
                    {b.name}
                    {level ? ' · ' + level : ''}
                  </Text>
                </Pressable>
              );
            })}
            {points.map(({ x, y }, i) => {
              const item = steps[i],
                done = i < completed,
                active = i === completed;
              const size = active ? (large ? 76 : 64) : large ? 57 : 49;
              const color =
                world === 6 ? '#F8D679' : done || active ? sea : world === 1 ? '#6B674C' : sea;
              const left = i === 0 || x > width * 0.5;
              const space = (left ? x : width - x) - size / 2 - 14;
              return (
                <View
                  key={i}
                  style={{
                    position: 'absolute',
                    top: y - size / 2,
                    left: x - size / 2,
                    width: size,
                    height: size,
                  }}
                >
                  <Beacon color={color} motion={active && motion && !trip && book === undefined} />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: selected === i + 1 }}
                    accessibilityLabel={
                      'Paso ' +
                      (i + 1) +
                      ', ' +
                      item.title +
                      ', ' +
                      (done
                        ? 'completado'
                        : active
                          ? waiting
                            ? 'en espera'
                            : 'actual'
                          : 'por desbloquear')
                    }
                    onPress={() => {
                      travel(undefined);
                      void haptics.tap();
                      onChoose(i + 1);
                    }}
                    style={({ pressed }) => [
                      s.pin,
                      shape,
                      {
                        borderColor: selected === i + 1 && !active ? '#BE781D' : color,
                        transform: [{ scale: pressed ? 0.91 : 1 }],
                      },
                    ]}
                  >
                    <View
                      style={[
                        s.center,
                        shape,
                        { backgroundColor: done || active ? sea : world === 6 ? '#162648' : cream },
                      ]}
                    >
                      <LinearGradient
                        pointerEvents="none"
                        colors={
                          active
                            ? ['#FFFFFF35', '#FFFFFF00', '#00000018']
                            : ['#FFFFFF12', '#0000000A']
                        }
                        style={[StyleSheet.absoluteFill, shape, { borderRadius: 48 }]}
                      />
                      <Ionicons
                        name={done ? 'checkmark' : active && waiting ? 'time-outline' : item.icon}
                        size={Math.round(size * 0.46)}
                        color={active && world === 1 ? '#DAFF6B' : active || done ? cream : color}
                      />
                    </View>
                    {!active && !done && (
                      <View style={s.lock}>
                        <Ionicons name="lock-closed" size={11} color={world === 6 ? sea : color} />
                      </View>
                    )}
                  </Pressable>
                  {active && !trip && (
                    <View
                      pointerEvents="none"
                      style={[
                        s.label,
                        i === 0 && { bottom: large ? -31 : -24 },
                        extras.some((b) => b.from + 1 === i) && { bottom: -21 },
                        {
                          width: Math.min(space, large ? 150 : 128),
                          alignItems: left ? 'flex-end' : 'flex-start',
                        },
                        left ? { right: size + 7 } : { left: size + 7 },
                      ]}
                    >
                      <TrailGuide
                        atlas={atlas}
                        name={item.guide}
                        size={large ? 56 : 43}
                        still={!motion || !!trip || book !== undefined}
                      />
                      <Text style={[s.tag, { backgroundColor: sea, fontSize: large ? 15 : 13 }]}>
                        {waiting ? 'En espera' : item.short}
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
          {world !== 6 && width < 560 && <SceneEdges paper={paper} />}
          {!trip && (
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
              onPress={() => {
                if (preview || away) stop();
                else travel({ start: 0, end: 11, preview: true });
              }}
            />
          )}
        </>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  pin: {
    flex: 1,
    backgroundColor: cream,
    borderRadius: 48,
    borderWidth: 2,
    padding: 3,
    shadowOffset: { width: 0, height: 3 },
    shadowColor: '#683B0A',
    shadowRadius: 2,
    shadowOpacity: 0.24,
    elevation: 3,
  },
  center: { flex: 1, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  lock: {
    position: 'absolute',
    right: -4,
    bottom: -3,
    padding: 4,
    backgroundColor: cream,
    borderRadius: 15,
  },
  label: { alignItems: 'center', position: 'absolute', bottom: 10 },
  tag: {
    color: cream,
    borderRadius: 16,
    fontFamily: font.bodyBold,
    paddingHorizontal: 12,
    paddingVertical: 6,
    textAlign: 'center',
  },
  extra: { position: 'absolute', alignItems: 'center', gap: 4 },
  gold: {
    width: 47,
    height: 47,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    borderColor: '#9C5012',
    borderWidth: 2,
    backgroundColor: '#FFD278',
  },
  name: {
    fontFamily: font.bodyBold,
    fontSize: 12,
    textAlign: 'center',
    color: '#733B0F',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 9,
    backgroundColor: cream,
  },
});
