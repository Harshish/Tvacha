import { LibraryRecipeDetail } from './components/LibraryRecipeDetail';
import type { LibraryRecipe } from './library';

// One Tvacha recipe.
export function RecipeScreen({ recipe }: { recipe: LibraryRecipe }) {
  return <LibraryRecipeDetail recipe={recipe} />;
}
