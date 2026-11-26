import { useEffect, useState } from 'react';
import { Platform, TurboModuleRegistry } from 'react-native';
import Constants from 'expo-constants';
import type { Theme } from './brand';
import type { IconName } from './Icons';
import type { Recipe } from './planner';

// Tvacha recipes as the app shows them, read live from the knowledge base's server (in knowledge/, `npm run serve`) each
// launch; nothing is kept on the device yet. Release builds ask for published recipes only (ADR 0003); development
// builds also ask for complete drafts, labelled as such, so the library can be designed and tested before anything is
// published.

export type SkinGoal = 'dry-feel' | 'even-tone-after-sun';
export type SkinFeel = 'dry' | 'oily' | 'combination' | 'sensitive';
export type EvidenceGrade = 'traditional_use' | 'early_research' | 'clinical_evidence';
export type TimeOfDay = 'am' | 'pm' | 'either';
type Unit = 'tsp' | 'tbsp' | 'g' | 'ml';
// What GET /library answers: knowledge/src/export.ts.
export type Exported = {
  ingredients: Record<string, { name: string; color: string; speck: boolean }>;
  recipes: {
    id: string; status: 'draft' | 'checked' | 'published'; version: number; name: string; summary: string | null; goals: string[];
    grade: string; feels: string[]; leaveOnMinutes: number; perWeek: number; timeOfDay: string;
    ingredients: { id: string; amount: number; unit: string }[]; method: string[]; exclusions: string[];
    // Absent from servers older than the cautions migration.
    cautions?: string[];
  }[];
};

export type PantryId = string;
// `color` is the ingredient as it looks in the bowl; `speck` scatters it as grains, like a powder.
export type LibraryIngredient = { id: PantryId; name: string; color: string; speck: boolean; amount: number; unit: Unit };
export type LibraryRecipe = {
  id: string; name: string; summary: string; goal: SkinGoal; goals: SkinGoal[]; feels: SkinFeel[]; grade: EvidenceGrade;
  leaveOnMinutes: number; perWeek: number; timeOfDay: TimeOfDay;
  ingredients: LibraryIngredient[];
  // `exclusions` rule a person out; `cautions` are what to know before making it.
  method: string[]; exclusions: string[]; cautions: string[]; draft: boolean;
};

// `color` is the theme colour the goal is drawn in.
export const goals: Record<SkinGoal, { label: string; hint: string; color: keyof Theme & ('sky' | 'gold'); icon: IconName }> = {
  'dry-feel': { label: 'Less dry feel', hint: 'For skin that feels tight or rough', color: 'sky', icon: 'drop' },
  'even-tone-after-sun': { label: 'Even tone after sun', hint: 'Detan, glow and a brighter look', color: 'gold', icon: 'sun' },
};
export const grades: Record<EvidenceGrade, { label: string; level: 1 | 2 | 3; detail: string }> = {
  traditional_use: { label: 'Traditional use', level: 1, detail: 'Used in Ayurvedic practice. Not yet studied in people for this goal.' },
  early_research: { label: 'Early research', level: 2, detail: 'Small or early studies in people point the same way.' },
  clinical_evidence: { label: 'Clinical evidence', level: 3, detail: 'Controlled studies in people support it for this goal.' },
};
export const times: Record<TimeOfDay, string> = { am: 'Morning', pm: 'Evening', either: 'Any time' };

const fractions: Record<number, string> = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
export const amountLabel = ({ amount, unit }: { amount: number; unit: Unit }) => {
  const whole = Math.floor(amount);
  const part = fractions[amount - whole] ?? '';
  return `${whole || !part ? whole : ''}${part} ${unit}`;
};
// Share of the bowl, in teaspoons (about 5 ml, or 4 g of powder).
export const parts = ({ amount, unit }: { amount: number; unit: Unit }) => amount * { tsp: 1, tbsp: 3, ml: 0.2, g: 0.25 }[unit];

