import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import storage from '@react-native-async-storage/async-storage';
import { dark, light, Palette } from './brand';

export const themes = ['System', 'Light', 'Dark'] as const;
type Theme = typeof themes[number];
const key = 'tvacha.appearance';
const Preference = createContext<{ theme: Theme; choose: (theme: Theme) => void }>({ theme: 'System', choose: () => {} });
export const useThemePreference = () => useContext(Preference);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [theme, setTheme] = useState<Theme>('System');
  const changed = useRef(false);
  useEffect(() => {
    let mounted = true;
    storage.getItem(key).then(value => {
      if (mounted && !changed.current && (value === 'Light' || value === 'Dark')) setTheme(value);
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);
  function choose(next: Theme) {
    changed.current = true;
    setTheme(next);
    // Keep the choice for this session even when local storage is unavailable.
    void storage.setItem(key, next).catch(() => {});
  }
  const isDark = theme === 'Dark' || (theme === 'System' && system === 'dark');
  return <Preference.Provider value={{ theme, choose }}><Palette.Provider value={isDark ? dark : light}>{children}</Palette.Provider></Preference.Provider>;
}
