// The app's name is a placeholder. Rename the app here: app.config.ts and the UI both read these.
// After a rename, run `npx expo prebuild --clean` so android/ and ios/ pick up the new name and ids.

/** Shown to people: home screen label, accessibility labels, copy. */
export const appName = 'Tvacha';

/** Lowercase id: Expo slug, bundle id, storage keys, DOM ids. Letters and digits only. */
export const appId = 'tvacha';

/** iOS bundle identifier and Android package. */
export const bundleId = `app.${appId}.planner`;

/**
 * Prefix for keys saved on the device. Changing appId changes this too, which starts people
 * with empty saved routines and progress. Pin it to the old value if that matters by then.
 */
export const storagePrefix = appId;
