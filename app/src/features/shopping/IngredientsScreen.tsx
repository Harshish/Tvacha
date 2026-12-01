import { useNavigator } from '@/navigation/NavigationContext';
import type { RouteOf } from '@/navigation/routes';
import { useRecipeLookup } from '@/state/CatalogContext';
import { usePlan } from '@/state/PlanContext';
import { Notice } from '@/ui';

import { IngredientPicker } from './components/IngredientPicker';
import { useAddShopping } from './useAddShopping';

// Pick a recipe's ingredients for the shopping list, then land on the list.
export function IngredientsScreen({ route }: { route: RouteOf<'ingredients'> }) {
  const { saving } = usePlan();
  const recipeFor = useRecipeLookup();
  const { reset } = useNavigator();
  const addShopping = useAddShopping();
  const recipe = recipeFor(route.id);
  if (!recipe) return <Notice>This recipe is no longer available.</Notice>;
  return (
    <IngredientPicker
      recipe={recipe}
      saving={saving}
      add={labels => addShopping(labels, () => reset([{ screen: 'shopping' }]))}
    />
  );
}
