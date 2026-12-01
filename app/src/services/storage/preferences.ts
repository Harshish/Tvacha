import storage from '@react-native-async-storage/async-storage';

import type { Preference, PreferenceStore } from '@/domain/ports';

const keys: Record<Preference, string> = {
  appearance: 'tvacha.appearance',
  journalSounds: 'tvacha.journalSounds',
};

// Small device-local settings. Failures are swallowed: a setting still holds for this session.
export const preferences: PreferenceStore = {
  get: key => storage.getItem(keys[key]).catch(() => null),
  set: (key, value) => storage.setItem(keys[key], value).catch(() => {}),
};
