import { useEffect } from 'react';
import { BackHandler } from 'react-native';

import type { Navigator } from './NavigationContext';
import { home, type Route } from './routes';

// Android convention: back pops the stack, then returns to Today before leaving the app. Ignored while saving.
export function useAndroidBack(stack: Route[], navigator: Navigator, busy: () => boolean) {
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (busy()) return true;
      if (stack.length === 1) {
        if (stack[0].screen === 'today') return false;
        navigator.reset([home]);
        return true;
      }
      navigator.back();
      return true;
    });
    return () => listener.remove();
    // Re-register only when the stack changes, as before; the navigator's functions are recreated each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stack]);
}
