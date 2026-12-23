import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';

// LectorApp's own icon family: one 1.8 line with round ends and a single tinted piece.
// It keeps the names the screens already use. A name that has no drawing yet falls back
// to the font, so an icon can never disappear.
type Drawing = [line: string, tint?: string, solid?: true];
const dot = (x: number, y: number, r = 0.4) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const ring = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

const lock = 'M8 10.500V8a4 4 0 0 1 8 0v2.500M7.5 10.500h9a1.5 1.5 0 0 1 1.5 1.500v6a1.5 1.5 0 0 1-1.5 1.500h-9A1.5 1.5 0 0 1 6 18v-6a1.5 1.5 0 0 1 1.5-1.500Z';
const book = 'M12 7.200C10 5.7 7.4 5.3 4 5.600v12.200c3.4-.3 6 .1 8 1.6 2-1.5 4.6-1.9 8-1.600V5.600c-3.4-.3-6 .1-8 1.600ZM12 7.200v12.2';
const bubble = 'M6.5 5h11A2.5 2.5 0 0 1 20 7.500v6a2.5 2.5 0 0 1-2.5 2.500H12l-4.5 3.500V16h-1A2.5 2.5 0 0 1 4 13.500v-6A2.5 2.5 0 0 1 6.5 5Z';
const eye = 'M2.8 12S6.2 6 12 6s9.2 6 9.2 6-3.4 6-9.2 6-9.2-6-9.2-6Z';
const square = 'M7 4.500h10A2.5 2.5 0 0 1 19.5 7v10a2.5 2.5 0 0 1-2.5 2.500H7A2.5 2.5 0 0 1 4.5 17V7A2.5 2.5 0 0 1 7 4.500Z';
const star = 'm12 3.8 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8Z';
const flame = 'M12.5 3c.6 3.2 5.5 5.3 5.5 10.300a6 6 0 0 1-12 0c0-2 .9-3.5 2.2-4.8.3 1.3.9 2 1.7 2.400C9.7 8 10.3 5 12.5 3Z';
const bookmark = 'M8 4.500h8a1.5 1.5 0 0 1 1.5 1.500v13.500L12 15.700l-5.5 3.800V6A1.5 1.5 0 0 1 8 4.500Z';
const heart = 'M12 19.300S4 14.8 4 9.300A4.3 4.3 0 0 1 12 7.200a4.3 4.3 0 0 1 8 2.100c0 5.5-8 10-8 10Z';
const spark = 'M11 4c.8 4.3 2.3 5.8 6.6 6.600C13.3 11.4 11.8 12.9 11 17.200c-.8-4.3-2.3-5.8-6.6-6.600C8.7 9.8 10.2 8.3 11 4Z';
const cloud = 'M7.3 18a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.6 1.200A3.5 3.5 0 0 1 17 18Z';
const bolt = 'M13 3.5 5.5 13.300H11l-1 7.2 7.5-9.800H12Z';
const clock = ring(12, 12, 8);
const gift = 'M5 11v7a1.5 1.5 0 0 0 1.5 1.500h11A1.5 1.5 0 0 0 19 18v-7M4 7.700h16V11H4ZM12 7.700v11.800M12 7.700C9 7.7 7.5 6.5 8 5s3-1 4 2.700C13 4 15.5 3.5 16 5s-1 2.7-4 2.700Z';
const cup = 'M7.5 4.500h9V10a4.5 4.5 0 0 1-9 0ZM7.5 6H4.300c0 3 1 4.7 3.5 5M16.5 6h3.200c0 3-1 4.7-3.5 5M12 14.500v3M8.5 19.500c0-1.3 1.2-2 3.5-2s3.5.7 3.5 2Z';
const medal = `${ring(12, 9, 5)}M9 13.2 7.5 20l4.5-2.3 4.5 2.3-1.5-6.8`;
const map = 'M9 5 4 7v12l5-2 6 2 5-2V5l-5 2ZM9 5v12M15 7v12';
const cards = 'M8.5 8h9A1.5 1.5 0 0 1 19 9.500v8a1.5 1.5 0 0 1-1.5 1.500h-9A1.5 1.5 0 0 1 7 17.500v-8A1.5 1.5 0 0 1 8.5 8ZM8 5h10M10 2.700h6';
const bulb = 'M9.3 16.300c0-1.8-.4-2.5-1.2-3.300a5.5 5.5 0 1 1 7.8 0c-.8.8-1.2 1.5-1.2 3.300ZM10 19.500h4';
const target = `${ring(12, 12, 7)}M12 3v3.500M12 17.500V21M3 12h3.500M17.5 12H21`;
const grid = 'M5.5 4.500H9a1 1 0 0 1 1 1V9a1 1 0 0 1-1 1H5.500a1 1 0 0 1-1-1V5.500a1 1 0 0 1 1-1ZM15 4.500h3.500a1 1 0 0 1 1 1V9a1 1 0 0 1-1 1H15a1 1 0 0 1-1-1V5.500a1 1 0 0 1 1-1ZM5.5 14H9a1 1 0 0 1 1 1v3.500a1 1 0 0 1-1 1H5.500a1 1 0 0 1-1-1V15a1 1 0 0 1 1-1ZM15 14h3.500a1 1 0 0 1 1 1v3.500a1 1 0 0 1-1 1H15a1 1 0 0 1-1-1V15a1 1 0 0 1 1-1Z';
const person = `${ring(12, 8, 3.7)}M4.8 19.800c.7-3.8 3.5-5.6 7.2-5.600s6.5 1.8 7.2 5.6`;
const gauge = 'M5 17.500a8.5 8.5 0 1 1 14 0M12 13.500l3.5-4.5';
const calendar = 'M6.5 6h11A1.5 1.5 0 0 1 19 7.500V18a1.5 1.5 0 0 1-1.5 1.500h-11A1.5 1.5 0 0 1 5 18V7.500A1.5 1.5 0 0 1 6.5 6ZM5 10.300h14M8.7 3.800V7M15.3 3.800V7';
const home = 'M4 11.3 10.7 5.400a2 2 0 0 1 2.6 0L20 11.300M6 9.700v7.800A1.8 1.8 0 0 0 7.8 19.300h8.400a1.8 1.8 0 0 0 1.8-1.800V9.7';
const film = 'M6.5 5.500h11a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM10.3 9.200v5.600l4.6-2.800Z';

