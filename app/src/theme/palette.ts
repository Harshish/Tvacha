import { createContext, useContext } from 'react';

import { light, type Theme } from './tokens';

export const Palette = createContext<Theme>(light);
export const usePalette = () => useContext(Palette);
