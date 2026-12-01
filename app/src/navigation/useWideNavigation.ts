import { useWindowDimensions } from 'react-native';

import { layout } from '@/theme';

// Phones get native navigation (top bar + bottom tabs); wider windows get inline links and a popover.
export const useWideNavigation = () => useWindowDimensions().width >= layout.wideNavigation;
