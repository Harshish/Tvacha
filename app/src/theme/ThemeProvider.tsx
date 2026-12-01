import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { useServices } from '@/services/ServicesProvider';

import { Palette } from './palette';
import { dark, light } from './tokens';

export const appearances = ['System', 'Light', 'Dark'] as const;
export type Appearance = (typeof appearances)[number];

const Preference = createContext<{ theme: Appearance; choose: (theme: Appearance) => void }>({
  theme: 'System',
  choose: () => {},
});
export const useThemePreference = () => useContext(Preference);

// Follows the device appearance unless the person picks Light or Dark; the choice is remembered on the device.
export function ThemeProvider({ children }: { children: ReactNode }) {
  const { preferences } = useServices();
  const system = useColorScheme();
  const [theme, setTheme] = useState<Appearance>('System');
  const changed = useRef(false);
  useEffect(() => {
    let mounted = true;
    void preferences.get('appearance').then(value => {
      if (mounted && !changed.current && (value === 'Light' || value === 'Dark')) setTheme(value);
    });
    return () => {
      mounted = false;
    };
  }, [preferences]);
  function choose(next: Appearance) {
    changed.current = true;
    setTheme(next);
    // Keep the choice for this session even when local storage is unavailable.
    void preferences.set('appearance', next);
  }
  const isDark = theme === 'Dark' || (theme === 'System' && system === 'dark');
  return (
    <Preference.Provider value={{ theme, choose }}>
      <Palette.Provider value={isDark ? dark : light}>{children}</Palette.Provider>
    </Preference.Provider>
  );
}
