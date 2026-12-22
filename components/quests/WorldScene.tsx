import React from 'react';
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { backdrop } from '../../lib/scenery';
import type { SerialWorld } from '../../lib/serials';
import { useAppearance } from './useAppearance';

const stops = [0, 0.12, 0.8, 1];

// The drawn ground of a world. `from` and `span` pick a strip of the full map (0 to 1), so
// a card can show the same place the reader walks through.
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
  const { paper } = useAppearance();
  const id = 'sky' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const total = (tall / Math.max(1, width)) * 100;
  const view = (height / Math.max(1, width)) * 100;
  const scene = React.useMemo(() => backdrop(world, total, paper), [world, total, paper]);
  if (width <= 0 || height <= 0) return null;
  return (
    <Svg
      accessible={false}
      pointerEvents="none"
      width={width}
      height={height}
      viewBox={`0 ${from * total} 100 ${view}`}
      preserveAspectRatio="none"
      style={{ position: 'absolute', top: 0, left: 0 }}
    >
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {scene.sky.map((color, i) => (
            <Stop
              key={i}
              offset={scene.sky.length === 4 ? stops[i] : i / (scene.sky.length - 1)}
              stopColor={color}
            />
          ))}
        </LinearGradient>
      </Defs>
      <Rect width={100} height={total} fill={`url(#${id})`} />
      <G strokeLinecap="round" strokeLinejoin="round">
        {scene.shapes.map((s, i) => (
          <Path
            key={i}
            d={s.d}
            fill={s.fill ?? 'none'}
            stroke={s.stroke}
            strokeWidth={s.width}
            opacity={s.opacity}
          />
        ))}
      </G>
    </Svg>
  );
});
