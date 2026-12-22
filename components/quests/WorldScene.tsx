import React from 'react';
import { Image, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { SerialWorld } from '../../lib/serials';

const plates = {
  1: require('../../assets/quests/harbor.jpg'),
  2: require('../../assets/quests/atlas2.jpg'),
  3: require('../../assets/quests/atlas3.jpg'),
  4: require('../../assets/quests/atlas4.jpg'),
  5: require('../../assets/quests/atlas5.jpg'),
  6: require('../../assets/quests/atlas6.jpg'),
};

// The illustrated ground of a world. `from` picks a strip of the full map (0 to 1), so a
// card can show the same place the reader walks through.
export const WorldScene = React.memo(function WorldScene({
  world,
  width,
  height,
  tall = height,
  from = 0,
}: {
  world: SerialWorld;
  width: number;
  height: number;
  tall?: number;
  from?: number;
}) {
  if (width <= 0 || height <= 0) return null;
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, width, height, overflow: 'hidden' }}
    >
      <Image
        accessible={false}
        source={plates[world]}
        resizeMode="stretch"
        style={{ position: 'absolute', top: -from * tall, left: 0, width, height: tall }}
      />
    </View>
  );
});

// Melts the top and bottom of a map window into the page around it.
export function SceneEdges({ paper }: { paper: string }) {
  return (
    <>
      {[true, false].map((top) => (
        <LinearGradient
          key={String(top)}
          pointerEvents="none"
          colors={top ? [paper, paper + '00'] : [paper + '00', paper]}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            height: 22,
            [top ? 'top' : 'bottom']: 0,
          }}
        />
      ))}
    </>
  );
}
