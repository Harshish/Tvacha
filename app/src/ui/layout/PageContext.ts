import { createContext, useContext } from 'react';
import { Animated } from 'react-native';

// The page's vertical scroll offset, for bars that react to content beneath them.
export const ScrollY = createContext<Animated.Value>(new Animated.Value(0));
export const useScrollY = () => useContext(ScrollY);

// Lets a gesture inside the page pause its scrolling while the finger drags.
export const PageScroll = createContext<(enabled: boolean) => void>(() => {});
export const usePageScroll = () => useContext(PageScroll);

// Height of the floating header. A bleed section can extend up by this much to run behind it.
export const HeaderInset = createContext(0);
export const useHeaderInset = () => useContext(HeaderInset);
