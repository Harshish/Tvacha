import type { RouteOf } from '@/navigation/routes';
import { useRoutes } from '@/navigation/useRoutes';
import { usePlan } from '@/state/PlanContext';
import { Button, Notice, Row } from '@/ui';

import { RecipeDetails } from './components/RecipeDetails';

// One personal recipe.
export function RecipeScreen({ route }: { route: RouteOf<'recipe'> }) {
  const { plan } = usePlan();
  const routes = useRoutes();
  const recipe = plan.recipes.find(item => item.id === route.id);
  if (!recipe) return <Notice>This recipe is no longer available.</Notice>;
  return (
    <>
      <RecipeDetails recipe={recipe} />
      <Row>
        {recipe.ingredients.length > 0 && (
          <Button
            label="Select ingredients for shopping"
            variant="accent"
            onPress={() => routes.pickIngredients(recipe.id)}
          />
        )}
        <Button
          label="Edit personal recipe"
          icon="edit"
          onPress={() => routes.editRecipe(recipe.id)}
        />
      </Row>
    </>
  );
}
