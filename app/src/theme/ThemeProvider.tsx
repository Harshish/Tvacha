import storage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { storagePrefix } from '@/brand/identity';

import { Palette } from './palette';
import { dark, light } from './tokens';

const appearanceKey = `${storagePrefix}.appearance`;

export const appearances = ['System', 'Light', 'Dark'] as const;
export type Appearance = (typeof appearances)[number];

const Preference = createContext<{ theme: Appearance; choose: (theme: Appearance) => void }>({
  theme: 'System',
  choose: () => {},
});
export const useThemePreference = () => useContext(Preference);

// Follows the device appearance unless the person picks Light or Dark; the choice is remembered on the device.
export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [theme, setTheme] = useState<Appearance>('System');
  const changed = useRef(false);
  useEffect(() => {
    let mounted = true;
    void storage
      .getItem(appearanceKey)
      .catch(() => null)
      .then(value => {
        if (mounted && !changed.current && (value === 'Light' || value === 'Dark')) setTheme(value);
      });
    return () => {
      mounted = false;
    };
  }, []);
  function choose(next: Appearance) {
    changed.current = true;
    setTheme(next);
    // Keep the choice for this session even when local storage is unavailable.
    void storage.setItem(appearanceKey, next).catch(() => {});
  }
  const isDark = theme === 'Dark' || (theme === 'System' && system === 'dark');
  return (
    <Preference.Provider value={{ theme, choose }}>
      <Palette.Provider value={isDark ? dark : light}>{children}</Palette.Provider>
    </Preference.Provider>
  );
}
