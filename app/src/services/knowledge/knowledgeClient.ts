import Constants from 'expo-constants';
import { Platform, TurboModuleRegistry } from 'react-native';

import type { LibraryRecipe } from '@/domain/library';
import type { RecipeCatalog } from '@/domain/ports';

import { toLibraryRecipes } from './libraryMapper';

// Tvacha recipes are read live from the knowledge base's server (in knowledge/, `pnpm serve`) each launch; nothing
// is kept on the device yet. Release builds ask for published recipes only (ADR 0003); development builds also ask
// for complete drafts, labelled as such, so the library can be designed and tested before anything is published.

const port = 8787;
const timeoutMs = 10_000;

// The machine serving the bundle: from the URL the bundle loaded from (native builds without Expo Go have no
// hostUri), else Expo's host.
const devHost = () => {
  if (Platform.OS === 'web') return globalThis.location?.hostname;
  const sourceCode = TurboModuleRegistry.get('SourceCode')?.getConstants?.() as
    { scriptURL?: string } | undefined;
  return (
    sourceCode?.scriptURL?.match(/^https?:\/\/([^:/]+)/)?.[1] ??
    Constants.expoConfig?.hostUri?.split(':')[0]
  );
};

// EXPO_PUBLIC_KNOWLEDGE_URL names the server, such as https://knowledge.example. Without it, a development build
// uses the knowledge server on the machine that serves the bundle; a release build has no library. The development
// web preview always asks the page's own host: a browser may block or upgrade plain HTTP to a network address
// (Firefox's HTTPS-Only mode exempts only localhost).
const knowledgeUrl = () => {
  if (__DEV__ && Platform.OS === 'web' && globalThis.location?.hostname) {
    return `http://${globalThis.location.hostname}:${port}`;
  }
  const configured = process.env.EXPO_PUBLIC_KNOWLEDGE_URL;
  if (configured) return configured.replace(/\/+$/, '');
  if (!__DEV__) return undefined;
  const host = devHost();
  return host && `http://${host}:${port}`;
};

async function fetchLibrary(): Promise<LibraryRecipe[]> {
  const base = knowledgeUrl();
  if (!base && __DEV__)
    throw new Error('No knowledge server found. Set EXPO_PUBLIC_KNOWLEDGE_URL.');
  if (!base) return [];
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  const response = await fetch(`${base}/library${__DEV__ ? '?drafts=1' : ''}`, {
    signal: abort.signal,
  }).finally(() => clearTimeout(timer));
  if (!response.ok) throw new Error(`Library answered ${response.status}`);
  return toLibraryRecipes(await response.json(), { includeDrafts: __DEV__ });
}

export const knowledgeCatalog: RecipeCatalog = {
  fetch: fetchLibrary,
  describe: () => knowledgeUrl() ?? 'no server',
};
