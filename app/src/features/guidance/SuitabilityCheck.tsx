import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { answerCheck, currentQuestion, startCheck, type Answer } from '@/domain/suitability';
import type { ReviewedStarter } from '@/domain/types';
import { Reveal } from '@/motion';
import { tint, usePalette } from '@/theme';
import { Button, Card, Copy, Eyebrow, Heading, Label, Notice, Row } from '@/ui';

// Asks the suitability questions one at a time, then previews the starter or explains why it isn't offered.
export function SuitabilityCheck({
  starter,
  saving,
  create,
  adopt,
  preview,
}: {
  starter: ReviewedStarter;
  saving: boolean;
  create: () => void;
  adopt: () => void;
  preview: ReactNode;
}) {
  const [check, setCheck] = useState(startCheck);
  const { text: question, position, total } = currentQuestion(check, starter.exclusions);
  const answer = (value: Answer) =>
    setCheck(current => answerCheck(current, value, starter.exclusions));
  const ended = check.stage === 'no-fit' || check.stage === 'care';

  return (
    <>
      <View style={{ gap: 8 }}>
        <Eyebrow label="Suitability check" />
        <Heading size="xl">Reviewed routine</Heading>
      </View>
      {question !== undefined && (
        <Reveal key={`${check.stage}:${check.index}`}>
          <Card>
            <View style={s.head}>
              <Label icon="book">{`Question ${position + 1} of ${total}`}</Label>
              <Progress position={position} total={total} />
            </View>
            <Heading size="sm">{question}</Heading>
            <Row>
              <Button label="Yes" onPress={() => answer('yes')} />
              <Button label="No" onPress={() => answer('no')} />
              <Button label="Not sure" variant="ghost" onPress={() => answer('unsure')} />
            </Row>
          </Card>
        </Reveal>
      )}
      {check.stage === 'no-fit' && (
        <Notice>
          No reviewed preparation fits your answers. You can still make a personal routine.
        </Notice>
      )}
      {check.stage === 'care' && (
        <Notice>
          No preparation is recommended. Talk with a healthcare professional about your symptoms.
        </Notice>
      )}
      {ended && (
        <Row>
          <Button label="Create my routine" primary="add" onPress={create} />
        </Row>
      )}
      {check.stage === 'preview' && (
        <>
          <Heading size="lg">{starter.name}</Heading>
          {starter.exclusions.length > 0 && (
            <Card>
              <Label icon="alert">Suitability questions for this preparation</Label>
              {starter.exclusions.map((text, i) => (
                <Copy key={i}>{text}</Copy>
              ))}
            </Card>
          )}
          {preview}
          <Button
            label="Use reviewed routine"
            icon="check"
            variant="solid"
            block
            disabled={saving}
            onPress={adopt}
          />
        </>
      )}
    </>
  );
}

// Dots for the questions, the current one drawn long.
function Progress({ position, total }: { position: number; total: number }) {
  const t = usePalette();
  return (
    <View aria-hidden style={{ flexDirection: 'row', gap: 6 }}>
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={{
            width: i === position ? 18 : 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: i <= position ? t.ink : tint(t.sand, 0.6),
          }}
        />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
});
