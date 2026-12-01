import type { ReviewedStarter } from '@/domain/types';

// UI QA only. Fictional content; never import it in a release build.
export const fixtureStarter: ReviewedStarter = {
  approved: true,
  sourceVerification: 'QA only: fictional source record',
  safetySignOff: 'QA only: fictional sign-off record',
  name: 'Reviewed dry-feel fixture',
  exclusions: ['Do you have the fixture sensitivity?'],
  steps: [
    {
      name: 'Fixture step',
      recipe: {
        id: 'reviewed:qa:v1',
        name: 'Fixture preparation',
        instructions: 'QA placeholder. Do not prepare or apply.',
        ingredients: [{ name: 'Fixture ingredient', amount: '' }],
        review: {
          traditionalUse: 'QA summary of traditional use.',
          humanEvidence: 'QA summary of human evidence.',
          stopInstructions: 'QA placeholder. Do not use this preparation.',
        },
      },
    },
  ],
};
