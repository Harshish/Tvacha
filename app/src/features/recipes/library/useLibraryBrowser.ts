import { useMemo, useState } from 'react';

import {
  browseRecipes,
  featuredRecipe,
  pantry,
  type LibraryRecipe,
  type PantryId,
  type SkinGoal,
} from '@/domain/library';

// Filter state for the library: a skin goal and what is in the kitchen.
export function useLibraryBrowser(recipes: LibraryRecipe[], now: Date) {
  const [goal, setGoal] = useState<SkinGoal>();
  const [have, setHave] = useState<Set<PantryId>>(new Set());
  const shown = useMemo(() => browseRecipes(recipes, goal, have), [recipes, goal, have]);
  const featured = useMemo(() => featuredRecipe(shown, now), [shown, now]);
  const stocked = useMemo(() => pantry(recipes), [recipes]);
  return {
    goal,
    have,
    shown,
    featured,
    stocked,
    toggleGoal: (key: SkinGoal) => setGoal(goal === key ? undefined : key),
    toggleIngredient: (id: PantryId) =>
      setHave(current => {
        const next = new Set(current);
        if (!next.delete(id)) next.add(id);
        return next;
      }),
  };
}
