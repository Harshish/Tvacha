import { useEffect, useState } from 'react';

import { appName } from '@/brand/identity';
import { useNavigator } from '@/navigation/routes';
import { usePalette } from '@/theme';
import { Button, ChapterTitle, Copy, Notice, Row } from '@/ui';

import { fetchRecipes } from './api';
import { RecipeLibrary } from './components/RecipeLibrary';
import type { LibraryRecipe } from './library';

// Tvacha recipes from the knowledge base.
export function RecipesScreen() {
  const t = usePalette();
  const { go } = useNavigator();
  const [recipes, setRecipes] = useState<LibraryRecipe[]>();
  const [failed, setFailed] = useState(false);
  const load = () => fetchRecipes().then(setRecipes, () => setFailed(true));
  useEffect(() => {
    void load();
  }, []);
  const retry = () => {
    setFailed(false);
    void load();
  };
  return (
    <>
      <ChapterTitle
        title="Recipes"
        hindi="विधियाँ"
        eyebrow="Preparations"
        color={t.sage}
        pose="cook"
        mood="happy"
        detail="Fresh preparations from the kitchen."
      />
      {failed ? (
        <>
          <Notice>Could not load {appName} recipes. Check your connection and try again.</Notice>
          <Row>
            <Button label="Try again" onPress={retry} />
          </Row>
        </>
      ) : !recipes ? (
        <Copy muted>Loading {appName} recipes…</Copy>
      ) : (
        <RecipeLibrary
          recipes={recipes}
          now={new Date()}
          open={id => {
            const recipe = recipes.find(item => item.id === id);
            if (recipe) go({ screen: 'recipe', recipe });
          }}
        />
      )}
    </>
  );
}
