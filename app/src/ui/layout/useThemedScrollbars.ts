import { useEffect } from 'react';
import { Platform } from 'react-native';

import { appId } from '@/brand/identity';
import { tint, type Theme } from '@/theme';

const styleId = `${appId}-scrollbars`;

// Web scrollbars in the theme: a thin, rounded ink-tinted thumb on a clear track, so the bar sits on the paper
// rather than in a grey gutter. Phones keep native indicators, set to suit light or dark.
export function useThemedScrollbars(t: Theme) {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const thumb = tint(t.ink, t.dark ? 0.28 : 0.22);
    const hover = tint(t.ink, t.dark ? 0.45 : 0.38);
    let style = document.getElementById(styleId);
    if (!style) {
      style = document.createElement('style');
      style.id = styleId;
      document.head.appendChild(style);
    }
    style.textContent = `* { scrollbar-width: thin; scrollbar-color: ${thumb} transparent; }
*::-webkit-scrollbar { width: 10px; height: 10px; background: transparent; }
*::-webkit-scrollbar-track { background: transparent; }
*::-webkit-scrollbar-thumb { background: ${thumb}; background-clip: content-box; border: 3px solid transparent; border-radius: 10px; }
*::-webkit-scrollbar-thumb:hover { background: ${hover}; background-clip: content-box; }
*::-webkit-scrollbar-corner { background: transparent; }`;
  }, [t.ink, t.dark]);
}
