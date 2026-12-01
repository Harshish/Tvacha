import { clock, parseClock, stepTimer, timerAt, timerLabel } from '@/domain/timer';

describe('parseClock', () => {
  it.each([
    ['0:30', 30],
    ['10:00', 600],
    ['45', 45],
    [' 1:05 ', 65],
    ['99:59', 5999],
  ])('reads %p as %p seconds', (text, seconds) => expect(parseClock(text)).toBe(seconds));

  it.each(['', '1:60', '1:5:0', 'abc', '100:00', '-1'])('rejects %p', text =>
    expect(parseClock(text)).toBeUndefined(),
  );
});

it('formats seconds as m:ss', () => {
  expect(clock(0)).toBe('0:00');
  expect(clock(65)).toBe('1:05');
  expect(clock(600)).toBe('10:00');
});

describe('timerAt', () => {
  const timer = { on: 30, rest: 10, reps: 2 };

  it('walks on, rest, on, then done with no rest after the last rep', () => {
    expect(timerAt(timer, 0)).toEqual({ rep: 1, phase: 'on', left: 30 });
    expect(timerAt(timer, 33)).toEqual({ rep: 1, phase: 'rest', left: 7 });
    expect(timerAt(timer, 40)).toEqual({ rep: 2, phase: 'on', left: 30 });
    expect(timerAt(timer, 70)).toEqual({ rep: 2, phase: 'done', left: 0 });
    expect(timerAt(timer, 1000)).toEqual({ rep: 2, phase: 'done', left: 0 });
  });
});

it('labels a single rep by its time and repeats by count, on and rest', () => {
  expect(timerLabel({ on: 600, rest: 0, reps: 1 })).toBe('10:00');
  expect(timerLabel({ on: 30, rest: 10, reps: 2 })).toBe('2 × 0:30 on, 0:10 rest');
  expect(timerLabel({ on: 30, rest: 0, reps: 3 })).toBe('3 × 0:30');
});

describe('stepTimer', () => {
  const recipe = { id: 'r', name: 'R', ingredients: [], instructions: '', leaveOn: 300 };
  const step = { id: 's', name: 'S', note: '' };

  it("falls back to the recipe's leave-on time", () =>
    expect(stepTimer(step, recipe)).toEqual({ on: 300, rest: 0, reps: 1 }));

  it("prefers the step's own timer", () => {
    const timer = { on: 60, rest: 5, reps: 2 };
    expect(stepTimer({ ...step, timer }, recipe)).toBe(timer);
  });

  it('has none without either', () => expect(stepTimer(step)).toBeUndefined());
});
