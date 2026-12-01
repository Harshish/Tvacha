import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo } from 'react-native';

// Off until the system confirms Reduce Motion is not on. Every helper skips to its end state when off.
const Motion = createContext(false);
export const useMotionEnabled = () => useContext(Motion);

// False when a screen is shown by a tab switch or Back: native apps show those at rest; only pushed screens rise in.
export const Entrance = createContext(true);
export const useEntrance = () => useContext(Entrance);

export function MotionProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let waiting = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (waiting) setEnabled(!reduced);
      })
      .catch(() => {});
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', reduced => {
      waiting = false;
      setEnabled(!reduced);
    });
    return () => {
      waiting = false;
      listener?.remove();
    };
  }, []);
  return <Motion.Provider value={enabled}>{children}</Motion.Provider>;
}
