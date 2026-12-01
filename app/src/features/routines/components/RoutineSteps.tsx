import { View } from 'react-native';

import { isReviewed } from '@/domain/recipes';
import { timerLabel } from '@/domain/timer';
import type { ResolvedStep } from '@/domain/types';
import { RecipeDetails } from '@/features/recipes/components/RecipeDetails';
import { Reveal } from '@/motion';
import { Button, Card, Copy, Heading, Label, Meta, Row, TimelineItem } from '@/ui';

import { StepTimer } from './StepTimer';

// A routine's steps on a rail, each with its note, timer and recipe.
// `timers` runs step timers: only while following a routine, never in a record. `pick` offers a recipe's ingredients
// for shopping; `copy` offers a personal copy of a reviewed recipe.
export function RoutineSteps({
  steps,
  pick,
  copy,
  timers,
}: {
  steps: ResolvedStep[];
  pick?: (recipeId: string) => void;
  copy?: (stepId: string) => void;
  timers?: boolean;
}) {
  return (
    <View>
      {steps.map((step, index) => {
        const { recipe } = step;
        const pickRecipe =
          pick && recipe && recipe.ingredients.length > 0 ? () => pick(recipe.id) : undefined;
        const copyRecipe = copy && isReviewed(recipe) ? () => copy(step.id) : undefined;
        return (
          <TimelineItem key={`${index}:${step.id}`} last={index === steps.length - 1}>
            <Reveal delay={60 + index * 40}>
              <Card>
                <Heading size="md">
                  {index + 1}. {step.name}
                </Heading>
                {!!step.note && (
                  <View style={{ gap: 2 }}>
                    <Label icon="edit">Your step note</Label>
                    <Copy>{step.note}</Copy>
                  </View>
                )}
                {step.timer &&
                  (timers ? (
                    <StepTimer name={step.name} timer={step.timer} />
                  ) : (
                    <Meta icon="clock">{timerLabel(step.timer)}</Meta>
                  ))}
                {recipe ? (
                  <RecipeDetails recipe={recipe} nested />
                ) : (
                  step.recipeId && <Copy muted>Recipe unavailable.</Copy>
                )}
                {(pickRecipe || copyRecipe) && (
                  <Row>
                    {pickRecipe && (
                      <Button
                        label="Select ingredients for shopping"
                        variant="accent"
                        onPress={pickRecipe}
                      />
                    )}
                    {copyRecipe && (
                      <Button label="Make a personal copy" icon="edit" onPress={copyRecipe} />
                    )}
                  </Row>
                )}
              </Card>
            </Reveal>
          </TimelineItem>
        );
      })}
    </View>
  );
}
