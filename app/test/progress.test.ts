import { dayKey, dayNumber, dayProgress, energyFor, ordinal, toggle } from '@/play/progress';
import { streak, upNext, weekProgress, weekTotals } from '@/play/stats';
import type { Routine } from '@/routines/store';

const morning: Routine = {
  id: 'a',
  name: 'Morning',
  steps: ['Cleanse', 'Mask', 'Moisturise'].map((name, i) => ({ id: `${i}`, name, minutes: 2 })),
};
const evening: Routine = { id: 'b', name: 'Evening', steps: [] };

test('a routine earns five energy per step, at least five', () => {
  expect(energyFor(morning)).toBe(15);
  expect(energyFor(evening)).toBe(5);
});

test("today's progress counts only routines that still exist", () => {
  const log = { '2026-12-01': ['a', 'deleted'] };
  expect(dayProgress([morning, evening], log, '2026-12-01')).toMatchObject({
    earned: 15,
    goal: 20,
    left: 1,
    complete: false,
  });
  const all = toggle(log, '2026-12-01', 'b');
  expect(dayProgress([morning, evening], all, '2026-12-01').complete).toBe(true);
  expect(dayProgress([], {}, '2026-12-01').complete).toBe(false);
});

test('ticking twice unticks', () => {
  const once = toggle({}, '2026-12-01', 'a');
  expect(toggle(once, '2026-12-01', 'a')['2026-12-01']).toEqual([]);
});

test('days of the ritual count active past days plus today', () => {
  const log = { '2026-11-29': ['a'], '2026-11-30': [], '2026-12-01': ['a'] };
  expect(dayNumber(log, '2026-12-01')).toBe(2);
  expect(dayNumber({}, '2026-12-01')).toBe(1);
});

test('labels', () => {
  expect([1, 2, 3, 4, 11, 12, 13, 21, 111].map(ordinal)).toEqual([
    '1st',
    '2nd',
    '3rd',
    '4th',
    '11th',
    '12th',
    '13th',
    '21st',
    '111th',
  ]);
  expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
});

test('a streak counts days in a row, and survives until today ends', () => {
  const today = new Date(2026, 11, 1, 20);
  expect(streak({ '2026-12-01': ['a'], '2026-11-30': ['a'], '2026-11-28': ['a'] }, today)).toBe(2);
  // Nothing yet today: yesterday's run still counts.
  expect(streak({ '2026-11-30': ['a'], '2026-11-29': ['b'] }, today)).toBe(2);
  expect(streak({ '2026-11-29': ['a'] }, today)).toBe(0);
});

test('the week shows each day due and done, and totals minutes so far', () => {
  const today = new Date(2026, 11, 1, 20); // Tuesday
  const weekdaysOnly: Routine = {
    ...morning,
    schedule: { days: [1, 2, 3, 4, 5], hour: 7, minute: 0 },
  };
  const week = weekProgress([weekdaysOnly, evening], { '2026-11-30': ['a', 'b'] }, today);
  expect(week.map(d => [d.due, d.done, d.today, d.future])).toEqual([
    [2, 2, false, false],
    [2, 0, true, false],
    [2, 0, false, true],
    [2, 0, false, true],
    [2, 0, false, true],
    [1, 0, false, true],
    [1, 0, false, true],
  ]);
  expect(
    weekTotals([morning, evening], { '2026-11-30': ['a', 'b'], '2026-12-01': ['a'] }, today),
  ).toEqual({
    done: 3,
    minutes: 12,
  });
});

test('up next is the earliest routine still ahead, else the earliest left', () => {
  const at = (id: string, hour: number): Routine => ({
    id,
    name: id,
    steps: [],
    schedule: { days: [2], hour, minute: 0 },
  });
  const routines = [at('night', 21), at('morning', 7), at('noon', 12)];
  expect(upNext(routines, new Set(), new Date(2026, 11, 1, 10))?.id).toBe('noon');
  expect(upNext(routines, new Set(['noon']), new Date(2026, 11, 1, 10))?.id).toBe('night');
  expect(upNext(routines, new Set(['night']), new Date(2026, 11, 1, 22))?.id).toBe('morning');
  expect(upNext(routines, new Set(['night', 'morning', 'noon']), new Date())).toBeUndefined();
});
