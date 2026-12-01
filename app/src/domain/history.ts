import { addDays, dateKey } from './calendar';
import { isScheduledOn } from './routines';
import type { Occurrence, OccurrenceStatus, Plan, ResolvedStep, Routine } from './types';

export const occurrenceKey = (item: Occurrence) => `${item.routineId}:${item.date}`;

export const occurrenceFor = (plan: Plan, routineId: number, date: string) =>
  plan.history.find(item => item.routineId === routineId && item.date === date);

// Newest first.
export const sortedHistory = (history: Occurrence[]) =>
  [...history].sort((a, b) => b.date.localeCompare(a.date));

// Records today's occurrence of a routine as followed, with its steps copied as they are now.
// Undefined when the routine is not scheduled `at` that weekday or that day is already recorded.
export function recordOccurrence(
  plan: Plan,
  routine: Routine,
  status: OccurrenceStatus,
  at: Date,
  steps: ResolvedStep[],
): { plan: Plan; occurrence: Occurrence } | undefined {
  const date = dateKey(at);
  if (!isScheduledOn(routine, at) || occurrenceFor(plan, routine.id, date)) return undefined;
  const occurrence: Occurrence = {
    routineId: routine.id,
    date,
    time: routine.time,
    name: routine.name,
    status,
    steps,
  };
  return { plan: { ...plan, history: [occurrence, ...plan.history] }, occurrence };
}

// The first day within the next week, starting today, on which the routine is due and not yet recorded.
export function nextOccurrence(plan: Plan, routine: Routine, now: Date): Date | undefined {
  if (!routine.days.length || routine.steps.length === 0) return undefined;
  return Array.from({ length: 8 }, (_, offset) => addDays(now, offset)).find(
    date => isScheduledOn(routine, date) && !occurrenceFor(plan, routine.id, dateKey(date)),
  );
}

// Consecutive days with at least one completed routine, counting back from today (or yesterday if today has none yet).
export function streak(history: Occurrence[], now: Date) {
  const done = new Set(history.filter(item => item.status === 'Completed').map(item => item.date));
  const day = new Date(now);
  if (!done.has(dateKey(day))) day.setDate(day.getDate() - 1);
  let count = 0;
  while (done.has(dateKey(day))) {
    count++;
    day.setDate(day.getDate() - 1);
  }
  return count;
}

export type DayState = 'done' | 'partial' | 'skipped' | 'planned' | 'missed' | 'free';
export type DaySummary = {
  date: Date;
  key: string;
  state: DayState;
  done: number;
  scheduled: number;
};

// Monday-to-Sunday summary of the week containing `now`.
export function weekSummary(routines: Routine[], history: Occurrence[], now: Date): DaySummary[] {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const todayKey = dateKey(now);
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    const key = dateKey(date);
    const scheduled = routines.filter(r => isScheduledOn(r, date)).length;
    const records = history.filter(h => h.date === key);
    const done = records.filter(h => h.status === 'Completed').length;
    const skipped = records.length - done;
    const state: DayState =
      done && done >= scheduled
        ? 'done'
        : done
          ? 'partial'
          : skipped
            ? 'skipped'
            : scheduled
              ? key < todayKey
                ? 'missed'
                : 'planned'
              : 'free';
    return { date, key, state, done, scheduled };
  });
}
