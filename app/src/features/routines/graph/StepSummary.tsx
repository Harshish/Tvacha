import { recipeKind } from '@/domain/recipes';
import { stepTimer, timerLabel } from '@/domain/timer';
import type { AnyRecipe, Step } from '@/domain/types';
import { Pill, Row } from '@/ui';

// A step at a glance: its recipe, timer and whether it has a note.
export function StepSummary({ step, recipe }: { step: Step; recipe?: AnyRecipe }) {
  const timer = stepTimer(step, recipe);
  return (
    <Row>
      {recipe && (
        <Pill
          tone={recipeKind(recipe) === 'personal' ? 'personal' : 'reviewed'}
          icon="recipes"
          label={recipe.name}
        />
      )}
      {timer && <Pill tone="planned" icon="clock" label={timerLabel(timer)} />}
      {!!step.note && <Pill tone="skipped" icon="edit" label="Note" />}
    </Row>
  );
}
