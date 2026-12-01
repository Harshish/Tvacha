import { createContext, useContext } from 'react';
import { Platform } from 'react-native';

export const serif = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia, serif',
});
export const displayFamily = 'Tiro Devanagari Sanskrit';
export const journalFamily = 'Kalam';

// Bundled brand faces, for `useFonts`.
export const brandFonts = {
  [displayFamily]: require('../../assets/brand/fonts/TiroDevanagariSanskrit-Regular.ttf'),
  [journalFamily]: require('../../assets/brand/fonts/kalam/Kalam-Regular.ttf'),
};

// True once the brand faces have loaded; until then text falls back to system faces.
export const BrandFontsLoaded = createContext(false);

export const useDisplayFace = () => (useContext(BrandFontsLoaded) ? displayFamily : serif);

const handwriting = { fontFamily: journalFamily, fontWeight: '400', letterSpacing: 0 } as const;
export const useHandwriting = () => (useContext(BrandFontsLoaded) ? handwriting : undefined);
