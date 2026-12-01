import { emptyPlan, nextRoutineId, prune } from '@/domain/plan';
import {
  blankRoutine,
  dayLabel,
  deleteRoutine,
  insertStep,
  moveStep,
  removeStepAt,
  scheduleLabel,
  validateRoutine,
} from '@/domain/routines';
import type { Plan, Routine, Step } from '@/domain/types';

const step = (id: string, name = id): Step => ({ id, name, note: '' });
const routine = (id: number, steps: string[], patch: Partial<Routine> = {}): Routine => ({
  ...blankRoutine(id),
  name: `Routine ${id}`,
  steps,
  ...patch,
});
const plan = (patch: Partial<Plan>): Plan => ({ ...emptyPlan, ...patch });

describe('labels', () => {
  it('lists days Monday first, with the time', () => {
    const item = routine(1, [], { days: [0, 3, 1], time: '07:30' });
    expect(dayLabel(item)).toBe('Mon, Wed, Sun');
    expect(scheduleLabel(item)).toBe('Mon, Wed, Sun · 07:30');
  });

  it('says when a routine is not scheduled', () =>
    expect(scheduleLabel(routine(1, []))).toBe('Not scheduled'));
});

describe('validateRoutine', () => {
  const others = [routine(2, [], { name: 'Morning' })];

  it('trims the name', () =>
    expect(validateRoutine(routine(1, [], { name: '  Evening ' }), others)).toEqual({
      routine: routine(1, [], { name: 'Evening' }),
    }));

  it.each<[string, Partial<Routine>, string]>([
    ['a missing name', { name: ' ' }, 'Give the routine a name.'],
    [
      'a taken name, ignoring case',
      { name: ' MORNING ' },
      'A routine named “MORNING” already exists.',
    ],
    [
      'a bad time',
      { name: 'E', time: '25:00' },
      'Enter a time in 24-hour HH:MM format, such as 20:00.',
    ],
    [
      'a reminder without days',
      { name: 'E', reminder: true },
      'Choose at least one day for the reminder.',
    ],
  ])('rejects %s', (_, patch, error) =>
    expect(validateRoutine(routine(1, [], patch), others)).toEqual({ error }),
  );
});

describe('step order', () => {
  const steps = [step('a'), step('b'), step('c')];
  const item = routine(1, ['a', 'b']);
  const base = plan({ routines: [item], steps });

  it('inserts at a position and adds a new library step', () => {
    const next = insertStep(base, item, 'c', 1, undefined);
    expect(next.routines[0].steps).toEqual(['a', 'c', 'b']);
    const fresh = step('d');
    expect(insertStep(base, item, 'd', 0, fresh).steps.map(s => s.id)).toEqual(['a', 'b', 'd']);
  });

  it('swaps with a neighbour', () =>
    expect(moveStep(base, item, 0, 1).routines[0].steps).toEqual(['b', 'a']));

  it('removes one position and forgets steps no routine lists', () => {
    const next = removeStepAt(base, item, 0);
    expect(next.routines[0].steps).toEqual(['b']);
    expect(next.steps.map(s => s.id)).toEqual(['b']);
  });
});

describe('deleteRoutine', () => {
  it('keeps steps another routine still lists', () => {
    const next = deleteRoutine(
      plan({
        routines: [routine(1, ['a', 'b']), routine(2, ['a'])],
        steps: [step('a'), step('b')],
      }),
      1,
    );
    expect(next.routines.map(r => r.id)).toEqual([2]);
    expect(next.steps.map(s => s.id)).toEqual(['a']);
  });
});

it('never reuses an id that history still refers to', () => {
  const recorded = plan({
    routines: [routine(1, [])],
    history: [
      {
        routineId: 5,
        date: '2027-01-04',
        time: '20:00',
        name: 'Old',
        status: 'Completed',
        steps: [],
      },
    ],
  });
  expect(nextRoutineId(recorded)).toBe(6);
  expect(nextRoutineId(emptyPlan)).toBe(1);
});

it('prune leaves listed steps alone', () => {
  const kept = plan({ routines: [routine(1, ['a', 'a'])], steps: [step('a')] });
  expect(prune(kept)).toEqual(kept);
});
