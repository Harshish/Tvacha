import { stepDraft, stepSuggestions, validateStep, type StepDraft } from '@/domain/steps';
import type { Step } from '@/domain/types';

const library: Step[] = [
  { id: 's1', name: 'Cleanse', note: '' },
  { id: 's2', name: 'Oil cleanse', note: 'Gently' },
  { id: 's3', name: 'Mask', note: '', timer: { on: 600, rest: 0, reps: 1 } },
];
const draft = (patch: Partial<StepDraft>): StepDraft => ({ ...stepDraft(), ...patch });

it('starts a new step with an untimed one-minute default', () =>
  expect(stepDraft()).toEqual({
    name: '',
    note: '',
    recipeId: undefined,
    timed: false,
    on: '1:00',
    rest: '0:15',
    reps: '1',
  }));

it('fills the form from an existing timer', () =>
  expect(stepDraft(library[2])).toMatchObject({
    timed: true,
    on: '10:00',
    rest: '0:00',
    reps: '1',
  }));

it('suggests library steps by part of their name, ignoring case', () => {
  expect(stepSuggestions(library, ' CLEAN').map(s => s.id)).toEqual(['s1', 's2']);
  expect(stepSuggestions(library, '  ')).toEqual([]);
});

describe('validateStep', () => {
  it('trims and keeps a timer only when timed', () => {
    const result = validateStep(draft({ name: ' Rinse ', note: ' cool ', on: '0:30' }), library);
    expect(result.step).toMatchObject({ name: 'Rinse', note: 'cool' });
    expect(result.step).not.toHaveProperty('timer');
    expect(result.step?.id).toMatch(/^step:/);
  });

  it('builds a timer, with rest only between reps', () => {
    expect(
      validateStep(
        draft({ name: 'Massage', timed: true, on: '0:30', rest: '0:10', reps: '2' }),
        library,
      ).step?.timer,
    ).toEqual({ on: 30, rest: 10, reps: 2 });
    expect(
      validateStep(
        draft({ name: 'Massage', timed: true, on: '0:30', rest: 'x', reps: '1' }),
        library,
      ).step?.timer,
    ).toEqual({ on: 30, rest: 0, reps: 1 });
  });

  it('offers the existing step when a new name clashes', () =>
    expect(validateStep(draft({ name: ' cleanse ' }), library)).toEqual({
      error: 'A step named “Cleanse” already exists.',
      existing: library[0],
    }));

  it('lets an edited step keep its own name, but not take another', () => {
    expect(validateStep(draft({ name: 'Cleanse' }), library, library[0]).step?.id).toBe('s1');
    expect(validateStep(draft({ name: 'Mask' }), library, library[0])).toEqual({
      error: 'A step named “Mask” already exists.',
      existing: undefined,
    });
  });

  it.each<[Partial<StepDraft>, string]>([
    [{ name: '' }, 'Give the step a name.'],
    [{ name: 'T', timed: true, reps: '0' }, 'Enter reps from 1 to 20.'],
    [{ name: 'T', timed: true, reps: '21' }, 'Enter reps from 1 to 20.'],
    [{ name: 'T', timed: true, reps: '1.5' }, 'Enter reps from 1 to 20.'],
    [{ name: 'T', timed: true, on: '0:00' }, 'Enter an on-time in m:ss, longer than 0:00.'],
    [
      { name: 'T', timed: true, reps: '2', rest: '1:99' },
      'Enter a rest-time in m:ss, such as 0:15.',
    ],
  ])('rejects %p', (patch, error) =>
    expect(validateStep(draft(patch), library)).toMatchObject({ error }),
  );
});
