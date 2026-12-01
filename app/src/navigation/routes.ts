import { createContext, useContext } from 'react';

import type { LibraryRecipe } from '@/recipes/library';

// Top-level sections, in tab order: [tab, label, description]. The tab names its icon.
export const destinations = [
  ['today', 'Today', 'Your daily ritual'],
  ['routines', 'Routines', 'Your routines and their steps'],
  ['recipes', 'Recipes', 'Fresh preparations'],
] as const satisfies readonly (readonly [string, string, string])[];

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
