import { Card, Copy, Heading } from '@/ui';

import type { Recipe } from './api';

export function RecipeScreen({ recipe }: { recipe: Recipe }) {
  return (
    <>
      <Heading>{recipe.name}</Heading>
      {!!recipe.summary && <Copy muted>{recipe.summary}</Copy>}
      <Card>
        <Heading size="md">Ingredients</Heading>
        {recipe.ingredients.map(item => (
          <Copy key={item.name}>
            {item.amount} {item.unit} {item.name}
          </Copy>
        ))}
      </Card>
      <Card>
        <Heading size="md">Method</Heading>
        {recipe.steps.map((step, i) => (
          <Copy key={i}>
            {i + 1}. {step}
          </Copy>
        ))}
        {recipe.leaveOnMinutes != null && (
          <Copy muted>Leave on for {recipe.leaveOnMinutes} min.</Copy>
        )}
      </Card>
    </>
  );
}
