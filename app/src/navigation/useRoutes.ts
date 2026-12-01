import { nextRoutineId } from '@/domain/plan';
import { nextPersonalRecipeId } from '@/domain/recipes';
import { usePlan } from '@/state/PlanContext';

import { useNavigator } from './NavigationContext';

// Named ways into each screen, so screens never build route objects themselves.
export function useRoutes() {
  const { go } = useNavigator();
  const { plan } = usePlan();
  return {
    createRoutine: () => go({ screen: 'routine-edit', id: nextRoutineId(plan) }),
    editRoutine: (id: number) => go({ screen: 'routine-edit', id }),
    followRoutine: (id: number) => go({ screen: 'routine', id }),
    createRecipe: () => go({ screen: 'recipe-edit', id: nextPersonalRecipeId(plan) }),
    openRecipe: (id: string) => go({ screen: 'recipe', id }),
    editRecipe: (id: string) => go({ screen: 'recipe-edit', id }),
    pickIngredients: (recipeId: string) => go({ screen: 'ingredients', id: recipeId }),
    openLibraryRecipe: (id: string) => go({ screen: 'library', id }),
    copyLibraryRecipe: (id: string) => go({ screen: 'library-copy', id }),
    copyReviewedRecipe: (routineId: number, stepId: string) =>
      go({ screen: 'reviewed-copy', id: routineId, stepId }),
    openOccurrence: (routineId: number, date: string) =>
      go({ screen: 'occurrence', id: routineId, date }),
    openGuidance: () => go({ screen: 'guidance' }),
  };
}