export const drawings: Record<string, Drawing> = {
  // The five destinations. They have no counterpart in the font.
  'tab-inicio': [home, 'M12 8.2 7.8 12v5.500h8.400V12Z'],
  'tab-academia': [film, 'M10.3 9.200v5.600l4.6-2.800Z'],
  'tab-practicar': [`M12 4.300a7.7 7.7 0 1 0 7.7 7.700M12 8.600a3.4 3.4 0 1 0 3.4 3.400M12 12l6.8-6.800M15.7 4.700v3.600h3.6`, ring(12, 12, 3.4)],
  'tab-libros': [book, 'M12 7.200c2-1.5 4.6-1.9 8-1.600v12.200c-3.4-.3-6 .1-8 1.600Z'],
  'tab-perfil': [person, ring(12, 8, 3.7)],
  'home': [home, 'M12 8.2 7.8 12v5.500h8.400V12Z'],
  'arrow-back': ['M19 12H5M11 6l-6 6 6 6'],
  'arrow-forward': ['M5 12h14M13 6l6 6-6 6'],
  'arrow-up': ['M12 19V5M6 11l6-6 6 6'],
  'arrow-forward-circle': [`${clock}M8.5 12h7M12.5 9l3 3-3 3`],
  'chevron-forward': ['m9.5 6 6 6-6 6'],
  'chevron-back': ['m14.5 6-6 6 6 6'],
  'chevron-down': ['m6 9.5 6 6 6-6'],
  'chevron-up': ['m6 14.5 6-6 6 6'],
  'checkmark': ['m5.5 12.5 4.2 4.2 8.8-9.4'],
  'checkmark-circle': [`${clock}M8.3 12.200l2.5 2.5 5-5.3`, clock],
  'checkbox': [`${square}M8.3 12.200l2.5 2.5 5-5.3`, square],
  'close': ['m6.5 6.5 11 11M17.5 6.500l-11 11'],
  'close-circle': [`${clock}M9.3 9.300l5.4 5.400M14.7 9.300l-5.4 5.4`, clock],
  'add': ['M12 5.500v13M5.5 12h13'],
  'add-circle': [`${clock}M12 8.500v7M8.5 12h7`, clock],
  'remove': ['M5.5 12h13'],
  'refresh': ['M18.7 9.500A7.3 7.3 0 1 0 19.3 12M19.2 4.800v5h-5'],
  'play': ['', 'M8.5 5.400v13.200a.8.8 0 0 0 1.2.7l10.4-6.600a.8.8 0 0 0 0-1.400L9.7 4.700a.8.8 0 0 0-1.2.7Z', true],
  'pause': ['', 'M8 5h1.500a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM14.5 5H16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-1.500a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z', true],
  'play-circle': [`${clock}M10.3 8.900v6.200l5-3.100Z`, clock],
  'lock-closed': [lock, 'M7.5 10.500h9a1.5 1.5 0 0 1 1.5 1.500v6a1.5 1.5 0 0 1-1.5 1.500h-9A1.5 1.5 0 0 1 6 18v-6a1.5 1.5 0 0 1 1.5-1.500Z'],
  'bookmark': [bookmark, bookmark, true],
  'star': [star, star, true],
  'flame': [flame, flame, true],
  'heart': [heart, heart, true],
  'flash': [bolt, bolt, true],
  'sparkles': [`${spark}M18.3 15c.4 2 1 2.7 3 3-2 .4-2.6 1-3 3-.3-2-1-2.6-3-3 2-.3 2.7-1 3-3Z`, spark],
  'time': [`${clock}M12 7.500V12l3 2`, clock],
  'timer': [`${ring(12, 13, 7)}M12 9.500V13l2.2 1.500M10 3.500h4`, ring(12, 13, 7)],
  'stopwatch': [`${ring(12, 13, 7)}M12 9.500V13l2.2 1.500M10 3.500h4M18 6.500l1.3 1.3`, ring(12, 13, 7)],
  'eye': [`${eye}${ring(12, 12, 2.6)}`, ring(12, 12, 2.6)],
  'eye-off': [`${eye}M4.5 4.500l15 15`],
  'map': [map, 'M9 5l6 2v12l-6-2Z'],
  'book': [book, 'M12 7.200c2-1.5 4.6-1.9 8-1.600v12.200c-3.4-.3-6 .1-8 1.600Z'],
  'reader': [`${square}M8.5 9h7M8.5 12.300h7M8.5 15.600h4`, square],
  'document-text': ['M7.5 3.800h6L18 8.300v10.400a1.5 1.5 0 0 1-1.5 1.500h-9A1.5 1.5 0 0 1 6 18.700V5.300a1.5 1.5 0 0 1 1.5-1.500ZM13.5 3.800v4.500H18M9 12.500h6M9 16h4', 'M13.5 3.800v4.500H18Z'],
  'library': ['M5 4.500h3.500v15H5ZM8.5 7H12v12.500H8.500ZM13.7 7.200l3.3-1 3.5 12.3-3.3 1Z', 'M5 4.500h3.500v15H5Z'],
  'albums': [cards, 'M8.5 8h9A1.5 1.5 0 0 1 19 9.500v8a1.5 1.5 0 0 1-1.5 1.500h-9A1.5 1.5 0 0 1 7 17.500v-8A1.5 1.5 0 0 1 8.5 8Z'],
  'layers': ['m12 4 8 4.2-8 4.2-8-4.200ZM4.5 12.2 12 16l7.5-3.800M4.5 16 12 19.8 19.5 16', 'm12 4 8 4.2-8 4.2-8-4.200Z'],
  'grid': [grid, 'M15 14h3.500a1 1 0 0 1 1 1v3.500a1 1 0 0 1-1 1H15a1 1 0 0 1-1-1V15a1 1 0 0 1 1-1Z'],
  'bulb': [bulb, 'M9.3 16.300c0-1.8-.4-2.5-1.2-3.300a5.5 5.5 0 1 1 7.8 0c-.8.8-1.2 1.5-1.2 3.300Z'],
  'help-circle': [`${clock}M9.8 9.800a2.3 2.3 0 1 1 3.3 2.200c-.8.4-1.1.9-1.1 1.6${dot(12, 16.3)}`, clock],
  'alert-circle': [`${clock}M12 8v4.7${dot(12, 15.8)}`, clock],
  'information-circle': [`${clock}M12 11.300V16${dot(12, 8.3)}`, clock],
  'happy': [`${clock}M8.5 13.500c1.7 2.7 5.3 2.7 7 0${dot(9.2, 10)}${dot(14.8, 10)}`, clock],
  'ribbon': [medal, ring(12, 9, 5)],
  'trophy': [cup, 'M7.5 4.500h9V10a4.5 4.5 0 0 1-9 0Z'],
  'gift': [gift, 'M4 7.700h16V11H4Z'],
  'trash': ['M5 7h14M9.5 7V4.800h5V7M7 7l.7 11.200a1.5 1.5 0 0 0 1.5 1.300h5.600a1.5 1.5 0 0 0 1.5-1.300L17 7M10.3 10.500v5.500M13.7 10.500v5.5', 'M7 7l.7 11.200a1.5 1.5 0 0 0 1.5 1.300h5.600a1.5 1.5 0 0 0 1.5-1.300L17 7Z'],
  'people': [`${ring(9, 8.5, 3)}M3.5 18.500c.5-3.2 2.6-4.7 5.5-4.700s5 1.5 5.5 4.700M15.5 5.800a3 3 0 0 1 0 5.500M17.5 14.200c1.7.7 2.7 2.1 3 4.3`, ring(9, 8.5, 3)],
  'person': [person, ring(12, 8, 3.7)],
  'person-circle': [`${clock}${ring(12, 10, 2.6)}M7 17.800c.9-2 2.6-3 5-3s4.1 1 5 3`, clock],
  'person-add': [`${ring(10, 8.5, 3.3)}M3.5 19c.6-3.4 3-5 6.5-5 1.3 0 2.5.2 3.5.7M17.5 13.500v6M14.5 16.500h6`, ring(10, 8.5, 3.3)],
  'locate': [target, ring(12, 12, 2.5)],
  'chatbubbles': [`M5.5 4.500h8A1.5 1.5 0 0 1 15 6v5a1.5 1.5 0 0 1-1.5 1.500H9L5.5 15v-2.500A1.5 1.5 0 0 1 4 11V6a1.5 1.5 0 0 1 1.5-1.500ZM18 9.500a1.5 1.5 0 0 1 2 1.500v4a1.5 1.5 0 0 1-1.5 1.500V19L15 16.500h-3.5`, 'M5.5 4.500h8A1.5 1.5 0 0 1 15 6v5a1.5 1.5 0 0 1-1.5 1.500H9L5.5 15v-2.500A1.5 1.5 0 0 1 4 11V6a1.5 1.5 0 0 1 1.5-1.500Z'],
  'chatbubble-ellipses': [`${bubble}${dot(8.5, 10.5, 0.5)}${dot(12, 10.5, 0.5)}${dot(15.5, 10.5, 0.5)}`, bubble],
  'swap-horizontal': ['M5 8.500h13M14.5 5 18 8.5 14.5 12M19 15.500H6M9.5 12 6 15.5 9.5 19'],
  'options': ['M4.5 7.500h8M17 7.500h2.500M4.5 16.500H7M11.5 16.500h8M14.8 5.200v4.600M9.2 14.200v4.6'],
  'search': [`${ring(10.7, 10.7, 6)}M15.3 15.300l4.5 4.5`, ring(10.7, 10.7, 6)],
  'open': ['M10 5.500H7A1.5 1.5 0 0 0 5.5 7v10A1.5 1.5 0 0 0 7 18.500h10a1.5 1.5 0 0 0 1.5-1.500v-3M13.5 5h5.500v5.500M19 5l-7.5 7.5'],
  'download': ['M12 4.500v10M8 11l4 4 4-4M5 19.500h14'],
  'image': [`${square}M5 16.500l4.5-4.5 3 3 2.5-2.2 4 3.7${dot(15, 9, 1.1)}`, 'M5 16.500l4.5-4.5 3 3 2.5-2.2 4 3.700V17a2.5 2.5 0 0 1-2.5 2.500H7A2.5 2.5 0 0 1 4.5 17Z'],
  'compass': [`${clock}M15 9l-1.8 4.200L9 15l1.8-4.200Z`, 'M15 9l-1.8 4.200L9 15l1.8-4.200Z'],
  'speedometer': [gauge],
  'calendar': [calendar, 'M6.5 6h11A1.5 1.5 0 0 1 19 7.500v2.800H5V7.500A1.5 1.5 0 0 1 6.5 6Z'],
  'today': [`${calendar}M9 14.700l2 2 4-4`, 'M6.5 6h11A1.5 1.5 0 0 1 19 7.500v2.800H5V7.500A1.5 1.5 0 0 1 6.5 6Z'],
  'list': [`M9 6.500h11M9 12h11M9 17.500h11${dot(4.8, 6.5, 0.5)}${dot(4.8, 12, 0.5)}${dot(4.8, 17.5, 0.5)}`],
  'reorder-three': ['M4.5 7.500h15M4.5 12h15M4.5 16.500h9'],
  'bar-chart': ['M6 19v-5M12 19V5M18 19V9.5', 'M10.5 5h3v14h-3Z'],
  'stats-chart': ['M6 19v-5M12 19V5M18 19V9.5', 'M10.5 5h3v14h-3Z'],
  'trending-up': ['m4 16.5 5.5-5.5 3.5 3.5 7-7.500M15 7h5v5'],
  'pencil': ['m5 19 .9-3.900L16.5 4.500l3 3L8.9 18.100ZM14.2 6.800l3 3', 'm5 19 .9-3.900L16.5 4.500l3 3L8.9 18.100Z'],
  'create': ['m9 15 .6-2.8 8-8 2.2 2.2-8 8ZM11 5.500H7A1.5 1.5 0 0 0 5.5 7v10A1.5 1.5 0 0 0 7 18.500h10a1.5 1.5 0 0 0 1.5-1.500v-4'],
  'shapes': [`${ring(8, 16, 3.7)}M13.5 13h6v6.500h-6ZM12.5 4l4 6.500h-8Z`, 'M12.5 4l4 6.500h-8Z'],
  'mic': ['M12 4a2.7 2.7 0 0 1 2.7 2.700v4.600a2.7 2.7 0 0 1-5.4 0V6.700A2.7 2.7 0 0 1 12 4ZM6 11.500a6 6 0 0 0 12 0M12 17.500V20.5', 'M12 4a2.7 2.7 0 0 1 2.7 2.700v4.600a2.7 2.7 0 0 1-5.4 0V6.700A2.7 2.7 0 0 1 12 4Z'],
  'volume-mute': ['M4.5 9.700v4.600h3.300l4.7 4V5.700l-4.7 4ZM16 9.800l4.400 4.400M20.400 9.800L16 14.200', 'M4.5 9.700v4.600h3.300l4.7 4V5.700l-4.7 4Z'],
  'volume-high': ['M4.5 9.700v4.600h3.300l4.7 4V5.700l-4.7 4ZM15.5 9.300a4 4 0 0 1 0 5.400M18 6.800a7.5 7.5 0 0 1 0 10.4', 'M4.5 9.700v4.600h3.300l4.7 4V5.700l-4.7 4Z'],
  'notifications': ['M6 16.500c1.3-1.3 1.5-3 1.5-6a4.5 4.5 0 0 1 9 0c0 3 .2 4.7 1.5 6ZM10.3 19.300a2 2 0 0 0 3.4 0', 'M6 16.500c1.3-1.3 1.5-3 1.5-6a4.5 4.5 0 0 1 9 0c0 3 .2 4.7 1.5 6Z'],
  'mail': ['M6 6h12a1.5 1.5 0 0 1 1.5 1.500v9A1.5 1.5 0 0 1 18 18H6a1.5 1.5 0 0 1-1.5-1.500v-9A1.5 1.5 0 0 1 6 6ZM5 7.500l7 5.5 7-5.5'],
  'cloud': [cloud, cloud],
  'cloud-offline': [`${cloud}M5 5l14.5 14.5`],
  'color-palette': [`M12 4a8 8 0 1 0 0 16c1.5 0 2-1 1.6-2.2-.5-1.5.4-2.5 1.9-2.500H17a3 3 0 0 0 3-3C20 7.5 16.5 4 12 4Z${dot(8, 11, 0.6)}${dot(11, 7.7, 0.6)}${dot(15.2, 8.7, 0.6)}`, 'M12 4a8 8 0 1 0 0 16c1.5 0 2-1 1.6-2.2-.5-1.5.4-2.5 1.9-2.500H17a3 3 0 0 0 3-3C20 7.5 16.5 4 12 4Z'],
  'expand': ['M9 4.500H4.500V9M15 4.500h4.500V9M9 19.500H4.500V15M15 19.500h4.500V15'],
  'contract': ['M4.5 9H9V4.500M19.5 9H15V4.500M4.5 15H9v4.500M19.5 15H15v4.5'],
  'school': ['m12 5 9 4.2-9 4.3-9-4.300ZM7 11.500V16c2.8 2.3 7.2 2.3 10 0v-4.500M21 9.200V14', 'm12 5 9 4.2-9 4.3-9-4.300Z'],
  'link': ['M10 14a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1 1M14 10a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1-1'],
  'storefront': ['M5 10.500V18a1.5 1.5 0 0 0 1.5 1.500h11A1.5 1.5 0 0 0 19 18v-7.500M4 9.5 5.7 5h12.600L20 9.500a2.7 2.7 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0 2.7 2.7 0 0 1-5.3 0ZM9.5 19.500v-5h5v5', 'M4 9.5 5.7 5h12.600L20 9.500Z'],
  'text': ['M5 7.500V5h14v2.500M12 5v14M9.5 19h5'],
  'arrow-undo': ['M9 6 4.5 10.5 9 15M4.5 10.500H15a4.5 4.5 0 0 1 0 9h-4'],
  'log-in': ['M13 5h4.500A1.5 1.5 0 0 1 19 6.500v11a1.5 1.5 0 0 1-1.5 1.500H13M4.5 12H14M10.5 8.5 14 12l-3.5 3.5'],
  'log-out': ['M11 5H6.500A1.5 1.5 0 0 0 5 6.500v11A1.5 1.5 0 0 0 6.5 19H11M10 12h9.500M16 8.500l3.5 3.5-3.5 3.5'],
  'captions': ['M6.5 6h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM7.5 14.500h5M15 14.500h1.500M7.5 11h2M12 11h4.5', 'M6.5 6h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z'],
};

type Base = React.ComponentProps<typeof Ionicons>;
export type IconName = Base['name'];
type Tab = 'tab-inicio' | 'tab-academia' | 'tab-practicar' | 'tab-libros' | 'tab-perfil' | 'captions';
type OwnName = Tab | `${Tab}-outline`;
type Props = Omit<Base, 'name'> & { name: IconName | OwnName };

export function Icon({ name, size = 24, color = '#122F29', style, ...rest }: Props) {
  const outline = String(name).endsWith('-outline');
  const drawing = drawings[String(name).replace(/-outline$/, '')];
  if (!drawing)
    return <Ionicons name={name as IconName} size={size} color={color} style={style} {...rest} />;
  const [line, tint, solid] = drawing;
  const paint = color as string;
  return (
    <Svg
      accessible={false}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      style={style as React.ComponentProps<typeof Svg>['style']}
    >
      {tint && (!outline || !line) && <Path d={tint} fill={paint} fillOpacity={solid ? 1 : 0.24} />}
      {!!line && (
        <Path
          d={line}
          fill="none"
          stroke={paint}
          strokeWidth={size < 17 ? 2.1 : 1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </Svg>
  );
}
