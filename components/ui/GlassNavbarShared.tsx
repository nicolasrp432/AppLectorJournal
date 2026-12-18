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
  perfil: ['person-circle-outline', 'person-circle'],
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
