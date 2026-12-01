import Constants from 'expo-constants';
import { Platform, TurboModuleRegistry } from 'react-native';

import type { LibraryRecipe, SkinGoal, TimeOfDay, Unit } from './library';

// Recipes come from the knowledge server (knowledge/server.ts) on every visit to the Recipes tab.

// What GET /recipes answers.
type ServedRecipe = {
  id: string;
  name: string;
  summary: string;
  goal: SkinGoal;
  timeOfDay: TimeOfDay;
  steps: string[];
  leaveOnMinutes: number;
  ingredients: { id: string; name: string; color: string; amount: number; unit: Unit }[];
};

// Powders and flours are drawn as grains in the swatch.
const toRecipe = ({ steps, ...recipe }: ServedRecipe): LibraryRecipe => ({
  ...recipe,
  method: steps,
  ingredients: recipe.ingredients.map(item => ({
    ...item,
    speck: /powder|flour/i.test(item.name),
  })),
});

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

export async function fetchRecipes(): Promise<LibraryRecipe[]> {
  const base = baseUrl();
  if (!base) throw new Error('No recipe server. Set EXPO_PUBLIC_KNOWLEDGE_URL.');
  const response = await fetch(`${base}/recipes`);
  if (!response.ok) throw new Error(`Recipes answered ${response.status}`);
  return ((await response.json()) as ServedRecipe[]).map(toRecipe);
}
