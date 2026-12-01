import type { ConfigContext, ExpoConfig } from 'expo/config';

import { appId, appName, bundleId } from './src/brand/identity.ts';

// app.json holds the static config; the name and ids come from src/brand/identity.ts.
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: appName,
  slug: `${appId}-planner`,
  ios: { ...config.ios, bundleIdentifier: bundleId },
  android: { ...config.android, package: bundleId },
});
