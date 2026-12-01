import { createContext, useContext } from 'react';
import { Platform } from 'react-native';

// Brand colours (refs/tokens.json).
export const colors = {
  'deep-indigo': '#234386',
  'cream-paper': '#fbf9f6',
  'pure-white': '#ffffff',
  'honey-gold': '#ffc400',
  'burnt-orange': '#ed7328',
} as const;

export type Theme = {
  dark: boolean;
  canvas: string;
  surface: string;
  ink: string;
  body: string;
  muted: string;
  line: string;
  onInk: string;
  accent: string;
  gold: string;
  fill: string;
  shadow: string;
};

export const light: Theme = {
  dark: false,
  canvas: Platform.OS === 'web' ? colors['pure-white'] : colors['cream-paper'],
  surface: colors['pure-white'],
  ink: colors['deep-indigo'],
  body: '#353e4e',
  muted: '#5d6878',
  line: '#e3e1dc',
  onInk: colors['pure-white'],
  accent: '#b4531a',
  gold: colors['honey-gold'],
  fill: 'rgba(35,67,134,0.07)',
  shadow: '0px 6px 24px rgba(20,32,60,0.065)',
};

export const dark: Theme = {
  dark: true,
  canvas: '#152235',
  surface: '#203248',
  ink: '#c7dcff',
  body: '#e1e6ec',
  muted: '#a9b5c4',
  line: '#33465b',
  onInk: '#152235',
  accent: '#f5a874',
  gold: '#f4c542',
  fill: 'rgba(199,220,255,0.1)',
  shadow: '0px 0px 0px rgba(0,0,0,0)',
};

export const Palette = createContext<Theme>(light);
export const usePalette = () => useContext(Palette);

// 4-pt spacing grid.
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { md: 12, lg: 16, card: 24, pill: 32 } as const;
export const contentWidth = 720;

// Handwritten headings once the font has loaded; system faces until then.
export const fonts = { Kalam: require('../assets/brand/fonts/kalam/Kalam-Regular.ttf') };
export const FontsLoaded = createContext(false);
