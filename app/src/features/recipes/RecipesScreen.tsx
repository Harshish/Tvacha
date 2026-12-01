import { Reveal } from '@/motion';
import { useRoutes } from '@/navigation/useRoutes';
import { useCatalog } from '@/state/CatalogContext';
import { useNow } from '@/state/clock';
import { usePlan } from '@/state/PlanContext';
import { usePalette } from '@/theme';
import {
  Button,
  Card,
  ChapterTitle,
  Copy,
  EmptyState,
  List,
  ListRow,
  Notice,
  Row,
  SectionTitle,
} from '@/ui';

import { RecipeLibrary } from './library/RecipeLibrary';

// Tvacha recipes from the knowledge base, then the person's own.
export function RecipesScreen() {
  const t = usePalette();
  const { plan } = usePlan();
  const { library } = useCatalog();
  const { now } = useNow();
  const routes = useRoutes();
  const hasLibrary = library.recipes.length > 0;
  const personalHeading = <SectionTitle label="Your notebook" title="Personal recipes" />;
  return (
    <>
      <ChapterTitle
        title="Recipes"
        hindi="विधियाँ"
        eyebrow="Preparations"
        color={t.sage}
        sprig="amla"
        detail={
          hasLibrary || library.status !== 'ready'
            ? 'Fresh preparations from the kitchen, and your own recipes for any routine step.'
            : 'Personal preparations you can attach to any routine step.'
        }
      />
      {hasLibrary ? (
        <>
          <RecipeLibrary recipes={library.recipes} now={now} open={routes.openLibraryRecipe} />
          {personalHeading}
        </>
      ) : library.status === 'loading' ? (
        <Copy muted>Loading Tvacha recipes…</Copy>
      ) : (
        library.status === 'unavailable' && (
          <>
            <Notice>
              Could not load Tvacha recipes. Check your connection and try again. Your own recipes
              are below.
            </Notice>
            <Row>
              <Button label="Try again" onPress={library.retry} />
            </Row>
            {personalHeading}
          </>
        )
      )}
      <Reveal delay={80}>
        {plan.recipes.length === 0 ? (
          <Card>
            <EmptyState
              title="No personal recipes yet"
              sprig="amla"
              color={t.sage}
              body="Save a preparation once and reuse it in any routine."
            />
          </Card>
        ) : (
          <List>
            {plan.recipes.map(item => (
              <ListRow
                key={item.id}
                icon="recipes"
                color={t.sage}
                title={item.name}
                detail={`${item.ingredients.length} ${item.ingredients.length === 1 ? 'ingredient' : 'ingredients'} · Personal`}
                onPress={() => routes.openRecipe(item.id)}
              />
            ))}
          </List>
        )}
      </Reveal>
      <Row>
        <Button label="Create personal recipe" primary="add" onPress={routes.createRecipe} />
      </Row>
    </>
  );
}
