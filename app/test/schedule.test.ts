import {
  addTime,
  formatClock,
  pause,
  resume,
  spokenClock,
  startClock,
  timeLeft,
} from '@/routines/clock';
import { routineGlyph, stepGlyph } from '@/routines/glyphs';
import {
  daysLabel,
  dueOn,
  formatTime,
  scheduleLabel,
  shiftTime,
  toggleDay,
  weekDates,
  weekRange,
} from '@/routines/schedule';
import type { Routine } from '@/routines/store';

test('days read as a phrase where one fits', () => {
  expect(daysLabel([0, 1, 2, 3, 4, 5, 6])).toBe('Every day');
  expect(daysLabel([5, 1, 2, 4, 3])).toBe('Weekdays');
  expect(daysLabel([6, 0])).toBe('Weekends');
  expect(daysLabel([0, 1, 3])).toBe('Mon, Wed, Sun');
});

test('toggling days keeps them in week order', () => {
  expect(toggleDay([3, 0], 1)).toEqual([1, 3, 0]);
  expect(toggleDay([1, 3], 3)).toEqual([1]);
});

test('reminder times wrap around midnight', () => {
  expect(shiftTime({ days: [], hour: 23, minute: 55 }, 10)).toMatchObject({ hour: 0, minute: 5 });
  expect(shiftTime({ days: [], hour: 0, minute: 30 }, -60)).toMatchObject({ hour: 23, minute: 30 });
  expect(formatTime(0, 5)).toBe('12:05 AM');
  expect(formatTime(13, 30)).toBe('1:30 PM');
});

test('a routine without days is due every day and has no reminder', () => {
  const tuesday = new Date(2026, 11, 1);
  const routine: Routine = { id: '1', name: 'Morning', steps: [] };
  expect(dueOn(routine, tuesday)).toBe(true);
  expect(scheduleLabel(routine.schedule)).toBeUndefined();
  expect(dueOn({ ...routine, schedule: { days: [], hour: 7, minute: 0 } }, tuesday)).toBe(true);
  expect(dueOn({ ...routine, schedule: { days: [2], hour: 7, minute: 0 } }, tuesday)).toBe(true);
  expect(dueOn({ ...routine, schedule: { days: [3], hour: 7, minute: 0 } }, tuesday)).toBe(false);
  expect(scheduleLabel({ days: [2], hour: 7, minute: 0 })).toBe('Tue · 7:00 AM');
});

test('the clock pauses, resumes and takes extra time after running out', () => {
  let clock = startClock(2, 0);
  expect(timeLeft(clock, 30_000)).toBe(90_000);
  clock = pause(clock, 30_000);
  expect(timeLeft(clock, 999_999)).toBe(90_000);
  clock = resume(clock, 100_000);
  expect(timeLeft(clock, 190_000)).toBe(0);
  clock = addTime(clock, 60_000, 200_000);
  expect(timeLeft(clock, 200_000)).toBe(60_000);
  expect(formatClock(61_500)).toBe('1:02');
  expect(formatClock(0)).toBe('0:00');
  expect(spokenClock(61_000)).toBe('1 minute 1 second');
});

test('steps and routines get a picture from their name or time', () => {
  expect(stepGlyph('Oil cleanse')).toBe('drop');
  expect(stepGlyph('Rose water mist')).toBe('mist');
  expect(stepGlyph('Lip balm')).toBe('lipstick');
  expect(stepGlyph('Ubtan scrub')).toBe('scrub');
  expect(stepGlyph('Something new')).toBe('leaf');
  expect(routineGlyph({ name: 'Any', schedule: { days: [1], hour: 21, minute: 0 } })).toBe('moon');
  expect(routineGlyph({ name: 'Morning glow' })).toBe('sunrise');
});

test("the day picker shows this week's dates, Monday first", () => {
  // Tuesday 1 December 2026: the week runs from Monday 30 November.
  const dates = weekDates(new Date(2026, 11, 1, 9));
  expect(dates.map(d => [d.day, d.date.getDate()])).toEqual([
    [1, 30],
    [2, 1],
    [3, 2],
    [4, 3],
    [5, 4],
    [6, 5],
    [0, 6],
  ]);
  expect(weekRange(dates.map(d => d.date))).toBe('Nov 30 to Dec 6');
  expect(weekRange(weekDates(new Date(2026, 11, 9)).map(d => d.date))).toBe('Dec 7 to 13');
});
