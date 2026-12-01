import type { Routine } from '@/routines/store';

// The game: ticking off a routine earns energy toward the day's goal.

// Which routines were done on which day: { '2026-12-01': ['routine id', …] }.
export type DoneLog = Record<string, string[]>;

// Five energy per step, so a longer routine is worth more.
export const energyFor = (routine: Routine) => 5 * Math.max(1, routine.steps.length);

// A local calendar day, such as 2026-12-01.
export const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export function dayProgress(routines: Routine[], log: DoneLog, today: string) {
  const done = new Set(log[today] ?? []);
  const goal = routines.reduce((sum, item) => sum + energyFor(item), 0);
  const earned = routines
    .filter(item => done.has(item.id))
    .reduce((sum, item) => sum + energyFor(item), 0);
  const left = routines.filter(item => !done.has(item.id)).length;
  return { done, earned, goal, left, complete: routines.length > 0 && left === 0 };
}

// How far along the ritual: every day with a routine done counts, and today always counts.
export const dayNumber = (log: DoneLog, today: string) =>
  Object.keys(log).filter(key => key !== today && log[key].length > 0).length + 1;

// Ticks a routine done for the day, or unticks it.
export function toggle(log: DoneLog, today: string, id: string): DoneLog {
  const done = log[today] ?? [];
  const next = done.includes(id) ? done.filter(item => item !== id) : [...done, id];
  return { ...log, [today]: next };
}

// Ticks a routine done for the day; already done stays done.
export const markDone = (log: DoneLog, today: string, id: string): DoneLog =>
  (log[today] ?? []).includes(id) ? log : toggle(log, today, id);

export const ordinal = (n: number) => {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th');
  return `${n}${suffix}`;
};
