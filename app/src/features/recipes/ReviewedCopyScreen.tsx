import { findRoutine, findStep, routinesUsing } from '@/domain/plan';
import { nextPersonalRecipeId, personalCopy, recipeKind, saveRecipe } from '@/domain/recipes';
import { updateStep } from '@/domain/routines';
import { useNavigator } from '@/navigation/NavigationContext';
import type { RouteOf } from '@/navigation/routes';
import { useRecipeLookup } from '@/state/CatalogContext';
import { usePlan } from '@/state/PlanContext';
import { Notice } from '@/ui';

import { RecipeEditor } from './components/RecipeEditor';

// A personal copy of a step's reviewed recipe. The step then uses the copy, in every routine that lists it.
export function ReviewedCopyScreen({ route }: { route: RouteOf<'reviewed-copy'> }) {
  const { plan, saving, commit } = usePlan();
  const recipeFor = useRecipeLookup();
  const { back } = useNavigator();
  const routine = findRoutine(plan, route.id);
  const step = routine?.steps.includes(route.stepId) ? findStep(plan, route.stepId) : undefined;
  const original = recipeFor(step?.recipeId);
  if (!step || !original || recipeKind(original) !== 'reviewed') {
    return <Notice>This reviewed recipe is no longer available.</Notice>;
  }
  const sharedBy = routinesUsing(plan, step.id);
  return (
    <>
      {sharedBy.length > 1 && (
        <Notice tone="info">
          {`The step ${step.name} is used in ${sharedBy.join(', ')}. The copy replaces the reviewed recipe in all of them.`}
        </Notice>
      )}
      <RecipeEditor
        saving={saving}
        copy
        recipe={personalCopy(original, nextPersonalRecipeId(plan))}
        save={item =>
          commit(updateStep(saveRecipe(plan, item), { ...step, recipeId: item.id }), {
            toast: 'Personal copy saved',
            done: back,
          })
        }
      />
    </>
  );
}
