import { useEffect, useState } from 'react';

import { useNavigator } from '@/navigation';
import { Button, Card, Copy, Heading, ListRow, Row } from '@/ui';

import { fetchRecipes, type Recipe } from './api';

export function RecipesScreen() {
  const { go } = useNavigator();
  const [recipes, setRecipes] = useState<Recipe[]>();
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
      <Heading>Recipes</Heading>
      {failed ? (
        <Card>
          <Copy>Could not load recipes. Is the server running?</Copy>
          <Row>
            <Button label="Try again" onPress={retry} />
          </Row>
        </Card>
      ) : !recipes ? (
        <Copy muted>Loading recipes…</Copy>
      ) : recipes.length === 0 ? (
        <Copy muted>No recipes yet.</Copy>
      ) : (
        <Card>
          {recipes.map(recipe => (
            <ListRow
              key={recipe.id}
              title={recipe.name}
              detail={recipe.summary}
              onPress={() => go({ screen: 'recipe', recipe })}
            />
          ))}
        </Card>
      )}
    </>
  );
}
