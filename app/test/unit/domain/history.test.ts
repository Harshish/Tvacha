import {
  nextOccurrence,
  recordOccurrence,
  sortedHistory,
  streak,
  weekSummary,
} from '@/domain/history';
import { emptyPlan } from '@/domain/plan';
import { blankRoutine } from '@/domain/routines';
import type { Occurrence, Plan, Routine } from '@/domain/types';

// Monday 4 January 2027, local time.
const monday = new Date(2027, 0, 4, 9);
const daily: Routine = {
  ...blankRoutine(1),
  name: 'Daily',
  steps: ['a'],
  days: [0, 1, 2, 3, 4, 5, 6],
};
const record = (
  date: string,
  status: Occurrence['status'] = 'Completed',
  routineId = 1,
): Occurrence => ({
  routineId,
  date,
  time: '20:00',
  name: 'Daily',
  status,
  steps: [],
});
const plan = (history: Occurrence[] = [], routines = [daily]): Plan => ({
  ...emptyPlan,
  routines,
  history,
});

describe('recordOccurrence', () => {
  it('records today once, newest first, with the steps as followed', () => {
    const steps = [{ id: 'a', name: 'A', note: 'n' }];
    const result = recordOccurrence(plan([record('2027-01-03')]), daily, 'Skipped', monday, steps);
    expect(result?.occurrence).toEqual({ ...record('2027-01-04', 'Skipped'), steps });
    expect(result?.plan.history.map(h => h.date)).toEqual(['2027-01-04', '2027-01-03']);
    expect(recordOccurrence(result!.plan, daily, 'Completed', monday, steps)).toBeUndefined();
  });

  it('refuses a day the routine is not scheduled', () =>
    expect(
      recordOccurrence(plan(), { ...daily, days: [2] }, 'Completed', monday, []),
    ).toBeUndefined());
});

describe('nextOccurrence', () => {
  it('skips a recorded today', () =>
    expect(nextOccurrence(plan([record('2027-01-04')]), daily, monday)).toEqual(
      new Date(2027, 0, 5, 9),
    ));

  it('needs days and steps', () => {
    expect(nextOccurrence(plan(), { ...daily, days: [] }, monday)).toBeUndefined();
    expect(nextOccurrence(plan(), { ...daily, steps: [] }, monday)).toBeUndefined();
  });
});

describe('streak', () => {
  it('counts back from today, or from yesterday before today is done', () => {
    const history = [record('2027-01-02'), record('2027-01-03'), record('2027-01-04')];
    expect(streak(history, monday)).toBe(3);
    expect(streak(history.slice(0, 2), monday)).toBe(2);
  });

  it('breaks on a skipped day', () =>
    expect(streak([record('2027-01-02'), record('2027-01-03', 'Skipped')], monday)).toBe(0));
});

it('sorts history newest first without changing the original', () => {
  const history = [record('2027-01-01'), record('2027-01-03'), record('2027-01-02')];
  expect(sortedHistory(history).map(h => h.date)).toEqual([
    '2027-01-03',
    '2027-01-02',
    '2027-01-01',
  ]);
  expect(history[0].date).toBe('2027-01-01');
});

describe('weekSummary', () => {
  const twice: Routine = { ...daily, id: 2, name: 'Twice', days: [1, 3] };

  it('runs Monday to Sunday and marks each day', () => {
    const wednesday = new Date(2027, 0, 6, 12);
    const week = weekSummary(
      [daily, twice],
      [record('2027-01-04'), record('2027-01-04', 'Completed', 2), record('2027-01-05', 'Skipped')],
      wednesday,
    );
    expect(week.map(d => d.key)).toEqual([
      '2027-01-04',
      '2027-01-05',
      '2027-01-06',
      '2027-01-07',
      '2027-01-08',
      '2027-01-09',
      '2027-01-10',
    ]);
    expect(week.map(d => d.state)).toEqual([
      'done',
      'skipped',
      'planned',
      'planned',
      'planned',
      'planned',
      'planned',
    ]);
  });

  it('tells partial, missed and free days apart', () => {
    const friday = new Date(2027, 0, 8, 12);
    const week = weekSummary([twice], [record('2027-01-04', 'Completed', 2)], friday);
    expect(week[0]).toMatchObject({ state: 'done', done: 1, scheduled: 1 });
    expect(week[1].state).toBe('free');
    expect(week[2].state).toBe('missed');
    const partial = weekSummary([daily, twice], [record('2027-01-04')], friday);
    expect(partial[0]).toMatchObject({ state: 'partial', done: 1, scheduled: 2 });
  });
});
