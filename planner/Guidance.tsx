import { useState, type ReactNode } from 'react';
import type { Occurrence, ReviewedStarter } from './planner';
import { Button, Card, Copy, Heading, Notice, Row } from './ui';

export function approvedStarter(starter: ReviewedStarter | null) {
  if (!starter?.approved || !starter.name.trim() || !starter.sourceVerification.trim() || !starter.safetySignOff.trim() ||
    starter.exclusions.some(question => !question.trim()) || !starter.steps.some(step => step.recipe) ||
    starter.steps.some(({ name, recipe }) => !name.trim() || (recipe && (!recipe.id.startsWith('reviewed:') || !recipe.name.trim() ||
      ![recipe.review.traditionalUse, recipe.review.humanEvidence, recipe.review.stopInstructions].every(text => text.trim()))))) return null;
  return starter;
}

export const starterSteps = (starter: ReviewedStarter): Occurrence['steps'] => starter.steps.map(({ name, recipe }, i) => ({
  id: i + 1, name, note: '', recipeId: recipe?.id, recipe,
}));

export default function Guidance({ starter, saving, create, adopt, preview }: {
  starter: ReviewedStarter; saving: boolean; create: () => void; adopt: () => void; preview: ReactNode;
}) {
  const [stage, setStage] = useState<'dry' | 'concerns' | 'exclusions' | 'preview' | 'no-fit' | 'care'>('dry');
  const [index, setIndex] = useState(0);
  const question = stage === 'dry' ? 'Are you looking for cosmetic guidance for dry-feeling skin?'
    : stage === 'concerns' ? 'Do you have symptoms you are concerned about, beyond dry feel alone?'
      : stage === 'exclusions' ? starter.exclusions[index] : undefined;

  function answer(value: 'yes' | 'no' | 'unsure') {
    if (stage === 'dry') setStage(value === 'yes' ? 'concerns' : 'no-fit');
    if (stage === 'concerns') setStage(value !== 'no' ? 'care' : starter.exclusions.length ? 'exclusions' : 'preview');
    if (stage === 'exclusions') {
      if (value !== 'no') setStage('no-fit');
      else if (index + 1 < starter.exclusions.length) setIndex(index + 1);
      else setStage('preview');
    }
  }

  return <>
    <Heading>Reviewed routine</Heading>
    {question !== undefined && <Card><Copy>{question}</Copy><Row>
      <Button label="Yes" onPress={() => answer('yes')} />
      <Button label="No" onPress={() => answer('no')} />
      <Button label="Not sure" onPress={() => answer('unsure')} />
    </Row></Card>}
    {stage === 'no-fit' && <Notice>No reviewed preparation fits your answers. You can still make a personal routine.</Notice>}
    {stage === 'care' && <Notice>No preparation is recommended. Talk with a healthcare professional about your symptoms.</Notice>}
    {(stage === 'no-fit' || stage === 'care') && <Button label="Create my routine" onPress={create} />}
    {stage === 'preview' && <>
      <Heading>{starter.name}</Heading>
      {starter.exclusions.length > 0 && <Card><Copy>Suitability questions for this preparation</Copy>
        {starter.exclusions.map((text, i) => <Copy key={i}>{text}</Copy>)}
      </Card>}
      {preview}
      <Button label="Use reviewed routine" disabled={saving} onPress={adopt} />
    </>}
  </>;
}
