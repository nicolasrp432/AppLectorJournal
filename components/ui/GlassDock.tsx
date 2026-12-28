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
import { TabIcon, TAB_LABELS, TABS, tabOf, type TabBarProps } from './GlassNavbarShared';
import { AdventureBar } from '../quests/AdventureBar';
import { Wordmark } from '../quests/Guide';
import { useAppearance } from '../quests/useAppearance';
import { font, hair, ink, sub, useReduced } from '../quests/ui';
import * as haptics from '../../lib/haptics';

export function GlassNavbar({ state, navigation, accentColor = '#123E34' }: TabBarProps) {
  const { width, fontScale } = useWindowDimensions();
  const { paper } = useAppearance();
  const wide = width >= 980;
  const insets = useSafeAreaInsets();
  const reduced = useReduced();
  const [keyboard, hide] = useState(false);
  const [size, measure] = useState(0);
  const route = state.routes[state.index].name;
  const active = tabOf(route);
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
  const slot = size / TABS.length;
  const mark = wide ? 28 : 22;
  return (
    <View
      style={{
        backgroundColor: paper,
        borderColor: hair,
        borderTopWidth: wide ? 0 : 1,
        borderBottomWidth: wide ? 1 : 0,
        paddingHorizontal: wide ? 26 : 8,
        paddingTop: wide ? insets.top : 0,
        paddingBottom: wide ? 0 : Math.max(6, insets.bottom),
      }}
    >
      <View
        style={{
          width: '100%',
          maxWidth: 1122,
          alignSelf: 'center',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: wide ? 'space-between' : 'center',
          gap: 24,
        }}
      >
        {wide && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Inicio"
            onPress={() => navigation.navigate('ruta', { vista: 'hoy' })}
          >
            <Wordmark compact />
          </Pressable>
        )}
        <View
          accessibilityRole="tablist"
          style={{ flex: 1, maxWidth: wide ? 640 : 560, flexDirection: 'row' }}
          onLayout={(e) => measure(e.nativeEvent.layout.width)}
        >
          {TABS.map((name) => {
            const selected = name === active;
            const color = selected ? accentColor : sub;
            return (
              <Pressable
                key={name}
                accessibilityRole="tab"
                accessibilityLabel={TAB_LABELS[name]}
                aria-selected={selected}
                accessibilityState={{ selected }}
                onPress={() => {
                  // Inicio also leaves the map, which lives in the same tab.
                  if (route === name && name !== 'ruta') return;
                  if (!reduced) haptics.tap();
                  navigation.navigate(name, name === 'ruta' ? { vista: 'hoy' } : undefined);
                }}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: wide ? 64 : 58,
                  paddingTop: wide ? 0 : 5,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: wide ? 8 : 3,
                  flexDirection: wide ? 'row' : 'column',
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <TabIcon name={name} color={color} size={wide ? 21 : 25} selected={selected} />
                {(label || selected) && (
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    maxFontSizeMultiplier={1.2}
                    style={{
                      color: selected ? ink : sub,
                      fontFamily: selected ? font.bodyBold : font.body,
                      fontSize: wide ? 15 : width < 370 ? 10.5 : 11.5,
                      maxWidth: '100%',
                    }}
                  >
                    {TAB_LABELS[name]}
                  </Text>
                )}
              </Pressable>
            );
          })}
          {size > 0 && (
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: (slot - mark) / 2,
                width: mark,
                height: 3,
                backgroundColor: accentColor,
                ...(wide
                  ? { bottom: 0, borderTopLeftRadius: 3, borderTopRightRadius: 3 }
                  : { top: 0, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 }),
                transform: [{ translateX: Animated.multiply(position, slot) }],
              }}
            />
          )}
        </View>
        {wide && <AdventureBar shop={() => navigation.navigate('tienda')} />}
      </View>
    </View>
  );
}
