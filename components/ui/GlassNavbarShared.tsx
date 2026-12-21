import Svg, { Circle, Path } from 'react-native-svg';
import React from 'react';
import { Ionicons } from '@expo/vector-icons';

export const TABS = ['ruta', 'ejercicios', 'libros', 'progreso', 'perfil'] as const;
export const TAB_LABELS = {
  ruta: 'Inicio',
  ejercicios: 'Ejercicios',
  libros: 'Libros',
  progreso: 'Progreso',
  perfil: 'Perfil',
};
type Route = (typeof TABS)[number];
const symbols = {
  ruta: ['home-outline', 'home'],
  ejercicios: ['grid-outline', 'grid'],
  libros: ['book-outline', 'book'],
  progreso: ['bar-chart-outline', 'bar-chart'],
} as const;

export function TabIcon({
  name,
  color,
  size,
  selected,
}: {
  name: Route;
  color: string;
  size: number;
  selected: boolean;
}) {
  if (name === 'perfil')
    return (
      <Svg accessible={false} width={size} height={size} viewBox="0 0 24 24">
        <Circle
          cx={12}
          cy={6.4}
          r={3.7}
          stroke={color}
          strokeWidth={1.75}
          fill={selected ? color : 'none'}
        />
        <Path
          d="M3 11.5Q8 11 12 14Q16 11 21 11.5V20Q16 19.5 12 22Q8 19.5 3 20Z"
          fill={selected ? color : 'none'}
          stroke={color}
          strokeLinejoin="round"
          strokeWidth={1.7}
        />
        <Path d="M12 14V21" stroke={selected ? '#164638' : color} strokeWidth={1.4} />
      </Svg>
    );
  return (
    <Ionicons name={symbols[name][selected ? 1 : 0]} size={size} color={color} accessible={false} />
  );
}

export interface TabBarProps {
  state: { index: number; routes: { name: string }[] };
  navigation: { navigate: (name: string) => void };
  descriptors?: Record<string, unknown>;
  accentColor?: string;
}
