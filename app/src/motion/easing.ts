import { Easing, Platform } from 'react-native';

// One ease-out curve for entrances, one for exits, one spring for touch.
export const driver = Platform.OS !== 'web';
export const settle = Easing.bezier(0.16, 1, 0.3, 1);
export const exit = Easing.bezier(0.4, 0, 1, 1);
