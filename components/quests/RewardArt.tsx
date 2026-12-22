import React, { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon, type IconName } from '../ui/Icon';
import type { MascotKey } from '../ui/MascotChar';
import type { RewardItem } from '../../types/rewards';
import type { SerialWorld } from '../../lib/serials';
import { vividThemes } from '../../constants/vividThemes';
import { Guide } from './Guide';
import { WorldScene } from './WorldScene';
import { palette, papers, useAppearance } from './useAppearance';
import { font, ink, sub } from './ui';

const serif = Platform.OS === 'android' ? 'serif' : 'Georgia';
const symbols: Record<string, IconName> = {
  compass: 'compass',
  flame: 'flame',
  medal: 'medal',
  crown: 'trophy',
  bolt: 'flash',
  sparkle: 'sparkles',
  feather: 'text',
};
const bar = (width: number | `${number}%`, color: string, height = 5) => (
  <View style={{ width, height, borderRadius: height, backgroundColor: color }} />
);

// What the reader gets, drawn the way it will look once it is on.
export function RewardArt({
  item,
  intense,
  height = 104,
}: {
  item: RewardItem;
  intense?: boolean;
  height?: number;
}) {
  const { accent, tint, paper } = useAppearance();
  const frame = {
    height,
    borderRadius: 18,
    overflow: 'hidden' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };
  if (item.type === 'theme') {
    const shade = vividThemes[item.id];
    const strong = intense && shade ? shade.accent : palette[item.id];
    const button = intense && shade ? shade.value : palette[item.id];
    return (
      <View style={[frame, { backgroundColor: button }]}>
        <View
          style={{
            width: '74%',
            height: height * 0.86,
            marginTop: height * 0.3,
            borderTopLeftRadius: 13,
            borderTopRightRadius: 13,
            backgroundColor: paper,
            padding: 11,
            gap: 6,
          }}
        >
          {bar('56%', strong, 7)}
          {bar('92%', strong + '38')}
          {bar('78%', strong + '38')}
          <View
            style={{
              height: 17,
              width: 50,
              borderRadius: 9,
              marginTop: 2,
              backgroundColor: button,
            }}
          />
        </View>
      </View>
    );
  }
  if (item.type === 'background')
    return (
      <View
        style={[
          frame,
          { backgroundColor: papers[item.id], borderWidth: 1, borderColor: '#122F2914' },
        ]}
      >
        <View style={{ width: '70%', gap: 7 }}>
          <Text style={{ fontSize: 25, lineHeight: 29, fontFamily: serif, color: ink }}>Aa</Text>
          {bar('100%', '#122F2926', 4)}
          {bar('88%', '#122F2926', 4)}
          {bar('60%', '#122F2926', 4)}
        </View>
      </View>
    );
  if (item.mascot)
    return (
      <View style={[frame, { backgroundColor: tint }]}>
        <Guide name={item.mascot} size={height * 0.8} />
      </View>
    );
  const color = item.color ?? accent;
  const none = item.id === 'badge-none';
  return (
    <View style={[frame, { backgroundColor: none ? '#122F290A' : color + '1C' }]}>
      <View
        style={{
          width: height * 0.6,
          height: height * 0.6,
          borderRadius: item.type === 'badge' ? height : 20,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: none ? 2 : 4,
          borderStyle: none ? 'dashed' : 'solid',
          borderColor: none ? '#122F2938' : '#FFFFFFB8',
          backgroundColor: none ? 'transparent' : color,
        }}
      >
        {!none && (
          <Icon name={symbols[item.icon ?? ''] ?? 'compass'} size={height * 0.3} color="white" />
        )}
      </View>
    </View>
  );
}

// The reader's current look on a real piece of their map.
export function LookStage({
  avatar,
  world,
  title,
  detail,
  height,
}: {
  avatar: MascotKey;
  world: SerialWorld;
  title: string;
  detail: string;
  height: number;
}) {
  const { accent, paper, vivid } = useAppearance();
  const [width, measure] = useState(0);
  return (
    <View
      onLayout={(e) => measure(e.nativeEvent.layout.width)}
      style={{ height, borderRadius: 32, overflow: 'hidden', backgroundColor: paper }}
    >
      <WorldScene world={world} width={width} height={height} tall={width * 3} from={0.63} />
      <LinearGradient
        colors={[paper + '00', paper + 'F2']}
        locations={[0.45, 1]}
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
      />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 74, alignItems: 'center' }}>
        <Guide name={avatar} key={avatar} size={height * 0.5} interactive />
      </View>
      <View
        style={{
          position: 'absolute',
          left: 12,
          right: 12,
          bottom: 12,
          minHeight: 58,
          borderRadius: 22,
          paddingHorizontal: 16,
          paddingVertical: 9,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          backgroundColor: '#FFFFFF',
        }}
      >
        <View style={{ flexDirection: 'row' }}>
          {[accent, vivid?.value ?? accent + '66', paper].map((color, i) => (
            <View
              key={i}
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                marginLeft: i ? -9 : 0,
                borderWidth: 2,
                borderColor: 'white',
                backgroundColor: color,
                ...(i === 2 && {
                  outlineWidth: 1,
                  outlineColor: '#122F2922',
                  outlineStyle: 'solid',
                }),
              }}
            />
          ))}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: font.bodyBold, fontSize: 16, lineHeight: 21, color: ink }}>
            {title}
          </Text>
          <Text style={{ fontFamily: font.bodyLight, fontSize: 13, lineHeight: 18, color: sub }}>
            {detail}
          </Text>
        </View>
      </View>
    </View>
  );
}
