import { createContext } from 'react';
import { Platform } from 'react-native';

// Native subset of refs/tokens.json; App.test.tsx checks the shared values.
export const colors = {
  'deep-indigo': '#234386', 'cream-paper': '#fbf9f6', 'pure-white': '#ffffff', 'honey-gold': '#ffc400',
  'burnt-orange': '#ed7328', 'mint-sage': '#a2d3a6', 'sky-blue': '#6aa8dc', 'warm-sand': '#d2b68c',
} as const;
export const midnight = '#19293f'; // Botanical plates, never form surfaces.
export const navy = colors['deep-indigo'];
export const paper = colors['cream-paper'];
export const white = colors['pure-white'];
export const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });
export const displayFamily = 'Tiro Devanagari Sanskrit';
export const DisplayFace = createContext(serif);
