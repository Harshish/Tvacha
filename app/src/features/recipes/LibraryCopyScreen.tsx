import { asRecipe } from '@/domain/library';
import { nextPersonalRecipeId, personalCopy, saveRecipe } from '@/domain/recipes';
import { useNavigator } from '@/navigation/NavigationContext';
import type { RouteOf } from '@/navigation/routes';
import { useCatalog } from '@/state/CatalogContext';
import { usePlan } from '@/state/PlanContext';
import { Notice } from '@/ui';

import { RecipeEditor } from './components/RecipeEditor';

// A personal copy of a Tvacha recipe, to change freely. Saving opens the copy.
export function LibraryCopyScreen({ route }: { route: RouteOf<'library-copy'> }) {
  const { plan, saving, commit } = usePlan();
  const { library } = useCatalog();
  const { replace } = useNavigator();
  const recipe = library.recipes.find(item => item.id === route.id);
  if (!recipe) return <Notice>This recipe is no longer available.</Notice>;
  return (
    <RecipeEditor
      saving={saving}
      copy
      recipe={personalCopy(asRecipe(recipe), nextPersonalRecipeId(plan))}
      save={item =>
        commit(saveRecipe(plan, item), {
          toast: 'Personal copy saved',
          done: () => replace({ screen: 'recipe', id: item.id }),
        })
      }
    />
  );
}
