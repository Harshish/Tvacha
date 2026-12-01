import { createContext, useContext } from 'react';

import type { LibraryRecipe } from '@/recipes/library';
import type { Accent } from '@/theme';

// Top-level sections, in tab order: [tab, label, accent colour, description]. The tab names its icon.
export const destinations = [
  ['today', 'Today', 'gold', 'Your daily ritual'],
  ['routines', 'Routines', 'accent', 'Your routines and their steps'],
  ['recipes', 'Recipes', 'sage', 'Fresh preparations'],
] as const satisfies readonly (readonly [string, string, Accent, string])[];

export type Tab = (typeof destinations)[number][0];

export type Route =
  | { screen: Tab }
  | { screen: 'recipe'; recipe: LibraryRecipe }
  // No id: a new routine.
  | { screen: 'routine'; id?: string }
  // Running a routine, step by step.
  | { screen: 'run'; id: string };

export type Navigator = {
  go: (route: Route) => void;
  back: () => void;
  // Back to the tab's first screen.
  root: () => void;
  openTab: (tab: Tab) => void;
};

export const NavigationContext = createContext<Navigator | null>(null);

export function useNavigator() {
  const value = useContext(NavigationContext);
  if (!value) throw new Error('useNavigator must be used inside NavigationContext');
  return value;
}