/** The recipe in the planner's shape, for shopping and personal copies. */
export const asRecipe = (recipe: LibraryRecipe): Recipe => ({
  id: recipe.id, name: recipe.name,
  ingredients: recipe.ingredients.map(item => ({ name: item.name, amount: amountLabel(item) })),
  instructions: recipe.method.map((line, i) => `${i + 1}. ${line}`).join('\n'),
  leaveOn: recipe.leaveOnMinutes * 60,
});

const known = (goal: string): goal is SkinGoal => goal in goals;
export const libraryRecipes = (exported: Exported): LibraryRecipe[] => exported.recipes
  .filter((recipe) => (recipe.status === 'published' || __DEV__) && recipe.goals.some(known))
  .map(({ id, status, version: _version, summary, goals: ids, ...recipe }) => {
    const goalIds = ids.filter(known);
    return { ...recipe, id: `library:${id}`, summary: summary ?? '', goal: goalIds[0], goals: goalIds, draft: status !== 'published',
      feels: recipe.feels as SkinFeel[], grade: recipe.grade as EvidenceGrade, timeOfDay: recipe.timeOfDay as TimeOfDay, cautions: recipe.cautions ?? [],
      ingredients: recipe.ingredients.map(item => ({ ...exported.ingredients[item.id], ...item, unit: item.unit as Unit })) };
  });

// EXPO_PUBLIC_KNOWLEDGE_URL names the server, such as https://knowledge.example. Without it, a development build uses
// the knowledge server on the machine that serves the bundle; a release build has no library. The development web
// preview always asks the page's own host: a browser may block or upgrade plain HTTP to a network address (Firefox's
// HTTPS-Only mode exempts only localhost).
const knowledgeUrl = () => {
  if (__DEV__ && Platform.OS === 'web' && globalThis.location?.hostname) return `http://${globalThis.location.hostname}:8787`;
  const configured = process.env.EXPO_PUBLIC_KNOWLEDGE_URL;
  if (configured) return configured.replace(/\/+$/, '');
  if (!__DEV__) return undefined;
  return devHost() && `http://${devHost()}:8787`;
};
// The machine serving the bundle: from the URL the bundle loaded from (native builds without Expo Go have no hostUri),
// else Expo's host.
const devHost = () => {
  if (Platform.OS === 'web') return globalThis.location?.hostname;
  const bundle = (TurboModuleRegistry.get('SourceCode')?.getConstants?.() as { scriptURL?: string } | undefined)?.scriptURL;
  return bundle?.match(/^https?:\/\/([^:/]+)/)?.[1] ?? Constants.expoConfig?.hostUri?.split(':')[0];
};

async function fetchLibrary(): Promise<LibraryRecipe[]> {
  const base = knowledgeUrl();
  if (!base && __DEV__) throw new Error('No knowledge server found. Set EXPO_PUBLIC_KNOWLEDGE_URL.');
  if (!base) return [];
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 10_000);
  const response = await fetch(`${base}/library${__DEV__ ? '?drafts=1' : ''}`, { signal: abort.signal })
    .finally(() => clearTimeout(timer));
  if (!response.ok) throw new Error(`Library answered ${response.status}`);
  return libraryRecipes(await response.json());
}

export type Library = { status: 'loading' | 'ready' | 'unavailable'; recipes: LibraryRecipe[]; retry: () => void };

/** The Tvacha recipes, fetched once per launch; `retry` asks again after a failure. */
export function useLibrary(): Library {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<Omit<Library, 'retry'>>({ status: 'loading', recipes: [] });
  useEffect(() => {
    let active = true;
    setState(current => ({ ...current, status: 'loading' }));
    fetchLibrary().then(
      recipes => { if (active) setState({ status: 'ready', recipes }); },
      error => {
        if (__DEV__) console.warn(`Tvacha recipes did not load from ${knowledgeUrl() ?? 'no server'}: ${error}`);
        if (active) setState(current => ({ ...current, status: 'unavailable' }));
      });
    return () => { active = false; };
  }, [attempt]);
  return { ...state, retry: () => setAttempt(n => n + 1) };
}
