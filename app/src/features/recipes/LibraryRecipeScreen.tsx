import type { RouteOf } from '@/navigation/routes';
import { useRoutes } from '@/navigation/useRoutes';
import { useCatalog } from '@/state/CatalogContext';
import { Notice } from '@/ui';

import { LibraryRecipeDetail } from './library/LibraryRecipeDetail';

// One Tvacha recipe from the library.
export function LibraryRecipeScreen({ route }: { route: RouteOf<'library'> }) {
  const { library } = useCatalog();
  const routes = useRoutes();
  const recipe = library.recipes.find(item => item.id === route.id);
  if (!recipe) return <Notice>This recipe is no longer available.</Notice>;
  return (
    <LibraryRecipeDetail
      recipe={recipe}
      pick={() => routes.pickIngredients(recipe.id)}
      copy={() => routes.copyLibraryRecipe(recipe.id)}
    />
  );
}
