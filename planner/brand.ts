import { createContext, useContext } from 'react';
import { Platform } from 'react-native';

// Native subset of refs/tokens.json; App.test.tsx checks the shared values.
export const colors = {
  'deep-indigo': '#234386', 'cream-paper': '#fbf9f6', 'pure-white': '#ffffff', 'honey-gold': '#ffc400',
  'burnt-orange': '#ed7328', 'mint-sage': '#a2d3a6', 'sky-blue': '#6aa8dc', 'warm-sand': '#d2b68c',
} as const;

// Hex to rgba.
export const tint = (hex: string, alpha: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
};

type Tokens = {
  canvas: string; surface: string; ink: string; body: string; muted: string; border: string; line: string; onInk: string; dark: boolean;
  accent: string; accentText: string; gold: string; sage: string; sky: string; sand: string; wash: number; paper: string; scrim: string;
  shadow: string; lift: string; fill: string; band: string; deep: string;
};
export const light: Tokens = {
  canvas: Platform.OS === 'web' ? colors['pure-white'] : colors['cream-paper'], surface: colors['pure-white'], ink: colors['deep-indigo'],
  body: '#353e4e', muted: '#5d6878', border: '#8694ac', line: '#e3e1dc', onInk: colors['pure-white'], dark: false,
  accent: colors['burnt-orange'], accentText: '#b4531a', gold: colors['honey-gold'], sage: colors['mint-sage'], sky: colors['sky-blue'], sand: colors['warm-sand'],
  wash: 0.32, paper: colors['cream-paper'], scrim: 'rgba(20,32,60,0.45)',
  shadow: '0px 6px 24px rgba(20,32,60,0.065)', lift: '0px 24px 60px rgba(20,32,60,0.16)',
  fill: 'rgba(35,67,134,0.07)', band: colors['burnt-orange'], deep: colors['deep-indigo'],
};
export const dark: Tokens = {
  canvas: '#152235', surface: '#203248', ink: '#c7dcff',
  body: '#e1e6ec', muted: '#a9b5c4', border: '#8093ac', line: '#33465b', onInk: '#152235', dark: true,
  accent: '#f08a4b', accentText: '#f5a874', gold: '#f4c542', sage: '#8cc596', sky: '#7fb5e3', sand: '#cdb38c',
  wash: 0.2, paper: '#1a2a3f', scrim: 'rgba(4,10,20,0.6)',
  shadow: '0px 0px 0px rgba(0,0,0,0)', lift: '0px 24px 60px rgba(0,0,0,0.45)',
  fill: 'rgba(199,220,255,0.1)', band: '#b4531a', deep: '#0e1828',
};
export type Theme = Tokens;
export const Palette = createContext<Theme>(light);
export const usePalette = () => useContext(Palette);

// 4-pt spacing grid.
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 8, md: 12, lg: 16, card: 24, pill: 32 } as const;

export const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });
export const displayFamily = 'Tiro Devanagari Sanskrit';
export const BrandFontsLoaded = createContext(false);
export const useDisplayFace = () => useContext(BrandFontsLoaded) ? displayFamily : serif;
export const journalFamily = 'Kalam';
const handwriting = { fontFamily: journalFamily, fontWeight: '400', letterSpacing: 0 } as const;
export const useHandwriting = () => useContext(BrandFontsLoaded) ? handwriting : undefined;
