import { emptyPlan } from '@/domain/plan';
import { adoptStarter, approvedStarter, starterRecipes, starterSteps } from '@/domain/starter';
import { answerCheck, currentQuestion, startCheck, type Answer } from '@/domain/suitability';
import type { Plan, ReviewedStarter } from '@/domain/types';

import { fixtureStarter } from '../../fixtures/reviewedStarter';

describe('approvedStarter', () => {
  it('passes a complete, approved starter', () =>
    expect(approvedStarter(fixtureStarter)).toBe(fixtureStarter));

  it.each<[string, (s: ReviewedStarter) => ReviewedStarter]>([
    ['without sign-off', s => ({ ...s, safetySignOff: ' ' })],
    ['without source verification', s => ({ ...s, sourceVerification: '' })],
    ['with a blank exclusion', s => ({ ...s, exclusions: [' '] })],
    ['without any recipe', s => ({ ...s, steps: [{ name: 'Step' }] })],
    [
      'with a recipe outside reviewed ids',
      s => ({
        ...s,
        steps: [{ ...s.steps[0], recipe: { ...s.steps[0].recipe!, id: 'personal:1' } }],
      }),
    ],
    [
      'with an empty review',
      s => ({
        ...s,
        steps: [
          {
            ...s.steps[0],
            recipe: {
              ...s.steps[0].recipe!,
              review: { ...s.steps[0].recipe!.review, humanEvidence: '' },
            },
          },
        ],
      }),
    ],
  ])('rejects one %s', (_, change) => expect(approvedStarter(change(fixtureStarter))).toBeNull());

  it('rejects none', () => expect(approvedStarter(null)).toBeNull());
});

it('shows the starter as steps and lists its recipes', () => {
  const [step] = starterSteps(fixtureStarter);
  expect(step).toMatchObject({ id: 'starter:0', name: 'Fixture step', recipeId: 'reviewed:qa:v1' });
  expect(starterRecipes(fixtureStarter).map(r => r.id)).toEqual(['reviewed:qa:v1']);
  expect(starterRecipes(null)).toEqual([]);
});

describe('adoptStarter', () => {
  it('adds an unscheduled routine with fresh steps', () => {
    const { plan, routine, renamed } = adoptStarter(emptyPlan, fixtureStarter);
    expect(routine).toMatchObject({
      id: 1,
      name: 'Reviewed dry-feel fixture',
      days: [],
      reminder: false,
    });
    expect(plan.steps).toHaveLength(1);
    expect(plan.steps[0]).toMatchObject({ name: 'Fixture step', recipeId: 'reviewed:qa:v1' });
    expect(renamed).toEqual([]);
  });

  it('renames around a personal step of the same name, then reuses its own step', () => {
    const mine: Plan = {
      ...emptyPlan,
      steps: [{ id: 'mine', name: 'fixture step', note: 'My way' }],
    };
    const first = adoptStarter(mine, fixtureStarter);
    expect(first.renamed).toEqual(['Fixture step is Fixture step (2)']);
    const second = adoptStarter(first.plan, fixtureStarter);
    expect(second.routine.name).toBe('Reviewed dry-feel fixture (2)');
    expect(second.routine.steps).toEqual(first.routine.steps);
    expect(second.renamed).toEqual([]);
  });
});

describe('suitability check', () => {
  const exclusions = ['First?', 'Second?'];
  const run = (...answers: Answer[]) =>
    answers.reduce((check, a) => answerCheck(check, a, exclusions), startCheck);

  it('asks the fixed questions, then each exclusion', () => {
    expect(currentQuestion(startCheck, exclusions)).toMatchObject({ position: 0, total: 4 });
    expect(currentQuestion(run('yes', 'no'), exclusions)).toEqual({
      text: 'First?',
      position: 2,
      total: 4,
    });
    expect(currentQuestion(run('yes', 'no', 'no'), exclusions)).toEqual({
      text: 'Second?',
      position: 3,
      total: 4,
    });
  });

  it.each<[Answer[], string]>([
    [['no'], 'no-fit'],
    [['unsure'], 'no-fit'],
    [['yes', 'yes'], 'care'],
    [['yes', 'unsure'], 'care'],
    [['yes', 'no', 'yes'], 'no-fit'],
    [['yes', 'no', 'no', 'unsure'], 'no-fit'],
    [['yes', 'no', 'no', 'no'], 'preview'],
  ])('%p ends at %p', (answers, stage) => {
    const check = run(...answers);
    expect(check.stage).toBe(stage);
    expect(currentQuestion(check, exclusions).text).toBeUndefined();
  });

  it('skips straight to the preview without exclusions', () =>
    expect(answerCheck(answerCheck(startCheck, 'yes', []), 'no', []).stage).toBe('preview'));
});
