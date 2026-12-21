import type { RewardItem } from '../types/rewards';
import { REWARDS } from './rewards';

// Each pair has one inventory ID and one XP price. The individual shade is
// the existing theme_color preference, never a second entitlement.
type Tone = { title: string; value: string; accent: string; tint: string; foreground: string };
const dark = '#0B241E';
export const vividThemes: Readonly<Record<string, Tone>> = {
  'theme-green': {
    title: 'Lima',
    value: '#D7FF3F',
    accent: '#335716',
    tint: '#EEF9CE',
    foreground: dark,
  },
  'theme-lagoon': {
    title: 'Turquesa',
    value: '#13E7D5',
    accent: '#00615D',
    tint: '#D8F8F3',
    foreground: dark,
  },
  'theme-berry': {
    title: 'Sandía',
    value: '#FF687F',
    accent: '#91223C',
    tint: '#FFE3E7',
    foreground: dark,
  },
  'theme-indigo': {
    title: 'Ultramar',
    value: '#4037DE',
    accent: '#342CA8',
    tint: '#E7E6FF',
    foreground: '#FFFFFF',
  },
  'theme-blue': {
    title: 'Cobalto',
    value: '#1251F3',
    accent: '#1444AC',
    tint: '#E2ECFF',
    foreground: '#FFFFFF',
  },
  'theme-amber': {
    title: 'Solar',
    value: '#FFD224',
    accent: '#79430A',
    tint: '#FFF3BF',
    foreground: dark,
  },
  'theme-sunset': {
    title: 'Mandarina',
    value: '#FF8335',
    accent: '#943910',
    tint: '#FFE6D3',
    foreground: dark,
  },
  'theme-violet': {
    title: 'Amatista',
    value: '#762DEC',
    accent: '#5B239A',
    tint: '#EFE4FF',
    foreground: '#FFFFFF',
  },
  'theme-rose': {
    title: 'Fucsia',
    value: '#C50870',
    accent: '#981452',
    tint: '#FFE0F0',
    foreground: '#FFFFFF',
  },
  'theme-mint': {
    title: 'Jade',
    value: '#3DF498',
    accent: '#046044',
    tint: '#D6FBE9',
    foreground: dark,
  },
  'theme-night': {
    title: 'Aurora',
    value: '#89C6FF',
    accent: '#253C80',
    tint: '#E1EDFF',
    foreground: dark,
  },
};
export function vividChoice(base: RewardItem) {
  const shade = vividThemes[base.id];
  if (base.type !== 'theme' || !shade) return base;
  return { ...base, title: shade.title, value: shade.value, desc: 'Incluido con ' + base.title };
}
export function equippedTone(id: string, color?: string) {
  const shade = vividThemes[id];
  return shade && shade.value === color?.toUpperCase() ? shade : undefined;
}
export const vividChoices = REWARDS.filter((r) => r.type === 'theme' && vividThemes[r.id])
  .map(vividChoice)
  .sort(
    (a, b) => Number(b.id === 'theme-green') - Number(a.id === 'theme-green') || a.cost - b.cost,
  );
