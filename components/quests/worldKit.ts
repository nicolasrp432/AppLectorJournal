import type { ImageSourcePropType } from 'react-native';
import type { MascotKey } from '../ui/MascotChar';
import type { ExtraWorld } from '../../lib/worlds';
import type { Icon } from './ui';

export type MapWorld = 1 | ExtraWorld;
export type WorldStep = {
  title: string;
  short: string;
  guide: MascotKey;
  icon: Icon;
  skill: string;
  goal: string;
  minutes: number;
  exercise?: string;
};
export type WorldProps = { step: number; onSuccess: () => void; paused?: boolean };
type Theme = {
  title: string;
  badge: string;
  color: string;
  art: ImageSourcePropType;
  icon: Icon;
  story: string;
  focus: string;
};
export const worldThemes: Record<MapWorld, Theme> = {
  1: {
    title: 'El despertar',
    badge: 'Insignia del Faro',
    color: '#123E34',
    art: require('../../assets/quests/coast.jpg'),
    icon: 'boat-outline',
    story: 'La caja del faro',
    focus: 'Primeros pasos',
  },
  2: {
    title: 'El ritmo',
    badge: 'Billete de cobre',
    color: '#953D17',
    art: require('../../assets/quests/world2.jpg'),
    icon: 'train-outline',
    story: 'El tren de las voces',
    focus: 'Fluidez y comprensión',
  },
  3: {
    title: 'La concentración',
    badge: 'Hoja de jade',
    color: '#106052',
    art: require('../../assets/quests/world3.jpg'),
    icon: 'leaf-outline',
    story: 'La señal del bosque',
    focus: 'Atención selectiva',
  },
  4: {
    title: 'Las conexiones',
    badge: 'Llave de tinta',
    color: '#704585',
    art: require('../../assets/quests/world4.jpg'),
    icon: 'key-outline',
    story: 'La biblioteca del puente',
    focus: 'Asociación y memoria',
  },
  6: {
    title: 'El dominio',
    badge: 'Estrella polar',
    color: '#293E72',
    art: require('../../assets/quests/world6.jpg'),
    icon: 'telescope-outline',
    story: 'La noche del relevo',
    focus: 'Lectura crítica',
  },
};
