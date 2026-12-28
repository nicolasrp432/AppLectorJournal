import React from 'react';
import { Icon } from './Icon';

export const TABS = ['ruta', 'academia', 'ejercicios', 'libros', 'perfil'] as const;
export const TAB_LABELS = {
  ruta: 'Inicio',
  academia: 'Academia',
  ejercicios: 'Practicar',
  libros: 'Libros',
  perfil: 'Perfil',
};
type Route = (typeof TABS)[number];
const symbols = {
  ruta: 'tab-inicio',
  academia: 'tab-academia',
  ejercicios: 'tab-practicar',
  libros: 'tab-libros',
  perfil: 'tab-perfil',
} as const;

// Screens without a tab light up the one that leads to them.
const parents: Record<string, Route> = {
  tienda: 'perfil',
  progreso: 'perfil',
  historial: 'perfil',
  clasica: 'ruta',
};
export const tabOf = (route: string) => parents[route] ?? (route as Route);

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
  const symbol = symbols[name];
  return (
    <Icon
      name={selected ? symbol : `${symbol}-outline`}
      size={size}
      color={color}
      accessible={false}
    />
  );
}

export interface TabBarProps {
  state: { index: number; routes: { name: string }[] };
  navigation: { navigate: (name: string, params?: { vista: string }) => void };
  descriptors?: Record<string, unknown>;
  accentColor?: string;
}
