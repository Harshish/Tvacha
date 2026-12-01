import Constants from 'expo-constants';
import { Platform, TurboModuleRegistry } from 'react-native';

// Recipes come from the knowledge server (knowledge/server.ts) on every visit to the Recipes tab.

export type Recipe = {
  id: string;
  name: string;
  summary: string;
  steps: string[];
  leaveOnMinutes: number | null;
  ingredients: { name: string; amount: number; unit: string }[];
};

const port = 8787;

// The machine serving the bundle: from the bundle URL (builds without Expo Go have no hostUri), else Expo's host.
const devHost = () => {
  const sourceCode = TurboModuleRegistry.get('SourceCode')?.getConstants?.() as
    { scriptURL?: string } | undefined;
  return (
    sourceCode?.scriptURL?.match(/^https?:\/\/([^:/]+)/)?.[1] ??
    Constants.expoConfig?.hostUri?.split(':')[0]
  );
};

// The web preview asks the page's own host. Otherwise EXPO_PUBLIC_KNOWLEDGE_URL, else the Metro host in development.
const baseUrl = () => {
  if (__DEV__ && Platform.OS === 'web' && globalThis.location?.hostname) {
    return `http://${globalThis.location.hostname}:${port}`;
  }
  const configured = process.env.EXPO_PUBLIC_KNOWLEDGE_URL;
  if (configured) return configured.replace(/\/+$/, '');
  const host = __DEV__ ? devHost() : undefined;
  return host && `http://${host}:${port}`;
};

export async function fetchRecipes(): Promise<Recipe[]> {
  const base = baseUrl();
  if (!base) throw new Error('No recipe server. Set EXPO_PUBLIC_KNOWLEDGE_URL.');
  const response = await fetch(`${base}/recipes`);
  if (!response.ok) throw new Error(`Recipes answered ${response.status}`);
  return response.json();
}
