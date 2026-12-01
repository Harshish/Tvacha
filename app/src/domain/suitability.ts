// The suitability check before a reviewed starter is offered: two fixed questions, then the starter's own
// exclusion questions. Any doubt ends the check without a preparation.

export type Stage = 'dry' | 'concerns' | 'exclusions' | 'preview' | 'no-fit' | 'care';
export type Answer = 'yes' | 'no' | 'unsure';
export type Check = { stage: Stage; index: number };

export const startCheck: Check = { stage: 'dry', index: 0 };

const fixedQuestions = {
  dry: 'Are you looking for cosmetic guidance for dry-feeling skin?',
  concerns: 'Do you have symptoms you are concerned about, beyond dry feel alone?',
};

export function answerCheck({ stage, index }: Check, answer: Answer, exclusions: string[]): Check {
  switch (stage) {
    case 'dry':
      return { stage: answer === 'yes' ? 'concerns' : 'no-fit', index };
    case 'concerns':
      if (answer !== 'no') return { stage: 'care', index };
      return { stage: exclusions.length ? 'exclusions' : 'preview', index };
    case 'exclusions':
      if (answer !== 'no') return { stage: 'no-fit', index };
      return index + 1 < exclusions.length
        ? { stage, index: index + 1 }
        : { stage: 'preview', index };
    default:
      return { stage, index };
  }
}

// The question to ask now, with its 0-based position out of `total`; undefined once the check has ended.
export function currentQuestion({ stage, index }: Check, exclusions: string[]) {
  const total = 2 + exclusions.length;
  const position =
    stage === 'dry' ? 0 : stage === 'concerns' ? 1 : stage === 'exclusions' ? 2 + index : total;
  const text =
    stage === 'dry' || stage === 'concerns'
      ? fixedQuestions[stage]
      : stage === 'exclusions'
        ? exclusions[index]
        : undefined;
  return { text, position, total };
}
