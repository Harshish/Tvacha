import { totalMinutes } from '@/routines/chain';
import { dueOn, formatTime, reminds, weekDates } from '@/routines/schedule';
import type { Routine, Weekday } from '@/routines/store';

import { dayKey, type DoneLog } from './progress';

// Numbers for the front page, from the routines and the done log. Minutes use each routine's current steps.

// Days in a row with at least one routine done, ending today, or yesterday while today is still open.
export function streak(log: DoneLog, today: Date): number {
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!log[dayKey(day)]?.length) day.setDate(day.getDate() - 1);
  let count = 0;
  while (log[dayKey(day)]?.length) {
    count += 1;
    day.setDate(day.getDate() - 1);
  }
  return count;
}

export type WeekDay = {
  day: Weekday;
  date: Date;
  due: number;
  done: number;
  today: boolean;
  future: boolean;
};

// Monday to Sunday of this week: how many routines each day had, and how many were done.
export function weekProgress(routines: Routine[], log: DoneLog, today: Date): WeekDay[] {
  const todayKey = dayKey(today);
  return weekDates(today).map(({ day, date }) => {
    const key = dayKey(date);
    const due = routines.filter(item => dueOn(item, date));
    const done = new Set(log[key] ?? []);
    return {
      day,
      date,
      due: due.length,
      done: due.filter(item => done.has(item.id)).length,
      today: key === todayKey,
      future: key > todayKey,
    };
  });
}

// Routines done and minutes spent this week, Monday to today.
export function weekTotals(routines: Routine[], log: DoneLog, today: Date) {
  const byId = new Map(routines.map(item => [item.id, item]));
  let done = 0;
  let minutes = 0;
  for (const { date } of weekDates(today)) {
    for (const id of log[dayKey(date)] ?? []) {
      const routine = byId.get(id);
      if (!routine) continue;
      done += 1;
      minutes += totalMinutes(routine.steps);
    }
  }
  return { done, minutes };
}

// The next routine still to do today: the earliest reminder still ahead, else the earliest left undone.
export function upNext(routines: Routine[], done: ReadonlySet<string>, now: Date) {
  const left = routines.filter(item => !done.has(item.id));
  const at = (item: Routine) =>
    reminds(item.schedule) ? item.schedule.hour * 60 + item.schedule.minute : 24 * 60;
  const minute = now.getHours() * 60 + now.getMinutes();
  const sorted = [...left].sort((a, b) => at(a) - at(b));
  return sorted.find(item => at(item) >= minute) ?? sorted[0];
}

export const reminderTime = (routine: Routine) =>
  reminds(routine.schedule)
    ? formatTime(routine.schedule.hour, routine.schedule.minute)
    : undefined;
