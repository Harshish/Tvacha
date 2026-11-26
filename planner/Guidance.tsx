import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { tint, usePalette } from './brand';
import { Eyebrow } from './Journal';
import { Reveal } from './motion';
import type { Occurrence, ReviewedStarter } from './planner';
import { Button, Card, Copy, Heading, Label, Notice, Row } from './ui';

export function approvedStarter(starter: ReviewedStarter | null) {
  if (!starter?.approved || !starter.name.trim() || !starter.sourceVerification.trim() || !starter.safetySignOff.trim() ||
    starter.exclusions.some(question => !question.trim()) || !starter.steps.some(step => step.recipe) ||
    starter.steps.some(({ name, recipe }) => !name.trim() || (recipe && (!recipe.id.startsWith('reviewed:') || !recipe.name.trim() ||
      ![recipe.review.traditionalUse, recipe.review.humanEvidence, recipe.review.stopInstructions].every(text => text.trim()))))) return null;
  return starter;
}

export const starterSteps = (starter: ReviewedStarter): Occurrence['steps'] => starter.steps.map(({ name, recipe }, i) => ({
  id: `starter:${i}`, name, note: '', recipeId: recipe?.id, recipe,
}));

export default function Guidance({ starter, saving, create, adopt, preview }: {
  starter: ReviewedStarter; saving: boolean; create: () => void; adopt: () => void; preview: ReactNode;
}) {
  const [stage, setStage] = useState<'dry' | 'concerns' | 'exclusions' | 'preview' | 'no-fit' | 'care'>('dry');
  const [index, setIndex] = useState(0);
  const t = usePalette();
  const total = 2 + starter.exclusions.length;
  const position = stage === 'dry' ? 0 : stage === 'concerns' ? 1 : stage === 'exclusions' ? 2 + index : total;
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
    <View style={{ gap: 8 }}>
      <Eyebrow label="Suitability check" />
      <Heading size="xl">Reviewed routine</Heading>
    </View>
    {question !== undefined && <Reveal key={`${stage}:${index}`}><Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <Label icon="book">{`Question ${position + 1} of ${total}`}</Label>
        <View aria-hidden style={{ flexDirection: 'row', gap: 6 }}>{Array.from({ length: total }, (_, i) =>
          <View key={i} style={{ width: i === position ? 18 : 8, height: 8, borderRadius: 4,
            backgroundColor: i <= position ? t.ink : tint(t.sand, 0.6) }} />)}</View>
      </View>
      <Heading size="sm">{question}</Heading>
      <Row>
        <Button label="Yes" onPress={() => answer('yes')} />
        <Button label="No" onPress={() => answer('no')} />
        <Button label="Not sure" variant="ghost" onPress={() => answer('unsure')} />
      </Row>
    </Card></Reveal>}
    {stage === 'no-fit' && <Notice>No reviewed preparation fits your answers. You can still make a personal routine.</Notice>}
    {stage === 'care' && <Notice>No preparation is recommended. Talk with a healthcare professional about your symptoms.</Notice>}
    {(stage === 'no-fit' || stage === 'care') && <Row><Button label="Create my routine" primary="add" onPress={create} /></Row>}
    {stage === 'preview' && <>
      <Heading size="lg">{starter.name}</Heading>
      {starter.exclusions.length > 0 && <Card><Label icon="alert">Suitability questions for this preparation</Label>
        {starter.exclusions.map((text, i) => <Copy key={i}>{text}</Copy>)}
      </Card>}
      {preview}
      <Button label="Use reviewed routine" icon="check" variant="solid" block disabled={saving} onPress={adopt} />
    </>}
  </>;
}
