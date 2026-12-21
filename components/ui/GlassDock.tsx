import { COLORS } from '../../constants/colors';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  Platform,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { TabIcon, TAB_LABELS, TABS, type TabBarProps } from './GlassNavbarShared';
import { AdventureBar } from '../quests/AdventureBar';
import { Wordmark } from '../quests/Guide';
import { useAppearance } from '../quests/useAppearance';
import { font, sub, useReduced } from '../quests/ui';
import * as haptics from '../../lib/haptics';

export function GlassNavbar({ state, navigation, accentColor = '#123E34' }: TabBarProps) {
  const { width, fontScale } = useWindowDimensions();
  const { paper, vivid } = useAppearance();
  const wide = width >= 980;
  const insets = useSafeAreaInsets();
  const reduced = useReduced();
  const [keyboard, hide] = useState(false);
  const [size, measure] = useState(0);
  const route = state.routes[state.index].name;
  const active =
    route === 'tienda'
      ? 'perfil'
      : route === 'clasica'
        ? 'ruta'
        : route === 'historial'
          ? 'progreso'
          : route;
  const index = Math.max(
    0,
    TABS.findIndex((t) => t === active),
  );
  const position = useRef(new Animated.Value(index)).current;
  useEffect(() => {
    if (reduced) {
      position.setValue(index);
      return;
    }
    Animated.spring(position, {
      toValue: index,
      mass: 1,
      stiffness: 530,
      damping: 46,
      overshootClamping: true,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [position, index, reduced]);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => hide(true));
    const close = Keyboard.addListener('keyboardDidHide', () => hide(false));
    return () => {
      show.remove();
      close.remove();
    };
  }, []);
  if (keyboard && !wide) return null;
  const label = wide || size >= 260 * Math.min(fontScale, 1.1);
  return (
    <View
      style={{
        backgroundColor: paper,
        paddingHorizontal: wide ? 26 : 10,
        paddingTop: wide ? insets.top + 10 : 5,
        paddingBottom: wide ? 6 : Math.max(9, insets.bottom),
      }}
    >
      <View
        style={{
          width: '100%',
          maxWidth: 1140,
          alignSelf: 'center',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: wide ? 'space-between' : 'center',
          gap: 16,
        }}
      >
        {wide && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Inicio"
            onPress={() => navigation.navigate('ruta')}
          >
            <Wordmark compact />
          </Pressable>
        )}
        <View
          style={{
            flex: 1,
            maxWidth: wide ? 740 : 560,
            alignSelf: 'center',
            borderRadius: 32,
            overflow: 'hidden',
            borderColor: '#14382912',
            ...Platform.select({ web: { boxShadow: '0 4px 16px #163C3010, inset 0 1px 0 #FFF' } }),
            borderWidth: 1,
            backgroundColor: 'rgba(255,255,255,0.89)',
          }}
        >
          {Platform.OS === 'ios' && (
            <BlurView
              intensity={75}
              tint="light"
              style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
            />
          )}
          <View
            style={{ margin: 5, flexDirection: 'row' }}
            onLayout={(e) => measure(e.nativeEvent.layout.width)}
          >
            {size > 0 && (
              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: 0,
                  width: size / TABS.length,
                  backgroundColor: vivid?.value ?? accentColor,
                  borderRadius: 24,
                  transform: [{ translateX: Animated.multiply(position, size / TABS.length) }],
                }}
              />
            )}
            {TABS.map((name) => {
              const selected = name === active;
              const color = selected ? (vivid?.foreground ?? '#FFFFFF') : sub;
              return (
                <Pressable
                  key={name}
                  accessibilityRole="tab"
                  accessibilityLabel={TAB_LABELS[name]}
                  aria-selected={selected}
                  accessibilityState={{ selected }}
                  onPress={() => {
                    if (route === name) return;
                    if (!reduced) haptics.tap();
                    navigation.navigate(name);
                  }}
                  style={({ pressed }) => ({
                    flex: 1,
                    minHeight: wide ? 46 : 52,
                    paddingVertical: 4,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: wide ? 8 : 2,
                    flexDirection: wide ? 'row' : 'column',
                    opacity: pressed ? 0.72 : 1,
                  })}
                >
                  <TabIcon
                    name={name}
                    color={selected ? (vivid?.foreground ?? COLORS.readerLime) : color}
                    size={wide ? 22 : 23}
                    selected={selected}
                  />
                  {(label || selected) && (
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      maxFontSizeMultiplier={1.2}
                      style={{
                        color,
                        fontFamily: selected ? font.bodyBold : font.body,
                        fontSize: wide ? 14 : width < 370 ? 10 : 11,
                        maxWidth: '100%',
                      }}
                    >
                      {TAB_LABELS[name]}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
        {wide && <AdventureBar shop={() => navigation.navigate('tienda')} />}
      </View>
    </View>
  );
}
