import { blankRecipe, saveRecipe } from '@/domain/recipes';
import { useNavigator } from '@/navigation/NavigationContext';
import type { RouteOf } from '@/navigation/routes';
import { usePlan } from '@/state/PlanContext';

import { RecipeEditor } from './components/RecipeEditor';

// Creates the personal recipe with this id, or edits it.
export function RecipeEditScreen({ route }: { route: RouteOf<'recipe-edit'> }) {
  const { plan, saving, commit } = usePlan();
  const { back } = useNavigator();
  const recipe = plan.recipes.find(item => item.id === route.id);
  return (
    <RecipeEditor
      key={route.id}
      recipe={recipe ?? blankRecipe(route.id)}
      saving={saving}
      save={item => commit(saveRecipe(plan, item), { toast: 'Recipe saved', done: back })}
    />
  );
}
