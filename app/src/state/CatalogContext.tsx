import { createContext, useContext, useMemo, type ReactNode } from 'react';

import * as content from '@/content/reviewedContent';
import { asRecipe } from '@/domain/library';
import type { RecipeLookup } from '@/domain/plan';
import { approvedStarter, starterRecipes } from '@/domain/starter';
import type { AnyRecipe, Recipe, ReviewedStarter } from '@/domain/types';

import { usePlan } from './PlanContext';
import type { Library } from './useLibrary';

// Recipes the app supplies, as opposed to the person's own.
export type Catalog = {
  library: Library;
  // The library in the planner's shape: the recipes a step can choose besides the person's own.
  tvachaRecipes: Recipe[];
  starter: ReviewedStarter | null;
  // Every supplied recipe, for looking one up.
  shared: AnyRecipe[];
};

const CatalogContext = createContext<Catalog | null>(null);

// `library` is fetched by the caller from launch, so it loads while the plan opens.
export function CatalogProvider({ library, children }: { library: Library; children: ReactNode }) {
  const tvachaRecipes = useMemo(() => library.recipes.map(asRecipe), [library.recipes]);
  // Read on every render, so QA builds and tests can swap the reviewed content module.
  const starter = approvedStarter(content.reviewedStarter);
  const shared = [...starterRecipes(starter), ...tvachaRecipes];
  return (
    <CatalogContext.Provider value={{ library, tvachaRecipes, starter, shared }}>
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  const value = useContext(CatalogContext);
  if (!value) throw new Error('useCatalog must be used inside CatalogProvider');
  return value;
}

// Looks a recipe up by id: the person's own first, then those the app supplies.
export function useRecipeLookup(): RecipeLookup {
  const { plan } = usePlan();
  const { shared } = useCatalog();
  return id => plan.recipes.find(item => item.id === id) ?? shared.find(item => item.id === id);
}

// Every recipe a step may already point at: the person's own, then those the app supplies.
export function useKnownRecipes(): AnyRecipe[] {
  const { plan } = usePlan();
  const { shared } = useCatalog();
  return [...plan.recipes, ...shared];
}
