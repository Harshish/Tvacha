import { createContext, useContext } from 'react';

import type { Recipe } from '@/recipes/api';

export const tabs = [
  ['home', 'Home'],
  ['routines', 'Routines'],
  ['recipes', 'Recipes'],
] as const;
export type Tab = (typeof tabs)[number][0];

export type Route =
  | { screen: Tab }
  | { screen: 'recipe'; recipe: Recipe }
  // No id: a new routine.
  | { screen: 'routine'; id?: string };

export type Navigator = {
  go: (route: Route) => void;
  back: () => void;
  openTab: (tab: Tab) => void;
};

export const NavigationContext = createContext<Navigator | null>(null);

export function useNavigator() {
  const value = useContext(NavigationContext);
  if (!value) throw new Error('useNavigator must be used inside NavigationContext');
  return value;
}
